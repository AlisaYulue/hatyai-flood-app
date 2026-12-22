// pages/api/admin/evacuation.js
import db from '../../../lib/db';

function checkAuth(req) {
    return req.headers['x-admin-key'] && req.headers['x-admin-key'] === process.env.ADMIN_KEY;
}

export default async function handler(req, res) {
    if (!checkAuth(req)) return res.status(401).json({ error: 'unauthorized' });

    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        res.setHeader('Allow', ['POST', 'PUT', 'PATCH', 'DELETE']);
        return res.status(405).end();
    }

    const { id, current_occupancy, capacity, latitude, longitude } = req.body || {};
    if (req.method === 'POST') {
        const name = String(req.body?.name || '').trim();
        const cap = Number(capacity);
        const lat = Number(latitude);
        const lng = Number(longitude);
        if (!name || !(Number.isInteger(cap) && cap > 0)) {
            return res.status(400).json({ error: 'กรุณาระบุชื่อและความจุ' });
        }
        if (!(lat >= 5.5 && lat <= 20.5 && lng >= 97 && lng <= 106)) {
            return res.status(400).json({ error: 'พิกัดไม่ถูกต้อง' });
        }
        try {
            const [result] = await db.query(
                `INSERT INTO evacuation_centers (name, latitude, longitude, capacity, current_occupancy, is_active)
                 VALUES (?, ?, ?, ?, 0, 1)`,
                [name, lat, lng, cap]
            );
            return res.status(201).json({ id: result.insertId });
        } catch (error) {
            console.error('[admin/evac] insert failed:', error);
            return res.status(500).json({ error: 'เพิ่มศูนย์อพยพไม่สำเร็จ ดูรายละเอียดใน Terminal' });
        }
    }

    if (!id) return res.status(400).json({ error: 'ไม่พบ id ของศูนย์อพยพ' });

    try {
        if (req.method === 'PUT') {
            if (current_occupancy === undefined || capacity === undefined) {
                return res.status(400).json({ error: 'ข้อมูลไม่ครบ (ต้องมี current_occupancy และ capacity)' });
            }
            await db.query(
                'UPDATE evacuation_centers SET current_occupancy = ?, capacity = ? WHERE id = ?',
                [Number(current_occupancy), Number(capacity), id]
            );
            return res.status(200).json({ message: 'อัปเดตข้อมูลศูนย์อพยพสำเร็จ' });
        }

        // DELETE = เอาศูนย์นี้ออกจากแผนที่และหน้า admin (is_active = 0 ข้อมูลยังอยู่ในฐานข้อมูล กู้คืนได้)
        if (req.method === 'DELETE') {
            const [r] = await db.query('UPDATE evacuation_centers SET is_active = 0 WHERE id = ?', [id]);
            if (r.affectedRows === 0) return res.status(404).json({ error: 'ไม่พบศูนย์อพยพนี้' });
            return res.status(200).json({ message: 'ลบศูนย์อพยพแล้ว' });
        }

        let lat = 0;
        let lng = 0;
        if (req.method === 'PATCH') {
            lat = Number(latitude);
            lng = Number(longitude);
            if (!(lat >= 5.5 && lat <= 20.5 && lng >= 97 && lng <= 106)) {
                return res.status(400).json({ error: 'พิกัดไม่ถูกต้อง' });
            }
        }
        const [result] = await db.query(
            'UPDATE evacuation_centers SET latitude = ?, longitude = ? WHERE id = ?',
            [lat, lng, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'ไม่พบศูนย์อพยพนี้' });
        return res.status(200).json({ message: 'อัปเดตพิกัดแล้ว' });
    } catch (error) {
        console.error('[admin/evac] update failed:', error);
        return res.status(500).json({ error: 'อัปเดตข้อมูลไม่สำเร็จ' });
    }
}