import React, { useMemo, useState } from 'react';
import { HelpCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { get111Vs123PuzzleStats } from '../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../lib/persianFormat';
import { LearnMore } from './LearnMore';

interface OverlapPuzzleCardProps {
  onCompleteStep: () => void;
  onTryPatternInLab?: (pattern: string) => void;
}

type PuzzleChoice = '123' | '111' | 'equal';

export const OverlapPuzzleCard: React.FC<OverlapPuzzleCardProps> = ({
  onCompleteStep,
  onTryPatternInLab,
}) => {
  const [choice, setChoice] = useState<PuzzleChoice | null>(null);
  const stats = useMemo(() => get111Vs123PuzzleStats(1000), []);

  const handleGuess = (picked: PuzzleChoice) => {
    setChoice(picked);
    onCompleteStep();
  };

  const isCorrect = choice === '123';

  return (
    <section
      aria-label="معمای ۱۱۱ در برابر ۱۲۳"
      className="rounded-xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <HelpCircle className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            یک معمای غافلگیرکننده: <span dir="ltr" className="font-mono text-sky-300">123</span> یا <span dir="ltr" className="font-mono text-amber-300">111</span>؟
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            تصور کنید یک دنباله با <strong className="text-slate-50">۱٬۰۰۰ رقم تصادفی</strong> تولید می‌کنیم.
            در هر سه رقم تکی که نگاه کنید، شانس آمدن{' '}
            <span dir="ltr" className="font-mono font-semibold text-sky-300">123</span> و{' '}
            <span dir="ltr" className="font-mono font-semibold text-amber-300">111</span> دقیقاً یکسان و برابر{' '}
            <strong className="text-slate-100">۱ در ۱٬۰۰۰</strong> است.
          </p>
          <p className="text-sm text-slate-100 font-medium">
            به نظر شما در کل این ۱٬۰۰۰ رقم، شانس اینکه حداقل یک بار ظاهر شوند برای کدام‌یک بیشتر است؟
          </p>
        </div>
      </div>

      {/* Step 1: Guess */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => handleGuess('123')}
          aria-pressed={choice === '123'}
          className={`rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === '123'
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          الگوی <span dir="ltr" className="font-mono font-bold mx-1">123</span> بیشتر است
        </button>

        <button
          type="button"
          onClick={() => handleGuess('111')}
          aria-pressed={choice === '111'}
          className={`rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === '111'
              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          الگوی <span dir="ltr" className="font-mono font-bold mx-1">111</span> بیشتر است
        </button>

        <button
          type="button"
          onClick={() => handleGuess('equal')}
          aria-pressed={choice === 'equal'}
          className={`rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
            choice === 'equal'
              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
              : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500'
          }`}
        >
          دقیقاً برابرند
        </button>
      </div>

      {choice !== null && (
        <div
          data-testid="overlap-puzzle-reveal"
          className="rounded-xl border border-slate-700/80 bg-[#0B1120] p-4 sm:p-5 space-y-4"
        >
          {/* Step 2 & 3: Equal single-position odds, then self-overlap clustering */}
          <div className="flex items-start gap-2.5">
            {isCorrect ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Sparkles className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-2 text-sm text-slate-200 leading-relaxed">
              <div className={`font-bold ${isCorrect ? 'text-emerald-300' : 'text-sky-300'}`}>
                {isCorrect
                  ? 'درست حدس زدید! الگوی 123 شانس بیشتری دارد.'
                  : 'برخلاف انتظار اولیه، الگوی 123 شانس بیشتری دارد!'}
              </div>
              <p>
                هرچند شانس هر دو در یک پنجره ۳ رقمی یکسان است (۱ در ۱٬۰۰۰) و هر دو به‌طور میانگین حدود یک‌بار در ۱٬۰۰۰ رقم می‌آیند، اما تفاوت در{' '}
                <strong className="text-slate-50">«روی هم افتادن»</strong> است:
              </p>
              <p>
                اگر دنباله به <span dir="ltr" className="font-mono text-amber-300">...1111...</span> برسد، همین ۴ رقم دو تا{' '}
                <span dir="ltr" className="font-mono text-amber-200">111</span> چسبیده به هم می‌سازند. این خوشه‌ای‌شدن باعث می‌شود رخدادهای{' '}
                <span dir="ltr" className="font-mono text-amber-300">111</span> در برخی دنباله‌ها کنار هم جمع شوند و در عوض دنباله‌های بیشتری کلاً بدون{' '}
                <span dir="ltr" className="font-mono text-amber-300">111</span> بمانند! اما{' '}
                <span dir="ltr" className="font-mono text-sky-300">123</span> با <span dir="ltr" className="font-mono">3</span> تمام می‌شود و نمی‌تواند با خودش هم‌پوشانی بسازد.
              </p>
            </div>
          </div>

          {/* Step 4: Exact Markov comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-sky-500/35 bg-[#10182B] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span dir="ltr" className="font-mono font-bold text-sky-300 text-sm">123</span>
                <span>پخش‌تر و بدون هم‌پوشانی</span>
              </div>
              <div className="text-2xl font-bold text-sky-300 tabular-nums">
                {formatPercentFa(stats.prob123, 1)}
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/35 bg-[#10182B] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span dir="ltr" className="font-mono font-bold text-amber-300 text-sm">111</span>
                <span>خوشه‌ای و دارای هم‌پوشانی</span>
              </div>
              <div className="text-2xl font-bold text-amber-300 tabular-nums">
                {formatPercentFa(stats.prob111, 1)}
              </div>
            </div>
          </div>

          {/* Step 5: Why naive independent approximation misleads */}
          <LearnMore title="چرا فرمول ساده‌ی پنجره‌های مستقل اینجا خطا می‌دهد؟">
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              اگر ساده‌انگارانه همه ۹۹۸ جایگاه شروعِ ممکن را کاملاً مستقل فرض کنیم، فرمول{' '}
              <span dir="ltr" className="font-mono text-sky-300 mx-1">1 - (1 - 1/1000)^998</span> برای هر دو الگو عدد یکسان{' '}
              <strong className="text-slate-100">{formatPercentFa(stats.naiveApprox, 2)}</strong> را می‌دهد. این تقریب نمی‌فهمد که وقتی سه رقم با <span dir="ltr" className="font-mono">11</span> تمام می‌شود، پنجره بعدی مستقل نیست و بخشی از الگوی قبلی را به ارث می‌برد.
            </p>
          </LearnMore>

          {onTryPatternInLab && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onTryPatternInLab('123')}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[38px]"
              >
                آزمایش همین بالا با <span dir="ltr" className="font-mono mx-1">123</span>
              </button>
              <button
                type="button"
                onClick={() => onTryPatternInLab('111')}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 transition-colors min-h-[38px]"
              >
                آزمایش همین بالا با <span dir="ltr" className="font-mono mx-1">111</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
