import React, { useMemo, useState, useEffect } from 'react';
import { CheckCircle2, XCircle, HelpCircle, RotateCcw, Award } from 'lucide-react';
import { createPrng, shuffleDeterministic } from '../../lib/prng';
import { formatFaNumber } from '../../lib/persianFormat';
import { PiOrRandomGame } from '../PiOrRandomGame';
import { LearnMore } from '../LearnMore';

type StatementAnswer = 'correct' | 'incorrect' | 'unproven';

interface ChallengeStatement {
  id: string;
  text: string;
  answer: StatementAnswer;
  explanation: string;
  conceptTag: string;
}

const STATEMENTS: ChallengeStatement[] = [
  {
    id: 'pi-infinite',
    text: 'عدد پی بی‌نهایت رقم اعشار دارد که هرگز در یک چرخه تکراری ثابت قرار نمی‌گیرند.',
    answer: 'correct',
    explanation:
      'درست است. عدد پی یک عدد گنگ است و این موضوع به‌طور قطعی در ریاضیات اثبات شده است؛ پس بسط اعشاری آن نه پایان می‌یابد و نه دوره‌ای می‌شود.',
    conceptTag: 'گنگ بودن پی',
  },
  {
    id: 'every-6-digit-guaranteed',
    text: 'قطعاً هر دنباله شش‌رقمی دلخواه در ارقام عدد پی ظاهر می‌شود.',
    answer: 'unproven',
    explanation:
      'هنوز اثبات نشده است. هرچند در رقم‌های بررسی‌شده تا امروز چنین الگوهایی فراوان دیده شده‌اند، هنوز اثبات نشده که عدد پی «نرمال» است و شامل همه دنباله‌های متناهی می‌شود.',
    conceptTag: 'نرمال بودن اثبات‌نشده پی',
  },
  {
    id: 'birthday-can-appear',
    text: 'تاریخ تولد یک فرد ممکن است در بخش‌هایی از ارقام عدد پی دیده شود.',
    answer: 'correct',
    explanation:
      'درست است. برای نمونه، الگوی تاریخ ۶ رقمی 800102 (۲ فروردین ۱۳۸۰) در بخش ۲، دقیقاً در جایگاه اعشاری ۲۸٬۱۸۰ از ۱۰۰٬۰۰۰ رقم نخست پی دیده می‌شود (در حالی که بسیاری از الگوهای طولانی‌تر مثل 20001231 در این ۱۰۰٬۰۰۰ رقم نخست ظاهر نشده‌اند).',
    conceptTag: 'مشاهده تجربی الگوها',
  },
  {
    id: 'birthday-proves-message',
    text: 'پیدا شدن تاریخ تولد در پی ثابت می‌کند که پی حاوی یک پیام پنهان برای ماست.',
    answer: 'incorrect',
    explanation:
      'نادرست است. در دنباله‌های بسیار طولانی، ظاهر شدن الگوهای کوتاه یا جستجوی هم‌زمان چندین قالب تاریخ و شماره از نظر آماری کاملاً طبیعی است و به معنای رمزگذاری عمدی نیست.',
    conceptTag: 'تفاوت الگو و معنا',
  },
  {
    id: 'infinite-random-almost-surely',
    text: 'در یک دنباله نامتناهی از ارقام تصادفی مستقل و یکنواخت، هر الگوی متناهی تقریباً به‌طور قطع ظاهر می‌شود.',
    answer: 'correct',
    explanation:
      'درست است. در نظریه احتمال، برای یک دنباله بی‌نهایت مستقل و یکنواخت، احتمال پدیدار شدن هر الگوی متناهی برابر ۱ (تقریباً به‌طور قطع) است — اما این موضوع درباره دنباله‌های تصادفی نامتناهی است، نه برش‌های متناهی و نه الزاماً پی.',
    conceptTag: 'مفهوم بی‌نهایت در احتمال',
  },
  {
    id: 'irrational-proves-all',
    text: 'گنگ بودن یک عدد ثابت می‌کند که همه دنباله‌های عددی ممکن در آن رخ می‌دهند.',
    answer: 'incorrect',
    explanation:
      'نادرست است. مثال نقض ساده: عددی مثل 0.101001000100001... گنگ است (تکرار دوره‌ای ندارد)، اما هرگز رقم ۲ در آن دیده نمی‌شود!',
    conceptTag: 'گنگ بودن ≠ شامل همه الگوها بودن',
  },
];

const ANSWER_LABELS: Record<StatementAnswer, string> = {
  correct: 'درست',
  incorrect: 'نادرست',
  unproven: 'هنوز اثبات نشده',
};

interface Module8FinalChallengeProps {
  seed: string;
  onCompleteStep: () => void;
}

export const Module8FinalChallenge: React.FC<Module8FinalChallengeProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [responses, setResponses] = useState<Record<string, StatementAnswer>>({});

  const orderedStatements = useMemo(() => {
    const rng = createPrng(seed, 'module8-challenge-order');
    return shuffleDeterministic(STATEMENTS, rng);
  }, [seed]);

  const answeredCount = Object.keys(responses).length;
  const allAnswered = answeredCount === orderedStatements.length;
  const correctCount = orderedStatements.filter(
    (s) => responses[s.id] === s.answer
  ).length;

  useEffect(() => {
    if (allAnswered) {
      onCompleteStep();
    }
  }, [allAnswered, onCompleteStep]);

  const handleAnswer = (statementId: string, choice: StatementAnswer) => {
    setResponses((prev) => ({
      ...prev,
      [statementId]: choice,
    }));
  };

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">
          بخش ۸ از ۸ · آزمون جمع‌بندی · کد آزمایش: <span dir="ltr" className="font-mono">{seed}</span>
        </div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          کدام ادعا درباره عدد پی درست، نادرست یا هنوز اثبات‌نشده است؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          برای هر جمله یکی از سه گزینه را انتخاب کنید تا جمع‌بندی آزمایشگاه تکمیل شود.
        </p>
      </div>

      {/* "Pi or Random?" Interactive Game */}
      <PiOrRandomGame seed={seed} onCompleteStep={onCompleteStep} />

      {/* Progress summary bar */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <span className="text-slate-200">
          پاسخ داده‌شده: <strong className="text-sky-300">{formatFaNumber(answeredCount)}</strong> از{' '}
          {formatFaNumber(orderedStatements.length)} جمله
        </span>
        <div className="flex items-center gap-4">
          <span className="text-emerald-300 font-medium">
            پاسخ درست: {formatFaNumber(correctCount)}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setResponses({})}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-100 hover:bg-slate-700 transition-colors min-h-[38px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تکرار آزمون</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Main interaction: Quiz cards */}
      <div className="space-y-4">
        {orderedStatements.map((stmt, idx) => {
          const userChoice = responses[stmt.id];
          const isAnswered = userChoice !== undefined;
          const isCorrect = userChoice === stmt.answer;

          return (
            <div
              key={stmt.id}
              className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4"
            >
              <div className="space-y-1">
                <div className="text-xs text-slate-300">
                  جمله {formatFaNumber(idx + 1)} · {stmt.conceptTag}
                </div>
                <h2 className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed">
                  {stmt.text}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {(['correct', 'incorrect', 'unproven'] as StatementAnswer[]).map((opt) => {
                  const selected = userChoice === opt;
                  let btnStyle =
                    'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-slate-500';
                  if (selected) {
                    btnStyle =
                      opt === stmt.answer
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : 'border-amber-400 bg-amber-500/20 text-amber-100';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswer(stmt.id, opt)}
                      aria-pressed={selected}
                      className={`rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[42px] ${btnStyle}`}
                    >
                      {ANSWER_LABELS[opt]}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`rounded-lg border p-3.5 flex items-start gap-3 text-sm leading-relaxed ${
                    isCorrect
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : userChoice === 'unproven' || stmt.answer === 'unproven' ? (
                    <HelpCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1">
                    <div className="text-xs font-semibold">
                      {isCorrect
                        ? `آفرین! پاسخ «${ANSWER_LABELS[stmt.answer]}» دقیق بود.`
                        : `پاسخ دقیق: «${ANSWER_LABELS[stmt.answer]}»`}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-100">{stmt.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Personalized Summary when complete */}
      {allAnswered && (
        <section
          aria-label="خلاصه و جمع‌بندی نهایی"
          className="rounded-xl border border-indigo-500/40 bg-[#131E36] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Award className="h-6 w-6 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-50">
                جمع‌بندی شما: {formatFaNumber(correctCount)} از {formatFaNumber(orderedStatements.length)} پاسخ دقیق
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                {correctCount >= 5
                  ? 'درک بسیار دقیقی از مرز بین احتمال، بی‌نهایت و ادعاهای اثبات‌شده درباره عدد پی به دست آورده‌اید.'
                  : 'توضیحات هر پرسش را مرور کردید؛ اکنون مهم‌ترین تمایزهای علمی این آزمایشگاه در دسترس شماست.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        عدد پی گنگ و بی‌پایان است و دیدن الگوهای آشنا در بخش‌هایی از آن طبیعی است، اما وجود قطعی هر الگوی دلخواه هنوز اثبات نشده است.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: جمع‌بندی علمی کل آزمایشگاه">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <div className="font-semibold text-sky-300">آنچه با تجربه آزمایشگاه دیدیم:</div>
            <p>
              در دنباله‌های کوتاه، یافتن یک الگوی چندرقمی نادر است؛ اما هرچه طول دنباله بیشتر شود یا الگوهای بیشتری را هم‌زمان جستجو کنیم، احتمال دیدن تطابق به‌سرعت بالا می‌رود.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1.5">
            <div className="font-semibold text-indigo-300">مرز علم ریاضی و پی:</div>
            <p>
              عدد پی گنگ و بی‌نهایت است، ولی چون «نرمال بودن» آن هنوز اثبات نشده، وجود قطعی هر الگوی دلخواه در آن یک فرضیه باقی مانده و هیچ تطابقی نشان‌دهنده پیام پنهان نیست.
            </p>
          </div>
        </div>
      </LearnMore>
    </div>
  );
};
