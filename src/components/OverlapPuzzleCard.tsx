import React, { useMemo, useState } from 'react';
import { HelpCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { get111Vs123PuzzleStats } from '../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../lib/persianFormat';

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
      aria-label="معمای احتمال ۱۱۱ در برابر ۱۲۳"
      className="rounded-xl border border-indigo-500/35 bg-[#121C33] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-indigo-300 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-slate-50">
            معمای هم‌پوشانی: در ۱٬۰۰۰ رقم تصادفی، کدام الگو شانس بیشتری دارد؟
          </h2>
        </div>
        <span className="text-xs text-indigo-200 font-medium">محاسبه دقیق احتمال</span>
      </div>

      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
        در هر ۳ رقمِ پشت‌سرهم، احتمال آمدن{' '}
        <span dir="ltr" className="font-mono font-bold text-sky-300 mx-1">123</span> و{' '}
        <span dir="ltr" className="font-mono font-bold text-amber-300 mx-1">111</span> دقیقاً برابر و مساوی{' '}
        <strong className="text-slate-100">۱ در ۱٬۰۰۰</strong> است. اما در یک دنباله ۱٬۰۰۰ رقمی، احتمال اینکه حداقل یک بار ظاهر شوند چطور است؟ اول حدس بزنید:
      </p>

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
          الگوی <span dir="ltr" className="font-mono font-bold mx-1">123</span> شانس بیشتری دارد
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
          الگوی <span dir="ltr" className="font-mono font-bold mx-1">111</span> شانس بیشتری دارد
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
          هر دو دقیقاً شانس برابری دارند
        </button>
      </div>

      {choice !== null && (
        <div
          data-testid="overlap-puzzle-reveal"
          className="rounded-xl border border-slate-700/80 bg-[#0B1120] p-4 space-y-4"
        >
          <div className="flex items-start gap-2.5">
            {isCorrect ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Sparkles className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <div className={`text-sm font-bold ${isCorrect ? 'text-emerald-300' : 'text-sky-300'}`}>
                {isCorrect
                  ? 'دقیقاً درست حدس زدید! الگوی 123 شانس بیشتری دارد.'
                  : 'غافلگیرکننده است! با وجود برابری شانس تکی، الگوی 123 شانس بیشتری دارد.'}
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                در ۱٬۰۰۰ رقم تصادفی، محاسبه دقیق ریاضی نشان می‌دهد{' '}
                <span dir="ltr" className="font-mono font-bold text-sky-300">123</span> با احتمال حدود{' '}
                <strong className="text-sky-300">{formatPercentFa(stats.prob123, 1)}</strong> و{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-300">111</span> با احتمال حدود{' '}
                <strong className="text-amber-300">{formatPercentFa(stats.prob111, 1)}</strong> ظاهر می‌شود.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-sky-500/35 bg-[#111A2E] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span dir="ltr" className="font-mono font-bold text-sky-300 text-sm">123</span>
                <span className="text-slate-300">بدون هم‌پوشانی با خودش</span>
              </div>
              <div className="text-xl font-bold text-sky-300">
                {formatPercentFa(stats.prob123, 2)}
              </div>
              <p className="text-xs text-slate-300">
                رقم پایانی <span dir="ltr" className="font-mono text-slate-200">3</span> نمی‌تواند آغازِ یک{' '}
                <span dir="ltr" className="font-mono text-slate-200">123</span> جدید باشد؛ پس رخدادها پخش‌تر می‌افتند.
              </p>
            </div>

            <div className="rounded-lg border border-amber-500/35 bg-[#111A2E] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span dir="ltr" className="font-mono font-bold text-amber-300 text-sm">111</span>
                <span className="text-slate-300">دارای خودهم‌پوشانی</span>
              </div>
              <div className="text-xl font-bold text-amber-300">
                {formatPercentFa(stats.prob111, 2)}
              </div>
              <p className="text-xs text-slate-300">
                در رشته <span dir="ltr" className="font-mono text-amber-200">...1111...</span> دو بار{' '}
                <span dir="ltr" className="font-mono text-slate-200">111</span> چسبیده به هم رخ می‌دهد!
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            <strong className="text-slate-50">چرا؟ </strong>
            میانگین تعداد رخداد در {formatFaNumber(stats.sequenceLength)} رقم برای هر دو دقیقاً یکسان است (حدود ۰٫۹۹۸ بار)؛ اما چون{' '}
            <span dir="ltr" className="font-mono text-amber-300">111</span> تمایل دارد خوشه‌ای و چسبیده به خودش بیاید (مثل{' '}
            <span dir="ltr" className="font-mono text-amber-200">1111</span>)، رخدادهایش در تعداد کمتری از دنباله‌ها جمع می‌شوند و در عوض دنباله‌های بدون هیچ رخدادی بیشتر می‌شوند.
          </p>

          {onTryPatternInLab && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onTryPatternInLab('123')}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 transition-colors min-h-[38px]"
              >
                تنظیم آزمایشگاه بالا روی <span dir="ltr" className="font-mono mx-1">123</span>
              </button>
              <button
                type="button"
                onClick={() => onTryPatternInLab('111')}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 transition-colors min-h-[38px]"
              >
                تنظیم آزمایشگاه بالا روی <span dir="ltr" className="font-mono mx-1">111</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
