import React, { useMemo, useState } from 'react';
import { Eye, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { PI_DECIMAL_DIGITS } from '../data/piDigits';
import { generatePiOrRandomRounds } from '../lib/piChallenge';
import { formatFaNumber } from '../lib/persianFormat';

interface PiOrRandomGameProps {
  seed: string;
  onCompleteStep: () => void;
}

export const PiOrRandomGame: React.FC<PiOrRandomGameProps> = ({
  seed,
  onCompleteStep,
}) => {
  const rounds = useMemo(
    () => generatePiOrRandomRounds(seed, PI_DECIMAL_DIGITS, 5, 42),
    [seed]
  );

  const [answers, setAnswers] = useState<Record<number, 'A' | 'B'>>({});
  const [activeIdx, setActiveIdx] = useState<number>(0);

  const currentRound = rounds[Math.min(activeIdx, rounds.length - 1)];
  const currentChoice = answers[currentRound.roundIndex];
  const answeredCount = Object.keys(answers).length;
  const score = rounds.filter((r) => answers[r.roundIndex] === r.piOption).length;
  const allPlayed = answeredCount === rounds.length;

  const handlePick = (option: 'A' | 'B') => {
    setAnswers((prev) => ({
      ...prev,
      [currentRound.roundIndex]: option,
    }));
    onCompleteStep();
  };

  const handleReset = () => {
    setAnswers({});
    setActiveIdx(0);
  };

  return (
    <section
      aria-label="بازی تشخیص پی یا تصادفی"
      className="rounded-xl border border-sky-500/35 bg-[#121C33] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-slate-50">
            چالش «پی یا تصادفی؟»
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-200">
            امتیاز: <strong className="text-sky-300">{formatFaNumber(score)}</strong> از{' '}
            {formatFaNumber(rounds.length)}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500 min-h-[34px]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>دوباره</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
        یکی از این دو رشته ۴۲ رقمی، برشی واقعی از ارقام عدد پی است و دیگری یک رشته کاملاً تصادفی است. می‌توانید با چشم تشخیص دهید کدام‌یک واقعی است؟
      </p>

      {/* Round tabs */}
      <div className="flex flex-wrap gap-2">
        {rounds.map((round, idx) => {
          const picked = answers[round.roundIndex];
          const isRight = picked !== undefined && picked === round.piOption;
          const isWrong = picked !== undefined && picked !== round.piOption;
          const active = idx === activeIdx;
          return (
            <button
              key={round.roundIndex}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                active
                  ? 'border-sky-400 bg-sky-500/20 text-slate-50'
                  : isRight
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : isWrong
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
              }`}
            >
              دور {formatFaNumber(round.roundIndex)}
            </button>
          );
        })}
      </div>

      {/* Two digit string choices */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(['A', 'B'] as const).map((opt) => {
          const digits = opt === 'A' ? currentRound.optionA : currentRound.optionB;
          const label = opt === 'A' ? 'رشته الف' : 'رشته ب';
          const isRevealed = currentChoice !== undefined;
          const isPi = currentRound.piOption === opt;
          const isSelected = currentChoice === opt;

          let cardClass =
            'border-slate-700 bg-[#0B1120] hover:border-sky-400/70';
          if (isRevealed) {
            if (isPi) {
              cardClass = 'border-emerald-400 bg-emerald-500/15';
            } else if (isSelected) {
              cardClass = 'border-amber-400 bg-amber-500/15';
            } else {
              cardClass = 'border-slate-800 bg-[#0B1120] opacity-80';
            }
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => handlePick(opt)}
              disabled={isRevealed}
              aria-pressed={isSelected}
              className={`text-right rounded-xl border p-4 space-y-2.5 transition-colors min-h-[96px] ${cardClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-100">{label}</span>
                {isRevealed ? (
                  <span
                    className={`font-semibold ${
                      isPi ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {isPi ? 'برش واقعی عدد پی' : 'دنباله تصادفی'}
                  </span>
                ) : (
                  <span className="text-sky-300">انتخاب به‌عنوان پی</span>
                )}
              </div>
              <div
                dir="ltr"
                className="font-mono text-sm sm:text-base tracking-wider text-sky-200 break-all leading-relaxed"
              >
                {digits}
              </div>
            </button>
          );
        })}
      </div>

      {/* Round feedback */}
      {currentChoice !== undefined && (
        <div
          data-testid="pi-or-random-feedback"
          className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
            currentChoice === currentRound.piOption
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {currentChoice === currentRound.piOption ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <div className="font-semibold">
                {currentChoice === currentRound.piOption ? 'درست بود!' : 'این بار تصادفی بود!'}
              </div>
              <p className="text-slate-200 leading-relaxed">
                {currentRound.piOption === 'A' ? 'رشته الف' : 'رشته ب'} دقیقاً از رقم{' '}
                <strong className="text-sky-300">
                  {formatFaNumber(currentRound.piStartPosition1Based)}
                </strong>{' '}
                عدد پی برداشته شده بود. بدون حفظ کردن ارقام، این دو از نظر آماری هم‌شکل‌اند.
              </p>
            </div>
          </div>

          {activeIdx < rounds.length - 1 && (
            <button
              type="button"
              onClick={() => setActiveIdx((i) => Math.min(rounds.length - 1, i + 1))}
              className="shrink-0 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors min-h-[38px]"
            >
              دور بعدی
            </button>
          )}
        </div>
      )}

      {allPlayed && (
        <div className="rounded-lg border border-indigo-500/35 bg-[#0B1120] p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          نتیجه نهایی شما در این چالش: <strong className="text-sky-300">{formatFaNumber(score)} از {formatFaNumber(rounds.length)}</strong> (حدس کاملاً تصادفی به‌طور میانگین حدود ۲٫۵ از ۵ درست می‌شود). همین شباهت ظاهری نشان می‌دهد ارقام پی هیچ نشانه بصری خاص یا پیام رمزگذاری‌شده‌ای ندارند!
        </div>
      )}
    </section>
  );
};
