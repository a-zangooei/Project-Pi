import React from 'react';
import { Share2, Check, SlidersHorizontal } from 'lucide-react';

interface HeaderProps {
  seed: string;
  onSelectStep: (step: number) => void;
  onOpenSeedDrawer: () => void;
  onShareUrl: () => void;
  copiedShare: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  seed,
  onSelectStep,
  onOpenSeedDrawer,
  onShareUrl,
  copiedShare,
}) => {
  return (
    <header className="border-b border-slate-800/90 bg-[#0B1120]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
        <a
          href="#lab-top"
          onClick={(e) => {
            e.preventDefault();
            onSelectStep(1);
          }}
          className="text-sm sm:text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md px-1 py-1"
        >
          <span className="ltr-inline font-mono text-sky-400 ml-1">π</span>{' '}
          آزمایشگاه الگوهای بی‌نهایت
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSeedDrawer}
            aria-label={`باز کردن تنظیمات کد آزمایش (${seed})`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111A2E] px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/60 hover:text-slate-100 transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>کد آزمایش</span>
            <span dir="ltr" className="hidden sm:inline font-mono text-sky-300 text-xs">
              {seed}
            </span>
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 sm:px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 min-h-[40px]"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">کپی شد</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">اشتراک</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
