// component/FloodAlertPopup.jsx
import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Siren, X, ChevronLeft, ChevronRight, MapPin, Check, Package, Zap, Car } from 'lucide-react';

const RISK_CONFIG = {
    Critical: { icon: Siren, label: 'วิกฤต', band: 'from-red-100 to-white', chip: 'bg-red-600 text-white', iconBox: 'bg-red-600 text-white' },
    Warning: { icon: AlertTriangle, label: 'เฝ้าระวัง', band: 'from-amber-100 to-white', chip: 'bg-amber-500 text-white', iconBox: 'bg-amber-500 text-white' },
};

// ลำดับความรุนแรงของแต่ละวัน
const DAY_LEVELS = {
    เสี่ยงต่ำ: { rank: 1, box: 'bg-green-50 text-green-800', bar: 'bg-green-600' },
    เสี่ยงปานกลาง: { rank: 2, box: 'bg-amber-50 text-amber-800', bar: 'bg-amber-500' },
    เสี่ยงสูง: { rank: 3, box: 'bg-red-50 text-red-700', bar: 'bg-red-600' },
    วิกฤต: { rank: 4, box: 'bg-red-700 text-white', bar: 'bg-red-900' },
};
const NO_DATA = { rank: 0, box: 'bg-slate-100 text-slate-500', bar: 'bg-slate-300' };

// คำแนะนำมาตรฐาน (ใช้เมื่อแอดมินไม่ได้พิมพ์สิ่งที่ควรทำ)
const DEFAULT_ACTIONS = [
    { icon: Package, text: 'เตรียมถุงยังชีพ น้ำดื่ม และเอกสารสำคัญ' },
    { icon: Zap, text: 'ย้ายของมีค่าและเครื่องใช้ไฟฟ้าขึ้นที่สูง' },
    { icon: Car, text: 'หาที่ฝากรถยนต์และมอเตอร์ไซค์ไว้ล่วงหน้า' },
];

const DISMISS_DATE_KEY = 'floodAlertDismissedDate';

// ใช้วันที่ตามเวลาเครื่องผู้ใช้ (toISOString เป็น UTC ทำให้ในไทยเปลี่ยนวันตอน 07:00)
function todayKey() {
    return new Date().toLocaleDateString('en-CA');
}

export function shouldAutoShowToday() {
    try {
        return localStorage.getItem(DISMISS_DATE_KEY) !== todayKey();
    } catch {
        return true;
    }
}

function markDismissedToday() {
    try {
        localStorage.setItem(DISMISS_DATE_KEY, todayKey());
    } catch {
        // ignore
    }
}

export default function FloodAlertPopup({ alerts = [], open, onOpenChange }) {
    const [index, setIndex] = useState(0);
    const [dontShowToday, setDontShowToday] = useState(false);
    const [closing, setClosing] = useState(false);

    useEffect(() => {
        if (open) {
            setIndex(0);
            setDontShowToday(false);
        }
    }, [open, alerts]);

    const current = alerts[index];

    const closeNow = useCallback(() => {
        if (dontShowToday) markDismissedToday();
        onOpenChange?.(false);
    }, [dontShowToday, onOpenChange]);

    const handleClose = useCallback(() => {
        if (closing) return;
        setClosing(true);
        setTimeout(() => {
            setClosing(false);
            if (index < alerts.length - 1) setIndex((i) => i + 1);
            else closeNow();
        }, 200);
    }, [closing, index, alerts.length, closeNow]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && handleClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, handleClose]);

    if (!open || !current) return null;

    const cfg = RISK_CONFIG[current.risk_level] || RISK_CONFIG.Warning;
    const Icon = cfg.icon;

    const alertDate = current.alert_date
        ? new Date(current.alert_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' })
        : null;

    const days = [
        ['วันนี้', current.risk_today],
        ['พรุ่งนี้', current.risk_tomorrow],
        ['มะรืนนี้', current.risk_day_after],
    ].map(([name, level]) => ({ name, level, style: DAY_LEVELS[level] || NO_DATA }));

    // วันที่เสี่ยงสูงสุด (ถ้าสูงถึงระดับ "ปานกลาง" ขึ้นไปจึงไฮไลต์)
    const peak = days.reduce((best, d) => (d.style.rank > best.style.rank ? d : best), days[0]);
    const showPeak = peak.style.rank >= 2;

    const customLines = (current.message || '').split('\n').map((t) => t.trim()).filter(Boolean);
    const actions = customLines.length ? customLines.map((text) => ({ icon: Check, text })) : DEFAULT_ACTIONS;
    const isLast = index >= alerts.length - 1;

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 pointer-events-none font-['Noto_Sans_Thai'] bg-slate-900/45"
            aria-live="polite"
        >
            <div
                role="alertdialog"
                aria-label="ประกาศแจ้งเตือนความเสี่ยงน้ำท่วม"
                className={`pointer-events-auto relative flex w-full sm:max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white text-slate-900 shadow-2xl ${closing ? 'flood-alert-out' : 'flood-alert-in'}`}
            >
                <button
                    onClick={handleClose}
                    aria-label="ปิดประกาศ"
                    className="absolute right-3 top-3 z-20 rounded-full p-2 text-slate-500 hover:bg-black/5 hover:text-slate-900"
                >
                    <X size={20} />
                </button>

                <div className="overflow-y-auto">
                    {/* ส่วนหัว */}
                    <div className={`bg-gradient-to-b ${cfg.band} px-5 pb-4 pt-6`}>
                        <div className="flex items-center gap-3">
                            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow ${cfg.iconBox}`}>
                                <Icon className="h-7 w-7" />
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${cfg.chip}`}>ระดับ{cfg.label}</span>
                        </div>
                        <h2 className="mt-3 pr-6 text-2xl font-bold leading-snug">
                            {current.title || 'เสี่ยงน้ำท่วมภายใน 3 วัน'}
                        </h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600">
                            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 shrink-0" />{current.location || 'ต.หาดใหญ่ อ.หาดใหญ่'}</span>
                            {alertDate && <span>· คาดการณ์ {alertDate}</span>}
                        </p>
                    </div>

                    <div className="space-y-5 px-5 pb-5 pt-4">
                        {/* ความเสี่ยง 3 วัน */}
                        <section aria-label="ความเสี่ยงสามวันข้างหน้า">
                            <div className="grid grid-cols-3 gap-2">
                                {days.map((d) => (
                                    <div key={d.name} className={`relative overflow-hidden rounded-xl px-1 pb-3 pt-4 text-center ${d.style.box} ${showPeak && d === peak ? 'ring-2 ring-offset-1 ring-slate-900/70' : ''}`}>
                                        <span className={`absolute inset-x-0 top-0 h-1.5 ${d.style.bar}`} />
                                        <span className="block text-xs opacity-80">{d.name}</span>
                                        <strong className="mt-0.5 block text-base leading-tight">{d.level || 'ไม่มีข้อมูล'}</strong>
                                    </div>
                                ))}
                            </div>
                            {showPeak && (
                                <p className="mt-2 text-center text-sm font-medium text-slate-700">
                                    ต้องระวังมากที่สุด: <b>{peak.name}</b> ({peak.level})
                                </p>
                            )}
                        </section>

                        {/* สิ่งที่ควรทำ */}
                        <section aria-label="สิ่งที่ควรทำตอนนี้">
                            <h3 className="mb-2 text-base font-bold">ควรทำตอนนี้</h3>
                            <ul className="space-y-2">
                                {actions.map(({ icon: ActionIcon, text }) => (
                                    <li key={text} className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-relaxed">
                                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800">
                                            <ActionIcon className="h-4 w-4" />
                                        </span>
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <p className="text-center text-xs leading-relaxed text-slate-500">
                            เป็นการประเมินความเสี่ยงจากข้อมูลล่าสุด ไม่ใช่คำยืนยันว่าน้ำจะท่วม
                            <br />แหล่งข้อมูล: เทศบาลนครหาดใหญ่
                        </p>

                        {alerts.length > 1 && (
                            <div className="flex items-center justify-center gap-3 border-t border-slate-200 pt-3">
                                <button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} aria-label="ประกาศก่อนหน้า"
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30">
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="text-sm text-slate-600">ประกาศ {index + 1} จาก {alerts.length}</span>
                                <button onClick={() => setIndex((i) => Math.min(alerts.length - 1, i + 1))} disabled={isLast} aria-label="ประกาศถัดไป"
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30">
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* ปุ่มด้านล่าง (ติดขอบล่างเสมอ) */}
                <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 p-4">
                    <button
                        onClick={handleClose}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3.5 text-base font-bold text-white hover:bg-teal-800 active:bg-teal-900"
                    >
                        <Check size={18} />
                        {isLast ? 'รับทราบ' : 'รับทราบ (ดูใบถัดไป)'}
                    </button>
                    <label className="flex cursor-pointer select-none items-center justify-center gap-2 text-sm text-slate-600">
                        <input
                            type="checkbox"
                            checked={dontShowToday}
                            onChange={(e) => setDontShowToday(e.target.checked)}
                            className="h-4 w-4 cursor-pointer accent-teal-700"
                        />
                        ไม่ต้องแจ้งเตือนอีกในวันนี้
                    </label>
                </div>
            </div>

            <style jsx>{`
                .flood-alert-in { animation: flood-alert-in 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                .flood-alert-out { animation: flood-alert-out 0.2s ease-in forwards; }
                @keyframes flood-alert-in { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes flood-alert-out { to { opacity: 0; transform: translateY(16px); } }
                @media (prefers-reduced-motion: reduce) {
                    .flood-alert-in, .flood-alert-out { animation: none; }
                }
            `}</style>
        </div>
    );
}