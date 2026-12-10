import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';

export interface LabStepMeta {
  step: number;
  shortTitle: string;
  fullTitle: string;
}

export const LAB_STEPS: LabStepMeta[] = [
  { step: 1, shortTitle: 'راز عدد پی', fullTitle: 'بخش ۱: راز عدد پی چیست؟' },
  { step: 2, shortTitle: 'جستجو در پی', fullTitle: 'بخش ۲: جستجو در ارقام واقعی پی' },
  { step: 3, shortTitle: 'ساخت الگو', fullTitle: 'بخش ۳: الگوهای خودتان را بسازید' },
  { step: 4, shortTitle: 'آزمایش احتمال', fullTitle: 'بخش ۴: آزمایشگاه احتمال' },
  { step: 5, shortTitle: 'طول دنباله', fullTitle: 'بخش ۵: چرا طول دنباله مهم است؟' },
  { step: 6, shortTitle: 'مفهوم بی‌نهایت', fullTitle: 'بخش ۶: مفهوم بی‌نهایت و مرز دقت علمی' },
  { step: 7, shortTitle: 'الگو و معنا', fullTitle: 'بخش ۷: تفاوت بزرگ الگو و معنا' },
  { step: 8, shortTitle: 'آزمون نهایی', fullTitle: 'بخش ۸: چالش جمع‌بندی و نتیجه‌گیری' },
];

interface StepProgressProps {
  currentStep: number;
  completedSteps: number[];
  onSelectStep: (step: number) => void;
}

export const StepProgress: React.FC<StepProgressProps> = ({
  currentStep,
  completedSteps,
  onSelectStep,
}) => {
  const progressPct = Math.round((currentStep / LAB_STEPS.length) * 100);

  return (
    <nav aria-label="پیشرفت گام‌به‌گام آزمایشگاه" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          گام <strong className="text-slate-100 tabular-nums">{currentStep}</strong> از{' '}
          <span className="tabular-nums">{LAB_STEPS.length}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="text-slate-200 font-medium">
            {LAB_STEPS[currentStep - 1]?.fullTitle}
          </span>
        </span>
        <span className="tabular-nums text-sky-400">{progressPct}٪ مسیر</span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-sky-400 transition-transform duration-300 origin-right"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {LAB_STEPS.map((item) => {
          const isCurrent = item.step === currentStep;
          const isDone = completedSteps.includes(item.step);
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onSelectStep(item.step)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center justify-start gap-2 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isCurrent
                  ? 'border-sky-400/70 bg-sky-500/15 text-slate-100 font-semibold'
                  : isDone
                  ? 'border-slate-700/80 bg-[#141F36] text-slate-200 hover:border-slate-600'
                  : 'border-slate-800/80 bg-[#0F172A] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-mono tabular-nums ${
                  isCurrent
                    ? 'bg-sky-400 text-slate-950 font-bold'
                    : isDone
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {item.step}
              </span>
              <span className="truncate">{item.shortTitle}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface StepFooterNavProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
}

export const StepFooterNav: React.FC<StepFooterNavProps> = ({
  currentStep,
  onSelectStep,
}) => {
  const prevStep = currentStep > 1 ? currentStep - 1 : null;
  const nextStep = currentStep < LAB_STEPS.length ? currentStep + 1 : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6">
      {prevStep ? (
        <button
          type="button"
          onClick={() => onSelectStep(prevStep)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span>مرحله قبل: {LAB_STEPS[prevStep - 1].shortTitle}</span>
        </button>
      ) : (
        <div />
      )}

      {nextStep ? (
        <button
          type="button"
          onClick={() => onSelectStep(nextStep)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>مرحله بعد: {LAB_STEPS[nextStep - 1].shortTitle}</span>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/15 px-5 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>بازگشت به آغاز آزمایشگاه</span>
        </button>
      )}
    </div>
  );
};
