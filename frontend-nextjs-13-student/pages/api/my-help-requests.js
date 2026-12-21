// pages/api/my-help-requests.js
// ให้ผู้ขอความช่วยเหลือดูสถานะคำขอของตัวเอง และยกเลิกคำขอที่ยังไม่มีผู้ช่วยเหลือได้
// หมายเหตุ: ระบบล็อกอินตอนนี้ระบุตัวตนด้วยอีเมลจาก localStorage เท่านั้น
// จึงไม่ส่งเบอร์โทร/พิกัดกลับไปเลย เพื่อจำกัดข้อมูลที่ใครบางคนจะเห็นได้ถ้ารู้อีเมลคนอื่น
// ถ้าจะใช้งานจริงจังควรเปลี่ยนเป็น session / JWT แล้วดึงอีเมลจากฝั่งเซิร์ฟเวอร์
import db from '../../lib/db';

let ready = false;
async function ensureUpdatedAt() {
    if (ready) return;
    try {
        const [c] = await db.query(
            `SELECT 1 FROM information_schema.columns
              WHERE table_schema = DATABASE() AND table_name = 'help_requests' AND column_name = 'updated_at'`
        );
        if (!c.length) {
            await db.query(
                `ALTER TABLE help_requests
                   ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
            );
            console.log('[my-help-requests] เพิ่มคอลัมน์ updated_at');
        }
        ready = true;
    } catch (e) {
        console.error('[my-help-requests] เติม updated_at ไม่สำเร็จ:', e.message);
    }
}

// หน้า my-requests ใช้ข้อความนี้แยกว่า "ผู้แจ้งยกเลิกเอง" ต่างจาก "แอดมินปฏิเสธ" ต้องเขียนให้ตรงกัน
const CANCEL_NOTE = 'ผู้แจ้งยกเลิกเอง';

const TYPES = ['rescue', 'medical', 'food_water', 'evacuate', 'other'];
const URGENCY_KEYS = ['critical', 'urgent', 'normal'];

export default async function handler(req, res) {
    try {
        await ensureUpdatedAt();

        if (req.method === 'GET') {
            const email = String(req.query.email || '').trim();
            if (!email) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อน' });

            const [rows] = await db.query(
                `SELECT id, help_type, urgency, status, people_count, has_vulnerable,
                        location_name, details, admin_note, created_at, updated_at
                   FROM help_requests
                  WHERE user_email = ?
                  ORDER BY created_at DESC
                  LIMIT 20`,
                [email]
            );
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json(rows);
        }

        if (req.method === 'PATCH') {
            const { id, user_email } = req.body || {};
            const email = String(user_email || '').trim();
            if (!id || !email) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' });

            // ยกเลิกได้เฉพาะคำขอของตัวเองที่ยังไม่มีผู้รับเรื่อง
            const [r] = await db.query(
                `UPDATE help_requests
                    SET status = 'rejected', admin_note = ?
                  WHERE id = ? AND user_email = ? AND status IN ('pending','open')`,
                [CANCEL_NOTE, id, email]
            );
            if (!r.affectedRows) {
                return res.status(409).json({ error: 'ยกเลิกไม่ได้ คำขอนี้อาจมีผู้รับเรื่องแล้วหรือถูกปิดไปแล้ว' });
            }
            return res.status(200).json({ ok: true });
        }

        if (req.method === 'PUT') {
            const b = req.body || {};
            const email = String(b.user_email || '').trim();
            const location = String(b.location_name || '').trim();
            const phone = String(b.phone || '').replace(/[^\d+]/g, '');
            const people = parseInt(b.people_count, 10);

            if (!b.id || !email) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' });
            if (!TYPES.includes(b.help_type)) return res.status(400).json({ error: 'กรุณาเลือกประเภทความช่วยเหลือ' });
            if (!URGENCY_KEYS.includes(b.urgency)) return res.status(400).json({ error: 'กรุณาเลือกความเร่งด่วน' });
            if (!(people >= 1 && people <= 200)) return res.status(400).json({ error: 'จำนวนคนต้องอยู่ระหว่าง 1–200' });
            if (!location) return res.status(400).json({ error: 'กรุณาระบุที่อยู่หรือจุดสังเกต' });
            if (phone && phone.length < 9) return res.status(400).json({ error: 'เบอร์โทรไม่ถูกต้อง' });

            // แก้ได้เฉพาะตอนยังรอตรวจสอบ (เช็กในคำสั่ง UPDATE เลย กันแอดมินรับเรื่องระหว่างที่กำลังพิมพ์)
            const [r] = await db.query(
                `UPDATE help_requests
                    SET help_type = ?, urgency = ?, people_count = ?, has_vulnerable = ?,
                        location_name = ?, details = ?, phone = COALESCE(?, phone)
                  WHERE id = ? AND user_email = ? AND status = 'pending'`,
                [b.help_type, b.urgency, people, b.has_vulnerable ? 1 : 0,
                location.slice(0, 255), String(b.details || '').slice(0, 2000), phone || null,
                b.id, email]
            );
            if (!r.affectedRows) {
                return res.status(409).json({ error: 'แก้ไขไม่ได้แล้ว ผู้ดูแลรับเรื่องหรือปิดคำขอนี้ไปแล้ว' });
            }
            return res.status(200).json({ ok: true });
        }

        res.setHeader('Allow', ['GET', 'PATCH', 'PUT']);
        return res.status(405).json({ error: 'Method not allowed' });
    } catch (e) {
        console.error('[my-help-requests]', e);
        return res.status(500).json({
            error: 'เกิดข้อผิดพลาดของระบบ',
            ...(process.env.NODE_ENV !== 'production' && { detail: e.message, code: e.code }),
        });
    }
}