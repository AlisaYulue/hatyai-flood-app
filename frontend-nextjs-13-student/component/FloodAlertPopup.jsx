// component/FloodAlertPopup.jsx
import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Siren, X, ChevronLeft, ChevronRight, MapPin, Check } from 'lucide-react';

const RISK_CONFIG = {
    Critical: {
        icon: Siren,
        badgeText: 'วิกฤต',
        header: 'bg-red-50 border-red-600',
        accent: 'text-red-700',
    },
    Warning: {
        icon: AlertTriangle,
        badgeText: 'เฝ้าระวัง',
        header: 'bg-amber-50 border-amber-500',
        accent: 'text-amber-800',
    },
};

const DEFAULT_ACTIONS = [
    'เตรียมถุงยังชีพ น้ำดื่ม และเอกสารสำคัญ',
    'ย้ายของมีค่าและเครื่องใช้ไฟฟ้าขึ้นที่สูง',
    'หาที่ฝากรถยนต์และมอเตอร์ไซค์ไว้ล่วงหน้า',
];

// สีตามระดับความเสี่ยงแต่ละวัน
function getLevelStyle(level) {
    switch (level) {
        case 'เสี่ยงต่ำ':
            return 'bg-green-50 border-green-600 text-green-800';
        case 'เสี่ยงปานกลาง':
            return 'bg-amber-50 border-amber-500 text-amber-800';
        case 'เสี่ยงสูง':
            return 'bg-red-50 border-red-600 text-red-700';
        case 'วิกฤต':
            return 'bg-red-700 border-red-900 text-white';
        default:
            return 'bg-slate-100 border-slate-300 text-slate-600';
    }
}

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
            if (index < alerts.length - 1) {
                setIndex((i) => i + 1);
            } else {
                closeNow();
            }
        }, 200);
    }, [closing, index, alerts.length, closeNow]);

    if (!open || !current) return null;

    const cfg = RISK_CONFIG[current.risk_level] || RISK_CONFIG.Warning;
    const Icon = cfg.icon;

    // แสดงวันที่พร้อมปี พ.ศ.
    const alertDate = current.alert_date
        ? new Date(current.alert_date).toLocaleDateString('th-TH', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        })
        : null;

    const days = [
        ['วันนี้', current.risk_today],
        ['พรุ่งนี้', current.risk_tomorrow],
        ['มะรืน', current.risk_day_after],
    ];

    const navButton = 'w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30';

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none font-['Noto_Sans_Thai'] bg-slate-900/40"
            aria-live="polite"
        >
            <div
                role="alertdialog"
                aria-label="ประกาศแจ้งเตือนความเสี่ยงน้ำท่วม"
                className={`pointer-events-auto relative w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] ${closing ? 'flood-alert-out' : 'flood-alert-in'}`}
            >
                <button
                    onClick={handleClose}
                    aria-label="ปิดประกาศ"
                    className="absolute top-3 right-3 p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-black/5 z-20"
                >
                    <X size={20} />
                </button>

                <div className="overflow-y-auto">
                    {/* Header */}
                    <div className={`flex gap-3 items-start border-t-[6px] py-5 pl-5 pr-12 ${cfg.header}`}>
                        <Icon className={`w-9 h-9 shrink-0 ${cfg.accent}`} />
                        <div>
                            <p className={`text-sm font-bold ${cfg.accent}`}>ระดับ{cfg.badgeText}</p>
                            <h2 className="text-2xl font-bold leading-snug">
                                {current.title || 'เสี่ยงน้ำท่วมภายใน 3 วัน'}
                            </h2>
                            <p className="mt-1 flex items-center gap-1 text-sm text-slate-700">
                                <MapPin className="w-4 h-4 shrink-0" />
                                {current.location || 'ต.หาดใหญ่ อ.หาดใหญ่'}
                            </p>
                            {alertDate && <p className="text-sm text-slate-600">คาดการณ์ {alertDate}</p>}
                        </div>
                    </div>

                    <div className="p-5 space-y-5">
                        {/* ความเสี่ยง 3 วัน */}
                        <div className="grid grid-cols-3 gap-2">
                            {days.map(([name, level]) => (
                                <div
                                    key={name}
                                    className={`text-center py-2.5 px-1 rounded-lg border-b-4 ${getLevelStyle(level)}`}
                                >
                                    <span className="block text-xs opacity-80">{name}</span>
                                    <strong className="text-sm sm:text-base">{level || 'ไม่มีข้อมูล'}</strong>
                                </div>
                            ))}
                        </div>

                        {/* สิ่งที่ควรทำตอนนี้ */}
                        <div>
                            <h3 className="text-base font-bold mb-1">ควรทำตอนนี้</h3>
                            {current.message ? (
                                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                    {current.message}
                                </p>
                            ) : (
                                <ol className="divide-y divide-slate-200">
                                    {DEFAULT_ACTIONS.map((action, i) => (
                                        <li key={action} className="flex gap-3 py-2.5 text-sm">
                                            <span className="w-6 h-6 shrink-0 rounded-full bg-teal-50 text-teal-800 font-bold text-xs flex items-center justify-center">
                                                {i + 1}
                                            </span>
                                            {action}
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>

                        <p className="text-xs text-slate-500 text-center leading-relaxed">
                            เป็นการประเมินความเสี่ยงจากข้อมูลล่าสุด ไม่ใช่คำยืนยันว่าน้ำจะท่วม
                            <br />
                            แหล่งข้อมูล: เทศบาลนครหาดใหญ่
                        </p>

                        {/* สลับใบประกาศ */}
                        {alerts.length > 1 && (
                            <div className="flex items-center justify-center gap-3 border-t border-slate-200 pt-3">
                                <button
                                    onClick={() => setIndex((i) => Math.max(0, i - 1))}
                                    disabled={index === 0}
                                    className={navButton}
                                    aria-label="ประกาศก่อนหน้า"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="text-sm text-slate-600">
                                    ประกาศ {index + 1} จาก {alerts.length}
                                </span>
                                <button
                                    onClick={() => setIndex((i) => Math.min(alerts.length - 1, i + 1))}
                                    disabled={index === alerts.length - 1}
                                    className={navButton}
                                    aria-label="ประกาศถัดไป"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col gap-3">
                    <button
                        onClick={handleClose}
                        className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center justify-center gap-2"
                    >
                        <Check size={18} />
                        <span>{index < alerts.length - 1 ? 'รับทราบ (ดูใบถัดไป)' : 'รับทราบ'}</span>
                    </button>

                    <label className="flex items-center justify-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={dontShowToday}
                            onChange={(e) => setDontShowToday(e.target.checked)}
                            className="w-4 h-4 accent-teal-700 cursor-pointer"
                        />
                        <span>ไม่ต้องแจ้งเตือนอีกในวันนี้</span>
                    </label>
                </div>
            </div>

            <style jsx>{`
                .flood-alert-in {
                    animation: flood-alert-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .flood-alert-out {
                    animation: flood-alert-out 0.2s ease-in forwards;
                }
                @keyframes flood-alert-in {
                    from { opacity: 0; transform: translateY(12px) scale(0.96); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
                @keyframes flood-alert-out {
                    to { opacity: 0; transform: translateY(-8px) scale(0.96); }
                }
                @media (prefers-reduced-motion: reduce) {
                    .flood-alert-in,
                    .flood-alert-out {
                        animation: none;
                    }
                }
            `}</style>
        </div>
    );
}