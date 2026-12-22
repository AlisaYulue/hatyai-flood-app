// component/LocationEditor.jsx
// ปุ่มดินสอ + หน้าต่างแก้พิกัดศูนย์อพยพ พร้อมพรีวิว Google Maps
import { useState } from 'react';
import { Button, Input, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@heroui/react';
import { Pencil, Trash2, ExternalLink, Plus } from 'lucide-react';

// รับได้ทั้ง "7.0049, 100.4736" และลิงก์ยาวของ Google Maps
function parseCoords(text) {
    // ลิงก์บางแบบเข้ารหัสเครื่องหมายจุลภาคเป็น %2C และช่องว่างเป็น +
    const s = String(text || '').trim().replace(/%2C/gi, ',').replace(/,(\+|%20)/g, ',');
    const m =
        s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ||
        s.match(/(?:@|[?&](?:q|query|destination)=)(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ||
        s.match(/\/(?:search|place|dir)\/(-?\d+\.\d+),(-?\d+\.\d+)/) ||
        s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    // ต้องอยู่ในประเทศไทย กันหมุดหลุดไปต่างประเทศ
    if (lat < 5.5 || lat > 20.5 || lng < 97 || lng > 106) return null;
    return { lat, lng };
}

// กรอบเดียว: ปิดเส้นของ <input> ด้านใน ให้เหลือกรอบของ wrapper
const FIELD = {
    input: '!outline-none !ring-0 !border-none !shadow-none',
    inputWrapper: 'border-[#08222C]/15 group-data-[focus=true]:border-[#1C6E8C] group-data-[focus-visible=true]:!outline-none group-data-[focus-visible=true]:!ring-0 group-data-[focus-visible=true]:!ring-offset-0',
};

const hasPin = (c) => !!c && Number(c.latitude) !== 0 && Number(c.longitude) !== 0 && c.latitude != null && c.longitude != null;

// กลุ่มจุดฝากรถ (ค่าตรงกับคอลัมน์ group_id)
const PARKING_GROUP_OPTIONS = [
    ['municipality', 'เทศบาลนครหาดใหญ่'],
    ['psu', 'ม.สงขลานครินทร์'],
    ['khohong', 'เทศบาลเมืองคอหงส์'],
];

export default function LocationEditor({ type = 'evac', center, authHeaders, onSaved, onUnauthorized, showToast }) {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState('');
    const [name, setName] = useState('');
    const [capacity, setCapacity] = useState('');
    const [groupId, setGroupId] = useState('municipality');
    const isParking = type === 'parking';
    const placeLabel = isParking ? 'จุดฝากรถ' : 'ศูนย์อพยพ';
    const unit = isParking ? 'คัน' : 'คน';
    const isNew = !center; // ไม่ส่ง center มา = โหมดเพิ่มหมุดใหม่
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const coords = parseCoords(text);
    const outsideSongkhla = coords && (coords.lat < 6.25 || coords.lat > 8 || coords.lng < 100 || coords.lng > 101.15);

    // วางลิงก์ Google Maps แล้วแปลงเหลือแค่พิกัดทันที (พิมพ์เองจะไม่ถูกแก้)
    const handleText = (value) => {
        const found = /^https?:\/\//i.test(value.trim()) ? parseCoords(value) : null;
        setText(found ? `${found.lat}, ${found.lng}` : value);
    };

    const openModal = () => {
        setText(hasPin(center) ? `${center.latitude}, ${center.longitude}` : '');
        setName('');
        setCapacity('');
        setConfirmDelete(false);
        setOpen(true);
    };

    const send = async (method, body, message) => {
        setSaving(true);
        try {
            const res = await fetch(isParking ? '/api/admin/parking' : '/api/admin/evacuation', { method, headers: authHeaders(), body: JSON.stringify(body) });
            if (res.status === 401) return onUnauthorized();
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'ทำรายการไม่สำเร็จ');
            await onSaved();
            showToast(message);
            setOpen(false);
        } catch (e) {
            showToast(e.message, 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {isNew ? (
                <Button onPress={openModal} startContent={<Plus size={16} />} className="shrink-0 bg-[#08222C] text-[#F3F8F7] font-medium rounded-xl">
                    เพิ่มหมุด
                </Button>
            ) : (
                <Button size="sm" variant="flat" isIconOnly onPress={openModal} aria-label="แก้ไขพิกัด" className="shrink-0 bg-[#08222C]/5 text-[#08222C]/70">
                    <Pencil size={14} />
                </Button>
            )}
            <Modal isOpen={open} onClose={() => setOpen(false)} size="2xl" scrollBehavior="inside">
                <ModalContent>
                    <ModalHeader className="text-[#08222C]">{isNew ? `เพิ่ม${placeLabel}ใหม่` : `พิกัด: ${center.name}`}</ModalHeader>
                    <ModalBody className="gap-3">
                        {isNew && (
                            <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
                                <Input classNames={FIELD} aria-label={`ชื่อ${placeLabel}`} placeholder={`ชื่อ${placeLabel}`} variant="bordered" value={name} onValueChange={setName} />
                                <Input classNames={FIELD} aria-label="ความจุ" placeholder={isParking ? 'ความจุ (ไม่ทราบก็เว้นว่าง)' : `ความจุ (${unit})`} type="number" min={1} variant="bordered" value={capacity} onValueChange={setCapacity} />
                            </div>
                        )}
                        {isNew && isParking && (
                            <select aria-label="กลุ่มจุดฝากรถ" value={groupId} onChange={(e) => setGroupId(e.target.value)}
                                className="h-10 rounded-xl border-2 border-[#08222C]/15 bg-white px-3 text-sm text-[#08222C]">
                                {PARKING_GROUP_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        )}
                        <Input
                            classNames={FIELD}
                            aria-label="พิกัด" variant="bordered" value={text} onValueChange={handleText}
                            placeholder="7.0049, 100.4736"
                            description="วางเลขพิกัดหรือลิงก์ยาวจาก Google Maps (ละติจูด, ลองจิจูด)"
                        />
                        {/goo\.gl/i.test(text) && <p className="text-sm text-amber-700">ลิงก์สั้นอ่านพิกัดไม่ได้ ให้เปิดลิงก์ก่อน แล้วคัดลอกจากแถบที่อยู่ของเบราว์เซอร์</p>}
                        {text && !coords && <p className="text-sm text-red-600">พิกัดไม่ถูกต้อง หรืออยู่นอกประเทศไทย</p>}
                        {outsideSongkhla && <p className="text-sm text-amber-700">จุดนี้อยู่นอกจังหวัดสงขลา กรุณาตรวจอีกครั้ง</p>}
                        {coords ? (
                            <>
                                <iframe
                                    title="พรีวิวตำแหน่ง"
                                    className="w-full h-72 rounded-xl border border-[#08222C]/15"
                                    src={`https://www.google.com/maps?q=${coords.lat},${coords.lng}&z=16&output=embed`}
                                    loading="lazy"
                                />
                                <a className="inline-flex items-center gap-1 text-sm text-[#1C6E8C]" target="_blank" rel="noreferrer"
                                    href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}>
                                    เปิดใน Google Maps <ExternalLink size={12} />
                                </a>
                            </>
                        ) : (
                            <div className="h-72 rounded-xl bg-[#08222C]/5 flex items-center justify-center text-sm text-[#08222C]/50">ใส่พิกัดเพื่อดูตัวอย่าง</div>
                        )}
                    </ModalBody>
                    <ModalFooter className="justify-between">
                        {!isNew ? (
                            <Button variant="flat" className="bg-red-50 text-red-600" startContent={<Trash2 size={14} />} isDisabled={saving}
                                onPress={() => (confirmDelete ? send('DELETE', { id: center.id }, `ลบ${placeLabel}แล้ว`) : setConfirmDelete(true))}>
                                {confirmDelete ? 'กดอีกครั้งเพื่อยืนยันลบ' : `ลบ${placeLabel}`}
                            </Button>
                        ) : <span />}
                        <Button className="bg-[#2FBF83] text-[#08222C] font-medium" isLoading={saving} isDisabled={!coords || (isNew && (!name.trim() || (!isParking && !(Number(capacity) > 0))))}
                            onPress={() => (isNew
                                ? send('POST', { group_id: groupId, name: name.trim(), capacity: Number(capacity) || 0, latitude: coords.lat, longitude: coords.lng }, 'เพิ่มหมุดแล้ว')
                                : send('PATCH', { id: center.id, latitude: coords.lat, longitude: coords.lng }, 'บันทึกพิกัดแล้ว'))}>
                            {isNew ? 'เพิ่มหมุด' : 'บันทึกพิกัด'}
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    );
}