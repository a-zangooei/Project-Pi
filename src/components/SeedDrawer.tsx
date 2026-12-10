import React, { useState, useEffect } from 'react';
import { X, Dices, Copy, Check, RotateCcw, Share2, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { normalizeSeed } from '../lib/prng';

interface SeedDrawerProps {
  open: boolean;
  seed: string;
  onClose: () => void;
  onApplySeed: (newSeed: string) => void;
  onGenerateSeed: () => void;
  onResetLab: () => void;
  onShareUrl: () => void;
  copiedShare: boolean;
}

export const SeedDrawer: React.FC<SeedDrawerProps> = ({
  open,
  seed,
  onClose,
  onApplySeed,
  onGenerateSeed,
  onResetLab,
  onShareUrl,
  copiedShare,
}) => {
  const [draftSeed, setDraftSeed] = useState(seed);
  const [copiedCode, setCopiedCode] = useState(false);
  const [techOpen, setTechOpen] = useState(false);

  useEffect(() => {
    setDraftSeed(seed);
  }, [seed]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeSeed(draftSeed);
    setDraftSeed(cleaned);
    onApplySeed(cleaned);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(seed);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات کد آزمایش"
    >
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-[#0E1629] border-r border-slate-800 h-full overflow-y-auto p-5 sm:p-6 flex flex-col justify-between gap-6 shadow-2xl">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2 text-base font-bold text-slate-100">
              <SlidersHorizontal className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>کد آزمایش تکرارپذیر</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره کد آزمایش"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">
            دو کاربر با یک <strong className="text-sky-300">کد آزمایش</strong> یکسان، دقیقاً آزمایش‌های تصادفی مشابهی می‌بینند. این کد فقط برای شبیه‌سازی‌هاست و ارقام واقعی عدد پی را تغییر نمی‌دهد.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="lab-seed-input" className="block text-xs font-medium text-slate-300">
                کد آزمایش فعلی:
              </label>
              <div className="flex gap-2">
                <input
                  id="lab-seed-input"
                  type="text"
                  dir="ltr"
                  value={draftSeed}
                  onChange={(e) => setDraftSeed(e.target.value)}
                  onBlur={() => {
                    const cleaned = normalizeSeed(draftSeed);
                    if (cleaned !== seed) {
                      setDraftSeed(cleaned);
                      onApplySeed(cleaned);
                    }
                  }}
                  placeholder="PI2026"
                  maxLength={48}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-sky-300 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[44px]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  اعمال
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onGenerateSeed}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors min-h-[44px]"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>کد تصادفی جدید</span>
              </button>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors min-h-[44px]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>کپی کد آزمایش</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onShareUrl}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[44px]"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>نشانی آزمایش کپی شد</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>کپی پیوند اشتراک‌گذاری</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetLab();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-transparent px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>بازنشانی کل آزمایشگاه</span>
              </button>
            </div>
          </form>

          {/* Technical Details Accordion */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] overflow-hidden">
            <button
              type="button"
              aria-expanded={techOpen}
              onClick={() => setTechOpen((p) => !p)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-slate-300 hover:bg-slate-800/60 transition-colors min-h-[44px]"
            >
              <span>اطلاعات فنی</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${techOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {techOpen && (
              <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-300 leading-relaxed space-y-2">
                <p>
                  تولید دنباله‌های تصادفی این آزمایشگاه با الگوریتم قطعی <span dir="ltr" className="font-mono text-sky-300">Mulberry32</span> (و تابع درهم‌سازی <span dir="ltr" className="font-mono text-sky-300">cyrb128</span>) کاملاً در مرورگر شما انجام می‌شود.
                </p>
                <p>
                  هر بخش از جریان عددسازی مستقل استفاده می‌کند تا نتیجه آزمایش‌های یکسان با یک کد آزمایش همیشه قابل تکرار باشد.
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
