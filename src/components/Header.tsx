import React from 'react';
import { Share2, Check, SlidersHorizontal, AlertCircle, FlaskConical } from 'lucide-react';
import type { ShareStatus } from '../experience/ExperienceContext';

interface HeaderProps {
  seed: string;
  isLabActive?: boolean;
  onSelectStep: (step: number) => void;
  onOpenLab: () => void;
  onOpenSeedDrawer: () => void;
  onShareUrl: () => void;
  shareStatus: ShareStatus;
}

export const Header: React.FC<HeaderProps> = ({
  seed,
  isLabActive = false,
  onSelectStep,
  onOpenLab,
  onOpenSeedDrawer,
  onShareUrl,
  shareStatus,
}) => {
  const shareAriaLabel =
    shareStatus === 'copied'
      ? 'پیوند تنظیمات کپی شد'
      : shareStatus === 'failed'
      ? 'کپی خودکار انجام نشد؛ پیوند برای کپی دستی نمایش داده شده است'
      : 'اشتراک‌گذاری تنظیمات فعلی';

  return (
    <header className="border-b border-slate-800/60 bg-[#0A0E17]">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6">
        <a
          href="#lab-top"
          onClick={(e) => {
            e.preventDefault();
            onSelectStep(1);
          }}
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-base font-bold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md px-1 py-1 min-h-[44px]"
        >
          <span className="type-mono-num text-sky-400 text-base sm:text-lg">π</span>
          <span>از تصادف تا بی‌نهایت</span>
        </a>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            data-testid="header-lab-btn"
            onClick={onOpenLab}
            aria-current={isLabActive ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              isLabActive
                ? 'border-sky-400/80 bg-sky-500/18 text-[#F4F1EA]'
                : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-sky-400/50 hover:text-[#F4F1EA]'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>آزمایشگاه</span>
          </button>

          <button
            type="button"
            onClick={onOpenSeedDrawer}
            aria-label={`تنظیمات تکرار آزمایش (کد فعلی: ${seed})`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors whitespace-nowrap min-h-[44px] min-w-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">تنظیمات</span>
            <span aria-hidden="true" className="hidden md:inline text-slate-600">
              ·
            </span>
            <span dir="ltr" className="hidden md:inline type-mono-num text-[#939CAD] text-xs">
              {seed}
            </span>
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            aria-label={shareAriaLabel}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border bg-[#111726] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 min-h-[44px] min-w-[42px] ${
              shareStatus === 'failed'
                ? 'border-amber-400/50 hover:border-amber-400'
                : 'border-slate-800 hover:border-slate-600'
            }`}
          >
            {shareStatus === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="hidden sm:inline text-emerald-300">کپی شد</span>
              </>
            ) : shareStatus === 'failed' ? (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline text-amber-200">کپی دستی</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <span className="hidden sm:inline">اشتراک</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
