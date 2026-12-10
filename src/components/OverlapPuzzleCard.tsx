import React, { useEffect, useMemo, useState } from 'react';
import { HelpCircle, Play, Pause, RotateCcw, CheckCircle2, Sparkles } from 'lucide-react';
import { get111Vs123PuzzleStats } from '../lib/piChallenge';
import { formatPercentFa } from '../lib/persianFormat';
import { LearnMore } from './LearnMore';

interface OverlapPuzzleCardProps {
  onCompleteStep: () => void;
  onTryPatternInLab?: (pattern: string) => void;
}

type PuzzleChoice = '123' | '111' | 'equal';

const TRACK_123_DIGITS = '9412385012374';
const TRACK_111_DIGITS = '9411115072111';

export const OverlapPuzzleCard: React.FC<OverlapPuzzleCardProps> = ({
  onCompleteStep,
  onTryPatternInLab,
}) => {
  const [choice, setChoice] = useState<PuzzleChoice | null>(null);
  // Visual frame 0..3 showing why 111 overlaps inside '1111' while 123 resets
  const [demoStep, setDemoStep] = useState<number>(0);
  const [isPlayingDemo, setIsPlayingDemo] = useState<boolean>(false);

  const stats = useMemo(() => get111Vs123PuzzleStats(1000), []);

  useEffect(() => {
    if (!isPlayingDemo) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDemoStep(3);
      setIsPlayingDemo(false);
      return;
    }

    const timer = window.setInterval(() => {
      setDemoStep((prev) => {
        if (prev >= 3) {
          setIsPlayingDemo(false);
          return 3;
        }
        return prev + 1;
      });
    }, 950);

    return () => window.clearInterval(timer);
  }, [isPlayingDemo]);

  const handleGuess = (picked: PuzzleChoice) => {
    setChoice(picked);
    setDemoStep(1);
    setIsPlayingDemo(true);
    onCompleteStep();
  };

  const isCorrect = choice === '123';

  return (
    <section
      aria-label="معمای بصری ۱۱۱ در برابر ۱۲۳"
      className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-5"
    >
      <div className="flex items-start gap-2.5">
        <HelpCircle className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            معمای پنجره‌های لغزان: بین <span dir="ltr" className="font-mono text-sky-300">123</span> و{' '}
            <span dir="ltr" className="font-mono text-amber-300">111</span> کدام برنده می‌شود؟
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            در هر سه رقمِ تکی، احتمال ظاهر شدن{' '}
            <span dir="ltr" className="font-mono text-sky-300 font-semibold">123</span> و{' '}
            <span dir="ltr" className="font-mono text-amber-300 font-semibold">111</span> دقیقاً یکسان و برابر <strong className="text-white">۱ در ۱٬۰۰۰</strong> است. اما در یک رشته ۱٬۰۰۰ رقمی چطور؟
          </p>
        </div>
      </div>

      {/* Step 1: Prediction */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => handleGuess('123')}
          aria-pressed={choice === '123'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === '123'
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          <span dir="ltr" className="font-mono font-bold mx-1">123</span> بیشتر پیدا می‌شود
        </button>

        <button
          type="button"
          onClick={() => handleGuess('111')}
          aria-pressed={choice === '111'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === '111'
              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          <span dir="ltr" className="font-mono font-bold mx-1">111</span> بیشتر پیدا می‌شود
        </button>

        <button
          type="button"
          onClick={() => handleGuess('equal')}
          aria-pressed={choice === 'equal'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === 'equal'
              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          شانس هر دو دقیقاً برابر است
        </button>
      </div>

      {choice !== null && (
        <div
          data-testid="overlap-puzzle-reveal"
          className="animate-soft-reveal rounded-2xl border border-slate-700/80 bg-[#080D1A] p-4 sm:p-5 space-y-5"
        >
          {/* Step 2: Animated Visual Comparison of Overlap */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-5 w-5 text-sky-400 shrink-0" aria-hidden="true" />
                )}
                <span className={`text-sm font-bold ${isCorrect ? 'text-emerald-300' : 'text-sky-300'}`}>
                  {isCorrect
                    ? 'آفرین! 123 واقعاً شانس بیشتری دارد.'
                    : 'غافلگیرکننده است: 123 شانس بیشتری دارد!'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (demoStep >= 3) setDemoStep(0);
                    setIsPlayingDemo((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 min-h-[34px]"
                >
                  {isPlayingDemo ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlayingDemo ? 'توقف' : 'ببین چطور هم‌پوشانی می‌سازد'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlayingDemo(false);
                    setDemoStep((s) => (s + 1) % 4);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#10182B] px-2.5 py-1.5 text-xs text-slate-200 min-h-[34px]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>قدم بعدی</span>
                </button>
              </div>
            </div>

            {/* Two live comparison tracks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Track 123 */}
              <div className="rounded-xl border border-sky-500/35 bg-[#0D1528] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span dir="ltr" className="font-mono font-bold text-sky-300 text-sm">123</span>
                  <span className="text-sky-300 font-bold tabular-nums">{formatPercentFa(stats.prob123, 1)}</span>
                </div>
                <div dir="ltr" className="flex items-center justify-center gap-0.5 font-mono text-sm">
                  {TRACK_123_DIGITS.split('').map((d, idx) => {
                    const hit1 = demoStep >= 1 && idx >= 2 && idx <= 4;
                    const hit2 = demoStep >= 3 && idx >= 8 && idx <= 10;
                    const isWindow = hit1 || hit2;
                    return (
                      <span
                        key={idx}
                        className={`inline-flex h-7 w-6 items-center justify-center rounded transition-colors ${
                          isWindow
                            ? 'bg-sky-400 text-slate-950 font-bold'
                            : 'bg-slate-900/90 text-slate-400'
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {demoStep >= 2
                    ? 'بعد از 3، هیچ 123 تازه‌ای نمی‌تواند از وسطِ قبلی شروع شود؛ پس رخدادها پخش‌تر می‌افتند.'
                    : 'روی رقم 3 تمام می‌شود و با خودش گره نمی‌خورد.'}
                </p>
              </div>

              {/* Track 111 */}
              <div className="rounded-xl border border-amber-500/35 bg-[#0D1528] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span dir="ltr" className="font-mono font-bold text-amber-300 text-sm">111</span>
                  <span className="text-amber-300 font-bold tabular-nums">{formatPercentFa(stats.prob111, 1)}</span>
                </div>
                <div dir="ltr" className="flex items-center justify-center gap-0.5 font-mono text-sm">
                  {TRACK_111_DIGITS.split('').map((d, idx) => {
                    const hit1 = demoStep >= 1 && idx >= 2 && idx <= 4;
                    const hit2Overlap = demoStep >= 2 && idx >= 3 && idx <= 5;
                    const hit3 = demoStep >= 3 && idx >= 10 && idx <= 12;
                    return (
                      <span
                        key={idx}
                        className={`inline-flex h-7 w-6 items-center justify-center rounded transition-colors ${
                          hit2Overlap && hit1
                            ? 'bg-amber-300 text-slate-950 font-bold ring-2 ring-white'
                            : hit1 || hit2Overlap || hit3
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-slate-900/90 text-slate-400'
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {demoStep >= 2
                    ? 'نگاه کن! در 1111 دو بار 111 روی هم می‌افتند. رخدادها خوشه‌ای می‌شوند، پس دنباله‌های بیشتری اصلاً به 111 نمی‌رسند!'
                    : 'وقتی 111 می‌آید، رقم بعدی اگر 1 باشد یک 111 دیگر بلافاصله می‌سازد.'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">
            میانگین تعداد دفعاتی که هر دو در ۱٬۰۰۰ رقم می‌آیند برابر است؛ ولی چون{' '}
            <span dir="ltr" className="font-mono text-amber-300">111</span> تمایل دارد خوشه‌ای کنار هم بیفتد، در رشته‌های کمتری ظاهر می‌شود.
          </p>

          <LearnMore title="پشت صحنه ریاضی: چرا فرمول ساده پنجره‌های مستقل اینجا خطا می‌زند؟">
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              اگر فرض کنیم ۹۹۸ پنجره سه‌رقمی از هم مستقل‌اند، فرمول{' '}
              <span dir="ltr" className="font-mono text-sky-300 mx-1">1 - (1 - 1/1000)^998</span> برای هر دو حدود{' '}
              <strong className="text-slate-100">{formatPercentFa(stats.naiveApprox, 2)}</strong> می‌دهد. اما پنجره‌های کنار هم کاملاً مستقل نیستند — وقتی دو رقم آخرِ پنجره قبلی <span dir="ltr" className="font-mono">11</span> باشد، پنجره بعدی کارش از نیمه‌راه آماده است!
            </p>
          </LearnMore>

          {onTryPatternInLab && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTryPatternInLab('123')}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 min-h-[38px]"
              >
                امتحان <span dir="ltr" className="font-mono mx-1">123</span> در آزمایش بالا
              </button>
              <button
                type="button"
                onClick={() => onTryPatternInLab('111')}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 min-h-[38px]"
              >
                امتحان <span dir="ltr" className="font-mono mx-1">111</span> در آزمایش بالا
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
