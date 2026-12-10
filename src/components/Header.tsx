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
    <header className="border-b border-slate-800/80 bg-[#0B1120]">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <a
          href="#lab-top"
          onClick={(e) => {
            e.preventDefault();
            onSelectStep(1);
          }}
          className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md px-1 py-1"
        >
          <span className="ltr-inline font-mono text-sky-400">π</span>
          <span>از تصادف تا بی‌نهایت</span>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSeedDrawer}
            aria-label={`تنظیمات تکرار آزمایش (کد فعلی: ${seed})`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#10182B] px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>تنظیمات</span>
            <span dir="ltr" className="hidden sm:inline font-mono text-slate-300 text-xs">
              · {seed}
            </span>
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 min-h-[40px]"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="hidden sm:inline">کپی شد</span>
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
