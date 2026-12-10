import React from 'react';
import { Share2, Check } from 'lucide-react';

interface HeaderProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  onShareUrl: () => void;
  copiedShare: boolean;
}

const NAV_ITEMS = [
  { step: 1, label: 'آشنایی با پی' },
  { step: 2, label: 'جستجو و الگو' },
  { step: 4, label: 'آزمایشگاه احتمال' },
  { step: 6, label: 'بی‌نهایت و معنا' },
  { step: 8, label: 'آزمون نهایی' },
];

export const Header: React.FC<HeaderProps> = ({
  currentStep,
  onSelectStep,
  onShareUrl,
  copiedShare,
}) => {
  const isActiveGroup = (navStep: number) => {
    if (navStep === 1) return currentStep === 1;
    if (navStep === 2) return currentStep === 2 || currentStep === 3;
    if (navStep === 4) return currentStep === 4 || currentStep === 5;
    if (navStep === 6) return currentStep === 6 || currentStep === 7;
    return currentStep === 8;
  };

  return (
    <header className="border-b border-slate-800/90 bg-[#0B1120]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#lab-top"
          onClick={(e) => {
            e.preventDefault();
            onSelectStep(1);
          }}
          className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md px-1 py-0.5"
        >
          <span className="ltr-inline font-mono text-sky-400 ml-1.5">π</span>{' '}
          آزمایشگاه الگوهای بی‌نهایت
        </a>

        <nav
          aria-label="ناوبری بخش‌های آزمایشگاه"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-400"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActiveGroup(item.step);
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 pb-1 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-t-sm ${
                  active
                    ? 'border-sky-400 text-slate-100'
                    : 'border-transparent hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onShareUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 min-h-[40px]"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>پیوند کپی شد</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>اشتراک آزمایش</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
