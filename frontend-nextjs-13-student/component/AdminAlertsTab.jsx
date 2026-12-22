// component/AdminAlertsTab.jsx
// หน้าประกาศแจ้งเตือน: ฟอร์มแบบกดเลือก + ตัวอย่างป๊อปอัปสด + รายการประกาศ
import { Button, Input, Textarea, DatePicker, HeroUIProvider } from '@heroui/react';
import { parseDate, today, getLocalTimeZone } from '@internationalized/date';
import { Plus, Power, Trash2, AlertCircle, Inbox, Eye, Megaphone } from 'lucide-react';

const LEVELS = [
    { key: 'Warning', label: 'เฝ้าระวัง', desc: 'ควรเตรียมตัวล่วงหน้า', on: 'border-amber-500 bg-amber-50 text-amber-900', head: 'bg-amber-50 border-amber-500 text-amber-800' },
    { key: 'Critical', label: 'วิกฤต', desc: 'เร่งด่วน อาจต้องอพยพ', on: 'border-red-600 bg-red-50 text-red-900', head: 'bg-red-50 border-red-600 text-red-700' },
];

const DAY_LEVELS = [
    { value: 'เสี่ยงต่ำ', short: 'ต่ำ', on: 'bg-green-600 border-green-600 text-white', soft: 'bg-green-50 border-green-600 text-green-800' },
    { value: 'เสี่ยงปานกลาง', short: 'ปานกลาง', on: 'bg-amber-500 border-amber-500 text-white', soft: 'bg-amber-50 border-amber-500 text-amber-800' },
    { value: 'เสี่ยงสูง', short: 'สูง', on: 'bg-red-600 border-red-600 text-white', soft: 'bg-red-50 border-red-600 text-red-700' },
    { value: 'วิกฤต', short: 'วิกฤต', on: 'bg-red-800 border-red-800 text-white', soft: 'bg-red-700 border-red-900 text-white' },
];

const DAYS = [
    ['risk_today', 'วันนี้'],
    ['risk_tomorrow', 'พรุ่งนี้'],
    ['risk_day_after', 'มะรืนนี้'],
];

const TEMPLATES = [
    'เตรียมถุงยังชีพ น้ำดื่ม และเอกสารสำคัญ',
    'ย้ายของมีค่าและเครื่องใช้ไฟฟ้าขึ้นที่สูง',
    'ย้ายรถยนต์และมอเตอร์ไซค์ไปจุดฝากรถ',
    'ติดตามประกาศจากเทศบาลอย่างใกล้ชิด',
];

const FIELD = {
    input: '!outline-none !ring-0 !border-none !shadow-none',
    inputWrapper: 'border-[#08222C]/15 bg-white group-data-[focus=true]:border-[#1C6E8C] group-data-[focus-visible=true]:!outline-none group-data-[focus-visible=true]:!ring-0',
};

const dayStyle = (value) => DAY_LEVELS.find((d) => d.value === value);
const localDate = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString('en-CA');
};
const thaiDate = (v, month = 'long') =>
    v ? new Date(v).toLocaleDateString('th-TH', { day: 'numeric', month, year: 'numeric', timeZone: 'Asia/Bangkok' }) : '';

function Section({ step, title, children }) {
    return (
        <div className="flex flex-col gap-2.5">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#08222C]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#08222C] text-[11px] text-white">{step}</span>
                {title}
            </p>
            {children}
        </div>
    );
}

function Preview({ form }) {
    const level = LEVELS.find((l) => l.key === form.risk_level) || LEVELS[0];
    const lines = form.message.split('\n').filter(Boolean);
    return (
        <div className="overflow-hidden rounded-2xl border border-[#08222C]/10 bg-white shadow-sm">
            <div className={`border-t-[5px] px-4 py-3 ${level.head}`}>
                <p className="text-xs font-bold">ระดับ{level.label}</p>
                <p className="text-lg font-bold leading-snug text-[#08222C]">{form.title.trim() || 'หัวข้อประกาศจะแสดงตรงนี้'}</p>
                {form.alert_date && <p className="text-xs text-[#08222C]/60">คาดการณ์ {thaiDate(form.alert_date)}</p>}
            </div>
            <div className="flex flex-col gap-3 p-4">
                <div className="grid grid-cols-3 gap-2">
                    {DAYS.map(([key, label]) => {
                        const s = dayStyle(form[key]);
                        return (
                            <div key={key} className={`rounded-lg border-b-4 px-1 py-2 text-center ${s?.soft || ''}`}>
                                <span className="block text-[11px] opacity-80">{label}</span>
                                <strong className="text-sm">{form[key]}</strong>
                            </div>
                        );
                    })}
                </div>
                <div>
                    <p className="mb-1 text-xs font-bold text-[#08222C]">ควรทำตอนนี้</p>
                    {lines.length ? (
                        <ul className="list-disc pl-4 text-xs leading-relaxed text-[#08222C]/75">
                            {lines.map((l) => <li key={l}>{l}</li>)}
                        </ul>
                    ) : (
                        <p className="text-xs text-[#08222C]/45">ถ้าไม่ใส่ ระบบจะแสดงคำแนะนำมาตรฐาน</p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function AdminAlertsTab({ form, setForm, onCreate, creating, error, alerts, loading, onToggle, onDelete, isMounted }) {
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const lines = form.message.split('\n').filter(Boolean);
    const toggleTemplate = (t) => set({ message: (lines.includes(t) ? lines.filter((l) => l !== t) : [...lines, t]).join('\n') });

    return (
        <div className="py-6">
            <p className="text-sm text-[#08222C]/55">สร้างประกาศล่วงหน้าได้ เช่น เตือนให้เตรียมขนย้ายของล่วงหน้า 3 วัน ประกาศจะเด้งเป็นป๊อปอัปที่หน้าแผนที่ทันทีที่เผยแพร่</p>

            <div className="mt-5 grid gap-5 lg:grid-cols-[3fr_2fr]">
                <div className="flex flex-col gap-6 rounded-2xl border border-[#08222C]/10 bg-white p-5 md:p-6">
                    <Section step={1} title="ระดับความรุนแรงโดยรวม">
                        <div className="grid grid-cols-2 gap-3">
                            {LEVELS.map((l) => (
                                <button key={l.key} type="button" onClick={() => set({ risk_level: l.key })} aria-pressed={form.risk_level === l.key}
                                    className={`rounded-xl border-2 px-4 py-3 text-left transition-colors ${form.risk_level === l.key ? l.on : 'border-[#08222C]/10 text-[#08222C]/70 hover:bg-[#08222C]/[0.03]'}`}>
                                    <span className="block text-sm font-bold">{l.label}</span>
                                    <span className="block text-xs opacity-75">{l.desc}</span>
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section step={2} title="หัวข้อประกาศ">
                        <Input aria-label="หัวข้อประกาศ" classNames={FIELD} variant="bordered" maxLength={120}
                            placeholder="เช่น คาดว่าจะมีน้ำท่วมในพื้นที่คลองอู่ตะเภา"
                            value={form.title} onValueChange={(v) => set({ title: v })} />
                    </Section>

                    <Section step={3} title="วันที่คาดว่าจะเกิดเหตุ">
                        <div className="flex flex-wrap items-center gap-2">
                            {[['วันนี้', 0], ['พรุ่งนี้', 1], ['อีก 3 วัน', 3]].map(([label, n]) => (
                                <button key={label} type="button" onClick={() => set({ alert_date: localDate(n) })}
                                    className={`rounded-full border px-3 py-1.5 text-sm ${form.alert_date === localDate(n) ? 'border-[#08222C] bg-[#08222C] text-white' : 'border-[#08222C]/15 text-[#08222C]/70 hover:bg-[#08222C]/5'}`}>
                                    {label}
                                </button>
                            ))}
                            <div className="min-w-[170px] flex-1">
                                {isMounted ? (
                                    <HeroUIProvider locale="th-TH-u-ca-buddhist">
                                        <DatePicker aria-label="เลือกวันที่" variant="bordered" size="sm"
                                            value={form.alert_date ? parseDate(form.alert_date) : null}
                                            onChange={(d) => set({ alert_date: d ? d.toString() : '' })}
                                            minValue={today(getLocalTimeZone())}
                                            classNames={{ inputWrapper: 'border-[#08222C]/15 bg-white shadow-none !outline-none', segment: 'focus:!outline-none' }} />
                                    </HeroUIProvider>
                                ) : <div className="h-10 animate-pulse rounded-xl bg-[#08222C]/5" />}
                            </div>
                        </div>
                    </Section>

                    <Section step={4} title="ระดับความเสี่ยงแต่ละวัน">
                        <div className="flex flex-col gap-2">
                            {DAYS.map(([key, label]) => (
                                <div key={key} className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                                    <span className="w-20 shrink-0 text-sm text-[#08222C]/70">{label}</span>
                                    <div className="grid flex-1 grid-cols-4 gap-1.5">
                                        {DAY_LEVELS.map((d) => (
                                            <button key={d.value} type="button" onClick={() => set({ [key]: d.value })} aria-pressed={form[key] === d.value}
                                                className={`h-10 rounded-lg border text-sm font-medium transition-colors ${form[key] === d.value ? d.on : 'border-[#08222C]/15 text-[#08222C]/65 hover:bg-[#08222C]/5'}`}>
                                                {d.short}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>

                    <Section step={5} title="สิ่งที่ควรทำ (ไม่บังคับ)">
                        <div className="flex flex-wrap gap-2">
                            {TEMPLATES.map((t) => (
                                <button key={t} type="button" onClick={() => toggleTemplate(t)} aria-pressed={lines.includes(t)}
                                    className={`rounded-full border px-3 py-1.5 text-xs ${lines.includes(t) ? 'border-teal-700 bg-teal-50 text-teal-900' : 'border-[#08222C]/15 text-[#08222C]/65 hover:bg-[#08222C]/5'}`}>
                                    {lines.includes(t) ? '✓ ' : '+ '}{t}
                                </button>
                            ))}
                        </div>
                        <Textarea aria-label="รายละเอียดเพิ่มเติม" classNames={FIELD} variant="bordered" minRows={3}
                            placeholder="พิมพ์เพิ่มเอง บรรทัดละ 1 ข้อ"
                            value={form.message} onValueChange={(v) => set({ message: v })} />
                    </Section>
                </div>

                <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[#08222C]"><Eye size={15} />ตัวอย่างที่ประชาชนจะเห็น</p>
                    <Preview form={form} />
                    {error && <div role="alert" className="flex items-center gap-1.5 text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
                    <Button onPress={onCreate} isLoading={creating} isDisabled={!form.title.trim() || !form.alert_date}
                        startContent={!creating && <Plus size={16} />}
                        className="h-12 rounded-xl bg-[#FF6B4A] font-medium text-[#08222C]">
                        เผยแพร่ประกาศ
                    </Button>
                </div>
            </div>

            <h3 className="mt-8 mb-3 flex items-center gap-2 text-sm font-semibold text-[#08222C]"><Megaphone size={15} />ประกาศทั้งหมด</h3>
            <div className="flex flex-col gap-2">
                {loading && [0, 1].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-xl border border-[#08222C]/10 bg-[#08222C]/[0.03]" />)}
                {!loading && alerts.length === 0 && (
                    <div className="flex flex-col items-center gap-2 py-8 text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#08222C]/5 text-[#08222C]/30"><Inbox size={18} /></div>
                        <p className="text-sm text-[#08222C]/40">ยังไม่มีประกาศ</p>
                    </div>
                )}
                {alerts.map((a) => {
                    const level = LEVELS.find((l) => l.key === a.risk_level) || LEVELS[0];
                    return (
                        <div key={a.id} className={`flex flex-col gap-3 rounded-xl border border-[#08222C]/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between ${a.is_active ? '' : 'opacity-60'}`}>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${level.head}`}>{level.label}</span>
                                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${a.is_active ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}>
                                        {a.is_active ? 'กำลังแสดงอยู่' : 'ถอนแล้ว'}
                                    </span>
                                </div>
                                <p className="mt-1 truncate text-sm font-medium text-[#08222C]">{a.title}</p>
                                <p className="text-xs text-[#08222C]/50">เกิดเหตุ {thaiDate(a.alert_date, 'short')} · สร้างเมื่อ {thaiDate(a.created_at, 'short')}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button size="sm" variant="flat" startContent={<Power size={13} />} onPress={() => onToggle(a)} className="bg-[#08222C]/5 text-[#08222C]/75">
                                    {a.is_active ? 'ถอนประกาศ' : 'เผยแพร่อีกครั้ง'}
                                </Button>
                                <Button size="sm" variant="flat" isIconOnly aria-label="ลบประกาศ" onPress={() => onDelete(a.id)} className="bg-red-50 text-red-500"><Trash2 size={14} /></Button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}