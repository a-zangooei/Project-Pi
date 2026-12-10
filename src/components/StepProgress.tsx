import React, { useEffect, useRef } from 'react';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { formatFaNumber } from '../lib/persianFormat';

export interface LabStepMeta {
  step: number;
  shortTitle: string;
  fullTitle: string;
}

export const LAB_STEPS: LabStepMeta[] = [
  { step: 1, shortTitle: 'راز عدد پی', fullTitle: 'بخش ۱: راز عدد پی' },
  { step: 2, shortTitle: 'جستجو در پی', fullTitle: 'بخش ۲: جستجو در ارقام واقعی پی' },
  { step: 3, shortTitle: 'ساخت الگو', fullTitle: 'بخش ۳: الگوهای خودتان را بسازید' },
  { step: 4, shortTitle: 'آزمایش احتمال', fullTitle: 'بخش ۴: آزمایشگاه احتمال' },
  { step: 5, shortTitle: 'طول دنباله', fullTitle: 'بخش ۵: چرا طول دنباله مهم است؟' },
  { step: 6, shortTitle: 'مفهوم بی‌نهایت', fullTitle: 'بخش ۶: مفهوم بی‌نهایت' },
  { step: 7, shortTitle: 'الگو و معنا', fullTitle: 'بخش ۷: تفاوت الگو و معنا' },
  { step: 8, shortTitle: 'آزمون نهایی', fullTitle: 'بخش ۸: آزمون جمع‌بندی' },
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
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [currentStep]);

  return (
    <nav aria-label="پیشرفت گام‌به‌گام آزمایشگاه" className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
        <span>
          گام <strong className="text-slate-50">{formatFaNumber(currentStep)}</strong> از{' '}
          <span>{formatFaNumber(LAB_STEPS.length)}</span>
          <span className="mx-1.5 text-slate-500" aria-hidden="true">·</span>
          <span className="text-slate-100 font-medium">
            {LAB_STEPS[currentStep - 1]?.shortTitle}
          </span>
        </span>
        <span className="text-sky-300 font-medium tabular-nums">
          {formatFaNumber(progressPct)}٪ مسیر
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-sky-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Single horizontal row on mobile, 8-column grid on large screens */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-8 lg:overflow-visible lg:pb-0">
        {LAB_STEPS.map((item) => {
          const isCurrent = item.step === currentStep;
          const isDone = completedSteps.includes(item.step);
          return (
            <button
              key={item.step}
              ref={isCurrent ? activeRef : null}
              type="button"
              onClick={() => onSelectStep(item.step)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`shrink-0 flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isCurrent
                  ? 'border-sky-400 bg-sky-500/20 text-slate-50 font-semibold'
                  : isDone
                  ? 'border-emerald-500/40 bg-[#131F36] text-slate-100 hover:border-emerald-400/60'
                  : 'border-slate-800 bg-[#0F172A] text-slate-300 hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  isCurrent
                    ? 'bg-sky-400 text-slate-950'
                    : isDone
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-slate-800 text-slate-200'
                }`}
              >
                {isDone && !isCurrent ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  formatFaNumber(item.step)
                )}
              </span>
              <span className="whitespace-nowrap lg:truncate">{item.shortTitle}</span>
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 pt-5">
      {prevStep ? (
        <button
          type="button"
          onClick={() => onSelectStep(prevStep)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span>قبلی: {LAB_STEPS[prevStep - 1].shortTitle}</span>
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
          <span>بعدی: {LAB_STEPS[nextStep - 1].shortTitle}</span>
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
