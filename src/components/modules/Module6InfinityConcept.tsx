import React, { useMemo, useState, useEffect } from 'react';
import { Play, Pause, StepForward, RotateCcw, BookOpen, Infinity as InfinityIcon } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { findAllMatchIndices } from '../../lib/piSearch';
import { formatFaNumber } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';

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

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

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

  // Show tail window around the latest portion or around first match
  const previewWindowStart = Math.max(0, visibleStream.length - 420);
  const previewSlice = visibleStream.slice(previewWindowStart);
  const previewMatches = matches
    .filter((idx) => idx >= previewWindowStart)
    .map((idx) => idx - previewWindowStart);

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش ششم</span>
          <span aria-hidden="true">·</span>
          <span>متناهی در برابر نامتناهی و مرز دقت علمی درباره پی</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          مفهوم بی‌نهایت: چرا کتابِ بی‌انتها با هر کتاب معمولی فرق دارد؟
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          یک کتاب معمولی هر چقدر هم قطور باشد، صفحه آخر دارد. اما یک دنباله نامتناهی هیچ رقم پایانی ندارد. بیایید ببینیم چه اتفاقی می‌افتد وقتی یک دنباله تصادفیِ در حال رشد متوقف نمی‌شود، و چرا نباید این نتیجه را بدون اثبات به عدد پی تعمیم دهیم.
        </p>
      </div>

      {/* Analogy pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sky-300 font-semibold text-sm">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>دنباله متناهی (مثل یک کتاب دارای صفحه آخر)</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            حتی اگر ۱ میلیون یا ۱ میلیارد رقم تصادفی تولید کنیم، هنوز یک «برش متناهی» داریم. ممکن است یک الگوی دلخواه با احتمال بالا دیده شود، اما هیچ قانون ریاضی نمی‌گوید در این نمونه محدود <em>حتماً</em> وجود دارد.
          </p>
        </div>

        <div className="rounded-xl border border-indigo-500/35 bg-[#111A2E] p-5 space-y-2">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <InfinityIcon className="h-4 w-4" aria-hidden="true" />
            <span>دنباله نامتناهی تصادفی مستقل و یکنواخت</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            در مدل ریاضیِ یک دنباله بی‌نهایت از ارقام تصادفی مستقل، هر الگوی متناهی <strong className="text-slate-100">«تقریباً به‌طور قطع» (Almost Surely)</strong> ظاهر می‌شود؛ یعنی احتمال رخ دادن آن در کل بی‌نهایت برابر ۱ است.
          </p>
        </div>
      </div>

      {/* Interactive Extending Stream */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="m6-pattern" className="text-xs text-slate-300">
              الگوی هدف (۲ تا ۵ رقم):
            </label>
            <input
              id="m6-pattern"
              type="text"
              dir="ltr"
              maxLength={5}
              value={customPattern || seededPattern}
              onChange={(e) => setCustomPattern(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-28 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-sm font-mono text-amber-300 min-h-[38px]"
            />
            <span className="text-xs text-slate-400 tabular-nums">
              طول فعلی دنباله: <strong className="text-sky-300">{formatFaNumber(currentLength)}</strong> از {formatFaNumber(MAX_STREAM_LENGTH)} رقم
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (currentLength >= MAX_STREAM_LENGTH) setCurrentLength(100);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors min-h-[40px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>توقف</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ادامه یافتن دنباله</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentLength((c) => Math.min(MAX_STREAM_LENGTH, c + 250));
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors min-h-[40px]"
            >
              <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+۲۵۰ رقم</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentLength(100);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>از ۱۰۰ رقم</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          {matches.length > 0 ? (
            <span className="text-emerald-300 font-medium">
              الگوی <span dir="ltr" className="font-mono text-slate-100">{activePattern}</span> تا این طول{' '}
              <strong>{formatFaNumber(matches.length)} بار</strong> ظاهر شده است (نخستین بار در رقم{' '}
              <strong className="tabular-nums">{formatFaNumber(matches[0] + 1)}</strong>).
            </span>
          ) : (
            <span className="text-amber-300 font-medium">
              تا رقم {formatFaNumber(currentLength)} هنوز ظاهر نشده است؛ طول دنباله را افزایش دهید.
            </span>
          )}
          <span className="text-slate-500">نمایش آخرین بخش دنباله در حال گسترش</span>
        </div>

        <DigitHighlighter
          digits={previewSlice}
          pattern={activePattern}
          matchIndices={previewMatches}
          maxDisplayChars={420}
          startPosition1Based={previewWindowStart + 1}
        />
      </div>

      {/* Crucial Scientific Distinction about Pi */}
      <div className="rounded-xl border border-amber-500/35 bg-[#111A2E] p-5 space-y-3">
        <h2 className="text-base font-semibold text-amber-200">
          مرز دقت علمی: آیا می‌توان نتیجه «دنباله تصادفی نامتناهی» را به عدد پی منتقل کرد؟
        </h2>
        <div className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-slate-100">خیر، نه به‌صورت اثبات‌شده.</strong> دو حقیقت ریاضی را باید از هم جدا کرد:
          </p>
          <ul className="list-disc pr-5 space-y-1.5 text-slate-300">
            <li>
              <strong className="text-slate-100">آنچه ثابت شده است:</strong> عدد پی گنگ است؛ بنابراین دنباله اعشاری آن هرگز تمام نمی‌شود و هرگز وارد دوره تکراری ثابت نمی‌شود.
            </li>
            <li>
              <strong className="text-slate-100">آنچه هنوز ثابت نشده است:</strong> ریاضی‌دانان هنوز اثبات نکرده‌اند که عدد پی یک «عدد نرمال» (Normal Number) است — یعنی عددی که در آن همه ارقام و بلوک‌های عددی در بلندمدت با فراوانی برابر ظاهر شوند. بنابراین، برخلاف مدل دنباله تصادفی نامتناهی، <strong className="text-slate-100">هنوز اثبات ریاضی نداریم که هر تاریخ تولد یا هر دنباله متناهی دلخواه حتماً در پی ظاهر می‌شود</strong> (هرچند در میلیاردها رقم بررسی‌شده تا امروز رفتاری شبیه اعداد نرمال نشان داده است).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
