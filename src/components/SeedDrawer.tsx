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
      aria-label="تنظیمات تکرار آزمایش"
    >
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-[#0E1422] border-r border-slate-800/80 h-full overflow-y-auto p-5 sm:p-6 flex flex-col justify-between gap-6 shadow-2xl">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2 text-base font-bold text-[#F4F1EA]">
              <SlidersHorizontal className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>تنظیمات و کد تکرار</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره تنظیمات"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            اگر بخواهید همان نتیجه شبیه‌سازی‌های تصادفی را برای دوستی بفرستید، هر دو کافی است از یک{' '}
            <strong className="text-sky-300">کد آزمایش</strong> استفاده کنید. این کد روی رقم‌های واقعی عدد پی تغییری نمی‌گذارد.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="lab-seed-input" className="block text-xs font-medium text-[#939CAD]">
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
                  className="flex-1 rounded-lg border border-slate-700 bg-[#070A12] px-3 py-2.5 text-sm font-mono text-sky-300 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[44px]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  اعمال
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onGenerateSeed}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#111726] px-3 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-sky-400/60 transition-colors min-h-[44px]"
              >
                <Dices className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>کد تازه بساز</span>
              </button>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#111726] px-3 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>کپی کد</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={onShareUrl}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-sky-400/40 bg-sky-500/12 px-4 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors min-h-[44px]"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>نشانی این بخش کپی شد</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>کپی پیوند این وضعیت</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetLab();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-transparent px-4 py-2.5 text-xs font-medium text-[#C7CDD8] hover:bg-slate-800/60 hover:text-[#F4F1EA] transition-colors min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>بازگشت همه چیز به حالت اول</span>
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-800/80 bg-[#0A0E17] overflow-hidden">
            <button
              type="button"
              aria-expanded={techOpen}
              onClick={() => setTechOpen((p) => !p)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-[#C7CDD8] hover:bg-slate-800/40 transition-colors min-h-[44px]"
            >
              <span>اطلاعات فنی</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${techOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {techOpen && (
              <div className="border-t border-slate-800/80 px-4 py-3 text-xs text-[#C7CDD8] leading-relaxed space-y-2">
                <p>
                  تولید عددهای تصادفی با الگوریتم قطعی <span dir="ltr" className="type-mono-num text-sky-300">Mulberry32</span> و درهم‌ساز <span dir="ltr" className="type-mono-num text-sky-300">cyrb128</span> به‌طور کامل در مرورگر شما انجام می‌شود.
                </p>
                <p>
                  هر بخش جریان مستقل خود را دارد تا تغییر دادن یک آزمایش، ترتیب آزمایش‌های دیگر را به هم نریزد.
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
