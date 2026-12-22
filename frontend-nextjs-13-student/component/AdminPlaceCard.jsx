// component/AdminPlaceCard.jsx
// การ์ดอัปเดตจำนวนผู้เข้าพัก/รถที่ฝาก ใช้ร่วมกันทั้งศูนย์อพยพและจุดฝากรถ
import { useState } from 'react';
import { Button } from '@heroui/react';
import { Minus, Plus, Save, Check } from 'lucide-react';

const toInt = (v) => Math.max(0, parseInt(v, 10) || 0);

function getStatus(occ, cap, unit) {
    const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0;
    if (cap <= 0) return { pct, label: unit === 'คัน' ? 'ไม่ทราบความจุ' : 'ยังไม่ตั้งความจุ', chip: 'bg-slate-100 text-slate-600', bar: 'bg-slate-300' };
    if (occ >= cap) return { pct, label: 'เต็มแล้ว', chip: 'bg-red-100 text-red-700', bar: 'bg-red-500' };
    if (pct >= 50) return { pct, label: 'ใกล้เต็ม', chip: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' };
    return { pct, label: 'ว่าง', chip: 'bg-green-100 text-green-800', bar: 'bg-green-500' };
}

const stepBtn = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#08222C]/15 bg-white text-[#08222C] hover:bg-[#08222C]/5 active:bg-[#08222C]/10 disabled:opacity-40';
const quickBtn = 'rounded-full border border-[#08222C]/15 px-3 py-1 text-xs text-[#08222C]/70 hover:bg-[#08222C]/5';

export default function AdminPlaceCard({ place, unit = 'คน', saving, onSave, editor }) {
    const dbOcc = toInt(place.current_occupancy);
    const dbCap = toInt(place.capacity);
    const [occ, setOcc] = useState(String(dbOcc));
    const [cap, setCap] = useState(String(dbCap));

    const occN = toInt(occ);
    const capN = toInt(cap);
    const dirty = occN !== dbOcc || capN !== dbCap;
    const s = getStatus(occN, capN, unit);
    const isParking = unit === 'คัน';
    const over = capN > 0 && occN > capN;

    const submit = () => dirty && !saving && onSave({ current_occupancy: occN, capacity: capN });

    return (
        <div className="flex flex-col gap-4 rounded-2xl border border-[#08222C]/10 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-snug text-[#08222C]">{place.name}</h3>
                    <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${s.chip}`}>
                        {s.label}{capN > 0 ? ` · ${s.pct}%` : ''}
                    </span>
                </div>
                {editor}
            </div>

            <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="text-xs text-[#08222C]/55">{unit === 'คัน' ? 'รถที่ฝากอยู่' : 'ผู้เข้าพักตอนนี้'}</span>
                    <span className="text-sm text-[#08222C]/70"><b className="text-xl text-[#08222C]">{occN}</b>{capN > 0 ? ` / ${capN} ${unit}` : ` ${unit}`}</span>
                </div>
                {capN > 0 && <div className="h-2.5 overflow-hidden rounded-full bg-[#08222C]/8" style={{ background: 'rgba(8,34,44,0.08)' }}>
                    <div className={`h-full rounded-full transition-all ${s.bar}`} style={{ width: `${Math.min(s.pct, 100)}%` }} />
                </div>}
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                    <button type="button" className={stepBtn} onClick={() => setOcc(String(Math.max(0, occN - 1)))} aria-label="ลดลง 1" disabled={occN <= 0}><Minus size={18} /></button>
                    <input
                        type="number" min={0} inputMode="numeric" aria-label={`จำนวน${unit}ปัจจุบัน`}
                        value={occ} onChange={(e) => setOcc(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()}
                        className="h-12 min-w-0 flex-1 rounded-xl border border-[#08222C]/15 bg-white text-center text-2xl font-semibold text-[#08222C] outline-none focus:border-[#1C6E8C] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button type="button" className={stepBtn} onClick={() => setOcc(String(occN + 1))} aria-label="เพิ่มขึ้น 1"><Plus size={18} /></button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={quickBtn} onClick={() => setOcc(String(Math.max(0, occN - 10)))}>−10</button>
                    <button type="button" className={quickBtn} onClick={() => setOcc(String(occN + 10))}>+10</button>
                    {capN > 0 && <button type="button" className={quickBtn} onClick={() => setOcc(String(capN))}>เต็ม</button>}
                    <button type="button" className={quickBtn} onClick={() => setOcc('0')}>ล้างเป็น 0</button>
                </div>
                {over && <p className="text-xs text-red-600">จำนวนเกินความจุสูงสุดที่ตั้งไว้</p>}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#08222C]/8 pt-3" style={{ borderColor: 'rgba(8,34,44,0.08)' }}>
                <label className="flex items-center gap-2 text-sm text-[#08222C]/65">
                    ความจุสูงสุด
                    <input
                        type="number" min={0} inputMode="numeric" aria-label="ความจุสูงสุด"
                        value={cap} onChange={(e) => setCap(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()}
                        className="h-9 w-24 rounded-lg border border-[#08222C]/15 bg-white px-2 text-center text-sm font-medium text-[#08222C] outline-none focus:border-[#1C6E8C] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    {unit}
                </label>
                {isParking && (
                    <button
                        type="button" onClick={() => setCap('0')} aria-pressed={capN === 0}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium ${capN === 0 ? 'border-[#08222C] bg-[#08222C] text-white' : 'border-[#08222C]/15 text-[#08222C]/65 hover:bg-[#08222C]/5'}`}
                    >
                        {capN === 0 ? '✓ ไม่ทราบความจุ' : 'ไม่ทราบความจุ'}
                    </button>
                )}
            </div>

            <Button
                onPress={submit} isLoading={saving} isDisabled={!dirty}
                startContent={!saving && (dirty ? <Save size={16} /> : <Check size={16} />)}
                className={`h-12 w-full rounded-xl font-medium ${dirty ? 'bg-[#2FBF83] text-[#08222C]' : 'bg-[#08222C]/5 text-[#08222C]/45'}`}
            >
                {dirty ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึกแล้ว'}
            </Button>
        </div>
    );
}