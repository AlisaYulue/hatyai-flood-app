// pages/api/admin/parking.js
import db from '../../../lib/db';

const GROUPS = ['municipality', 'psu', 'khohong'];

function checkAuth(req) {
    return req.headers['x-admin-key'] && req.headers['x-admin-key'] === process.env.ADMIN_KEY;
}

const inThailand = (lat, lng) => lat >= 5.5 && lat <= 20.5 && lng >= 97 && lng <= 106;

export default async function handler(req, res) {
    if (!checkAuth(req)) return res.status(401).json({ error: 'unauthorized' });

    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        res.setHeader('Allow', ['POST', 'PUT', 'PATCH', 'DELETE']);
        return res.status(405).end();
    }

    const { id, group_id, current_occupancy, capacity, latitude, longitude } = req.body || {};
    const lat = Number(latitude);
    const lng = Number(longitude);

    try {
        if (req.method === 'POST') {
            const name = String(req.body?.name || '').trim();
            const cap = Number(capacity);
            if (!name || !GROUPS.includes(group_id) || !(Number.isInteger(cap) && cap >= 0)) {
                return res.status(400).json({ error: 'กรุณาระบุชื่อและกลุ่ม (ความจุเว้นว่างได้ ถ้าไม่ทราบ)' });
            }
            if (!inThailand(lat, lng)) return res.status(400).json({ error: 'พิกัดไม่ถูกต้อง' });

            // ต่อท้ายลำดับในกลุ่มเดียวกัน
            const [[{ next }]] = await db.query(
                'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM parking_spots WHERE group_id = ?',
                [group_id]
            );
            const [result] = await db.query(
                `INSERT INTO parking_spots
                    (group_id, name, latitude, longitude, sort_order, is_active, capacity, current_occupancy)
                 VALUES (?, ?, ?, ?, ?, 1, ?, 0)`,
                [group_id, name, lat, lng, next, cap]
            );
            return res.status(201).json({ id: result.insertId });
        }

        if (!id) return res.status(400).json({ error: 'ไม่พบ id ของจุดฝากรถ' });

        if (req.method === 'PUT') {
            if (current_occupancy === undefined || capacity === undefined) {
                return res.status(400).json({ error: 'ข้อมูลไม่ครบ (ต้องมี current_occupancy และ capacity)' });
            }
            await db.query(
                'UPDATE parking_spots SET current_occupancy = ?, capacity = ? WHERE id = ?',
                [Number(current_occupancy), Number(capacity), id]
            );
            return res.status(200).json({ message: 'อัปเดตข้อมูลจุดฝากรถสำเร็จ' });
        }

        // DELETE = เอาจุดฝากรถนี้ออกจากแผนที่และหน้า admin (is_active = 0 ข้อมูลยังอยู่ในฐานข้อมูล กู้คืนได้)
        if (req.method === 'DELETE') {
            const [r] = await db.query('UPDATE parking_spots SET is_active = 0 WHERE id = ?', [id]);
            if (r.affectedRows === 0) return res.status(404).json({ error: 'ไม่พบจุดฝากรถนี้' });
            return res.status(200).json({ message: 'ลบจุดฝากรถแล้ว' });
        }

        if (!inThailand(lat, lng)) return res.status(400).json({ error: 'พิกัดไม่ถูกต้อง' });
        const [result] = await db.query(
            'UPDATE parking_spots SET latitude = ?, longitude = ? WHERE id = ?',
            [lat, lng, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'ไม่พบจุดฝากรถนี้' });
        return res.status(200).json({ message: 'อัปเดตพิกัดแล้ว' });
    } catch (error) {
        console.error('[admin/parking] failed:', error);
        return res.status(500).json({ error: 'บันทึกจุดฝากรถไม่สำเร็จ ดูรายละเอียดใน Terminal' });
    }
}