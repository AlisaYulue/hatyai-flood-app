// pages/api/admin/alerts.js
// จัดการประกาศแจ้งเตือน (ดูทั้งหมด / สร้าง / ถอน / ลบ)
import db from '../../../lib/db';

const ALLOWED_LEVELS = ['Warning', 'Critical'];

function checkAuth(req) {
    return req.headers['x-admin-key'] && req.headers['x-admin-key'] === process.env.ADMIN_KEY;
}

// ถ้าตาราง flood_alerts ยังไม่มีคอลัมน์ความเสี่ยง 3 วัน ให้เติมเอง
let schemaChecked = false;
async function ensureSchema() {
    if (schemaChecked) return;
    const [cols] = await db.query(
        `SELECT COLUMN_NAME AS name FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = 'flood_alerts'`
    );
    const have = new Set(cols.map((c) => c.name));
    for (const name of ['risk_today', 'risk_tomorrow', 'risk_day_after']) {
        if (!have.has(name)) {
            await db.query(`ALTER TABLE flood_alerts ADD COLUMN ${name} VARCHAR(30) NULL`);
            console.log(`[admin/alerts] เพิ่มคอลัมน์ ${name}`);
        }
    }
    schemaChecked = true;
}

// ตอน dev ต่อท้ายสาเหตุจริงให้เห็นบนหน้าจอ
const fail = (res, message, error) => {
    console.error(`[admin/alerts] ${message}:`, error);
    const detail = process.env.NODE_ENV !== 'production' ? ` (${error.message})` : '';
    return res.status(500).json({ error: message + detail });
};

export default async function handler(req, res) {
    if (!checkAuth(req)) return res.status(401).json({ error: 'unauthorized' });

    if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
        res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'DELETE']);
        return res.status(405).end();
    }

    try {
        await ensureSchema();
    } catch (error) {
        return fail(res, 'ตรวจสอบตารางประกาศไม่สำเร็จ', error);
    }

    if (req.method === 'GET') {
        try {
            const [rows] = await db.query(
                `SELECT id, risk_level, title, message, alert_date,
                        risk_today, risk_tomorrow, risk_day_after,
                        is_active, created_at
                   FROM flood_alerts
                  ORDER BY created_at DESC`
            );
            return res.status(200).json(rows);
        } catch (error) {
            return fail(res, 'ดึงข้อมูลประกาศไม่สำเร็จ', error);
        }
    }

    if (req.method === 'POST') {
        const { risk_level, title, message, alert_date, risk_today, risk_tomorrow, risk_day_after } = req.body || {};

        if (!ALLOWED_LEVELS.includes(risk_level) || !title?.trim() || !alert_date) {
            return res.status(400).json({ error: 'ข้อมูลไม่ครบ (ต้องมีระดับความเสี่ยง, หัวข้อ, วันที่)' });
        }
        if (!risk_today || !risk_tomorrow || !risk_day_after) {
            return res.status(400).json({ error: 'กรุณาระบุความเสี่ยงให้ครบทั้ง 3 วัน' });
        }

        try {
            const [result] = await db.query(
                `INSERT INTO flood_alerts
                    (risk_level, title, message, alert_date, risk_today, risk_tomorrow, risk_day_after, is_active, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
                [risk_level, title.trim(), message?.trim() || null, alert_date, risk_today, risk_tomorrow, risk_day_after]
            );
            return res.status(201).json({ message: 'สร้างประกาศสำเร็จ', id: result.insertId });
        } catch (error) {
            return fail(res, 'สร้างประกาศไม่สำเร็จ', error);
        }
    }

    const { id, is_active } = req.body || {};
    if (!id) return res.status(400).json({ error: 'ไม่พบ id ของประกาศ' });

    try {
        if (req.method === 'PATCH') {
            await db.query('UPDATE flood_alerts SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
            return res.status(200).json({ message: 'อัปเดตประกาศสำเร็จ' });
        }
        await db.query('DELETE FROM flood_alerts WHERE id = ?', [id]);
        return res.status(200).json({ message: 'ลบประกาศสำเร็จ' });
    } catch (error) {
        return fail(res, 'อัปเดตประกาศไม่สำเร็จ', error);
    }
}