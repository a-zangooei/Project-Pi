import React, { useState, useEffect, useRef } from 'react';
import { ChevronRight, ChevronLeft, List, Check, X } from 'lucide-react';
import { formatFaNumber } from '../lib/persianFormat';

export interface LessonMeta {
  step: number; // 1..7 (corresponds to Lesson 0..6)
  lessonNumber: number; // 0..6
  shortTitle: string;
  questionTitle: string;
}

export const LAB_LESSONS: LessonMeta[] = [
  {
    step: 1,
    lessonNumber: 0,
    shortTitle: 'پرسش آغازین',
    questionTitle: 'آیا تاریخ تولد شما ممکن است در عددهای تصادفی پیدا شود؟',
  },
  {
    step: 2,
    lessonNumber: 1,
    shortTitle: 'اتفاق نادر و سکه',
    questionTitle: 'چرا اتفاق نادر، غیرممکن نیست؟',
  },
  {
    step: 3,
    lessonNumber: 2,
    shortTitle: 'تکرار و دنباله ارقام',
    questionTitle: 'با تکرار آزمایش و طولانی‌تر شدن دنباله چه عوض می‌شود؟',
  },
  {
    step: 4,
    lessonNumber: 3,
    shortTitle: 'معنای بی‌نهایت',
    questionTitle: 'بی‌نهایت دقیقاً چه چیزی را تغییر می‌دهد؟',
  },
  {
    step: 5,
    lessonNumber: 4,
    shortTitle: 'الگوها در دنباله بی‌نهایت',
    questionTitle: 'آیا هر الگویی در یک دنباله تصادفی بی‌نهایت ظاهر می‌شود؟',
  },
  {
    step: 6,
    lessonNumber: 5,
    shortTitle: 'حالا نوبت عدد پی',
    questionTitle: 'درباره ارقام عدد پی چه می‌دانیم و چه نمی‌دانیم؟',
  },
  {
    step: 7,
    lessonNumber: 6,
    shortTitle: 'الگو در برابر معنا',
    questionTitle: 'چرا پیدا شدن یک الگو نشانه پیام پنهان نیست؟',
  },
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const activeLesson = LAB_LESSONS[currentStep - 1] ?? LAB_LESSONS[0];
  const progressPct = Math.round((currentStep / LAB_LESSONS.length) * 100);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentStep]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <nav aria-label="مسیر یادگیری" className="space-y-2.5" ref={menuRef}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-300 min-w-0">
          <span className="font-semibold text-sky-300 shrink-0 tabular-nums">
            بخش {formatFaNumber(currentStep)} از {formatFaNumber(LAB_LESSONS.length)}
          </span>
          <span className="text-slate-600 shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-100 font-medium truncate">
            {activeLesson.shortTitle}
          </span>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-haspopup="true"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#10182B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {menuOpen ? (
              <X className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            ) : (
              <List className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            )}
            <span>فهرست بخش‌ها</span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="انتخاب بخش"
              className="absolute left-0 top-full mt-2 w-72 sm:w-80 rounded-xl border border-slate-700/90 bg-[#0F172A] p-2 shadow-2xl z-40 space-y-1"
            >
              {LAB_LESSONS.map((lesson) => {
                const isCurrent = lesson.step === currentStep;
                const isDone = completedSteps.includes(lesson.step);
                return (
                  <button
                    key={lesson.step}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isCurrent}
                    onClick={() => {
                      onSelectStep(lesson.step);
                      setMenuOpen(false);
                    }}
                    className={`w-full text-right rounded-lg px-3 py-2.5 flex items-start gap-2.5 transition-colors min-h-[44px] ${
                      isCurrent
                        ? 'bg-sky-500/15 text-white border border-sky-400/50'
                        : 'text-slate-200 hover:bg-slate-800/80 border border-transparent'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold tabular-nums ${
                        isCurrent
                          ? 'bg-sky-400 text-slate-950'
                          : isDone
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        formatFaNumber(lesson.step)
                      )}
                    </span>
                    <span className="space-y-0.5 min-w-0">
                      <span className="block text-xs font-semibold">
                        {lesson.shortTitle}
                      </span>
                      <span className="block text-xs text-slate-300 leading-snug">
                        {lesson.questionTitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hairline calm reading progress bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className="h-full rounded-full bg-sky-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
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
  const prevLesson = currentStep > 1 ? LAB_LESSONS[currentStep - 2] : null;
  const nextLesson =
    currentStep < LAB_LESSONS.length ? LAB_LESSONS[currentStep] : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/90 pt-6">
      {prevLesson ? (
        <button
          type="button"
          onClick={() => onSelectStep(prevLesson.step)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700/80 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span>بخش قبلی: {prevLesson.shortTitle}</span>
        </button>
      ) : (
        <div />
      )}

      {nextLesson ? (
        <button
          type="button"
          onClick={() => onSelectStep(nextLesson.step)}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <span>بخش بعدی: {nextLesson.shortTitle}</span>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/15 px-5 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>مرور دوباره از بخش نخست</span>
        </button>
      )}
    </div>
  );
};
