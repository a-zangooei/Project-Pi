import React, { useMemo, useState, useEffect } from 'react';
import { Play, Pause, StepForward, RotateCcw, BookOpen, Infinity as InfinityIcon } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { findAllMatchIndices } from '../../lib/piSearch';
import { formatFaNumber } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { LearnMore } from '../LearnMore';

interface Module6InfinityConceptProps {
  seed: string;
  onCompleteStep: () => void;
}

const MAX_STREAM_LENGTH = 5000;

export const Module6InfinityConcept: React.FC<Module6InfinityConceptProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [currentLength, setCurrentLength] = useState<number>(100);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [customPattern, setCustomPattern] = useState<string>('');

  const seededPattern = useMemo(() => {
    const rng = createPrng(seed, 'module6-target-4');
    return rng.nextDigits(4);
  }, [seed]);

  const activePattern = useMemo(() => {
    const cleaned = customPattern.replace(/[^0-9]/g, '');
    if (cleaned.length >= 2 && cleaned.length <= 5) return cleaned;
    return seededPattern;
  }, [customPattern, seededPattern]);

  const streamDigits = useMemo(() => {
    const rng = createPrng(seed, 'module6-infinity-stream');
    return rng.nextDigits(MAX_STREAM_LENGTH);
  }, [seed]);

  useEffect(() => {
    if (!isPlaying) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCurrentLength(MAX_STREAM_LENGTH);
      setIsPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentLength((prev) => {
        if (prev >= MAX_STREAM_LENGTH) {
          setIsPlaying(false);
          return MAX_STREAM_LENGTH;
        }
        return Math.min(MAX_STREAM_LENGTH, prev + 150);
      });
    }, 180);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const visibleStream = streamDigits.slice(0, currentLength);
  const matches = useMemo(
    () => findAllMatchIndices(visibleStream, activePattern),
    [visibleStream, activePattern]
  );

  const previewWindowStart = Math.max(0, visibleStream.length - 420);
  const previewSlice = visibleStream.slice(previewWindowStart);
  const previewMatches = matches
    .filter((idx) => idx >= previewWindowStart)
    .map((idx) => idx - previewWindowStart);

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">بخش ۶ از ۸ · متناهی در برابر نامتناهی</div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          فرق یک کتاب بسیار بزرگ با دنباله‌ای که هیچ‌وقت تمام نمی‌شود چیست؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          دکمه «ادامه یافتن دنباله» را بزنید تا ببینید با رشد دنباله چطور رخدادهای تازه پدیدار می‌شوند.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="m6-pattern" className="text-xs font-medium text-slate-200">
              الگوی هدف (۲ تا ۵ رقم):
            </label>
            <input
              id="m6-pattern"
              type="text"
              dir="ltr"
              maxLength={5}
              value={customPattern || seededPattern}
              onChange={(e) => {
                setCustomPattern(e.target.value.replace(/[^0-9]/g, ''));
                onCompleteStep();
              }}
              className="w-28 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-amber-300 min-h-[40px]"
            />
            <span className="text-xs text-slate-200">
              طول فعلی: <strong className="text-sky-300">{formatFaNumber(currentLength)}</strong> از{' '}
              {formatFaNumber(MAX_STREAM_LENGTH)} رقم
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (currentLength >= MAX_STREAM_LENGTH) setCurrentLength(100);
                setIsPlaying((p) => !p);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 transition-colors min-h-[42px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>توقف</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>ادامه یافتن دنباله</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentLength((c) => Math.min(MAX_STREAM_LENGTH, c + 250));
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-700 transition-colors min-h-[42px]"
            >
              <StepForward className="h-4 w-4" aria-hidden="true" />
              <span>+{formatFaNumber(250)} رقم</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentLength(100);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors min-h-[42px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>از ۱۰۰ رقم</span>
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          {matches.length > 0 ? (
            <span className="text-emerald-300 font-medium">
              الگوی <span dir="ltr" className="font-mono text-slate-50">{activePattern}</span> تا این طول{' '}
              <strong>{formatFaNumber(matches.length)} بار</strong> دیده شد (نخستین بار در رقم{' '}
              <strong>{formatFaNumber(matches[0] + 1)}</strong>).
            </span>
          ) : (
            <span className="text-amber-300 font-medium">
              تا رقم {formatFaNumber(currentLength)} هنوز دیده نشده است؛ طول دنباله را زیاد کنید.
            </span>
          )}
          <span className="text-xs text-slate-300">نمایش بخش انتهایی دنباله</span>
        </div>

        <DigitHighlighter
          digits={previewSlice}
          pattern={activePattern}
          matchIndices={previewMatches}
          maxDisplayChars={420}
          startPosition1Based={previewWindowStart + 1}
        />
      </div>

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        در یک دنباله تصادفی بی‌نهایت، هر الگوی متناهی تقریباً به‌طور قطع دیده می‌شود؛ اما درباره عدد پی هنوز این موضوع اثبات نشده است.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: تفاوت علمی دنباله تصادفی و عدد پی">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sky-300 font-semibold text-sm">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>دنباله متناهی (دارای پایان)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              حتی یک میلیون رقم تصادفی هم هنوز محدود است؛ احتمال دیدن الگو می‌تواند بالا باشد، اما قطعیت ندارد.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
              <InfinityIcon className="h-4 w-4" aria-hidden="true" />
              <span>دنباله نامتناهی تصادفی مستقل</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              در مدل ریاضیِ یک دنباله بی‌نهایت از ارقام تصادفی مستقل، هر الگوی متناهی «تقریباً به‌طور قطع» (با احتمال ۱) ظاهر می‌شود.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-4 space-y-2 text-xs sm:text-sm text-slate-200">
          <div className="font-semibold text-amber-200">مرز دقت علمی درباره عدد پی:</div>
          <p>
            <strong className="text-slate-50">آنچه ثابت شده:</strong> عدد پی گنگ است؛ ارقامش بی‌انتها و بدون تکرار دوره‌ای هستند.
          </p>
          <p>
            <strong className="text-slate-50">آنچه هنوز ثابت نشده:</strong> هنوز اثبات نشده که عدد پی یک «عدد نرمال» است؛ بنابراین هنوز هیچ اثبات ریاضی نداریم که هر تاریخ تولد یا هر دنباله دلخواه حتماً درون پی وجود دارد.
          </p>
        </div>
      </LearnMore>
    </div>
  );
};
