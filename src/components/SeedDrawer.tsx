import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Dices,
  Copy,
  Check,
  RotateCcw,
  Share2,
  ChevronDown,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';
import type { ShareStatus } from '../experience/ExperienceContext';
import { normalizeSeed } from '../lib/prng';

interface SeedDrawerProps {
  open: boolean;
  seed: string;
  onClose: () => void;
  onApplySeed: (newSeed: string) => void;
  onGenerateSeed: () => void;
  onResetLab: () => void;
  onShareUrl: () => void;
  shareStatus: ShareStatus;
  lastShareUrl: string | null;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const SeedDrawer: React.FC<SeedDrawerProps> = ({
  open,
  seed,
  onClose,
  onApplySeed,
  onGenerateSeed,
  onResetLab,
  onShareUrl,
  shareStatus,
  lastShareUrl,
}) => {
  const [draftSeed, setDraftSeed] = useState(seed);
  const [copyCodeStatus, setCopyCodeStatus] = useState<ShareStatus>('idle');
  const [techOpen, setTechOpen] = useState(false);

  const panelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const seedInputRef = useRef<HTMLInputElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftSeed(seed);
  }, [seed]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setCopyCodeStatus('idle');
      return;
    }

    prevFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusedRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeSeed(draftSeed);
    setDraftSeed(cleaned);
    onApplySeed(cleaned);
  };

  const handleCopyCode = async () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(seed);
      setCopyCodeStatus('copied');
      copyTimerRef.current = window.setTimeout(() => {
        setCopyCodeStatus('idle');
        copyTimerRef.current = null;
      }, 2200);
    } catch {
      setCopyCodeStatus('failed');
      seedInputRef.current?.focus();
      seedInputRef.current?.select();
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

      <aside
        ref={panelRef}
        className="relative z-10 w-full max-w-md bg-[#0E1422] border-r border-slate-800/80 h-full overflow-y-auto p-5 sm:p-6 flex flex-col justify-between gap-6 shadow-2xl"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2 text-base font-bold text-[#F4F1EA]">
              <SlidersHorizontal className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>تنظیمات و کد تکرار</span>
            </div>
            <button
              ref={closeButtonRef}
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
                  ref={seedInputRef}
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
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#111726] px-3 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-sky-400/60 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Dices className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>کد تازه بساز</span>
              </button>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#111726] px-3 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {copyCodeStatus === 'copied' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">کپی شد</span>
                  </>
                ) : copyCodeStatus === 'failed' ? (
                  <>
                    <AlertCircle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <span className="text-amber-200">کپی دستی</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>کپی کد</span>
                  </>
                )}
              </button>
            </div>

            {copyCodeStatus === 'failed' && (
              <p role="status" className="text-xs text-amber-200 leading-relaxed">
                مرورگر اجازه کپی خودکار نداد؛ کد بالا انتخاب شده است و می‌توانید دستی آن را کپی کنید.
              </p>
            )}

            <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={onShareUrl}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-sky-400/40 bg-sky-500/12 px-4 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {shareStatus === 'copied' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>نشانی تنظیمات کپی شد</span>
                  </>
                ) : shareStatus === 'failed' ? (
                  <>
                    <AlertCircle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <span className="text-amber-200">کپی خودکار ناموفق بود</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>کپی پیوند این وضعیت</span>
                  </>
                )}
              </button>

              {shareStatus === 'failed' && lastShareUrl && (
                <div role="status" data-testid="drawer-share-fallback" className="space-y-1.5">
                  <p className="text-xs text-amber-200">
                    پیوند زیر را انتخاب و به‌صورت دستی کپی کنید:
                  </p>
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={lastShareUrl}
                    aria-label="نشانی اشتراکی قابل کپی دستی"
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full rounded-lg border border-amber-400/40 bg-[#070A12] px-3 py-2 font-mono text-xs text-sky-200 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                </div>
              )}

              <p className="text-[11px] text-[#939CAD] leading-relaxed">
                پیوند اشتراکی فقط تنظیمات و کد آزمایش را منتقل می‌کند؛ جستجوهای شخصی شما در عدد π هرگز داخل نشانی ذخیره نمی‌شوند.
              </p>

              <button
                type="button"
                onClick={() => {
                  onResetLab();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-transparent px-4 py-2.5 text-xs font-medium text-[#C7CDD8] hover:bg-slate-800/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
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
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-[#C7CDD8] hover:bg-slate-800/40 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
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
