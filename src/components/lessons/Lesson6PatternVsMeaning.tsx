import React, { useMemo, useState, useEffect } from 'react';
import { CheckCircle2, XCircle, HelpCircle, RotateCcw, Award } from 'lucide-react';
import { createPrng, shuffleDeterministic } from '../../lib/prng';
import { runMultiPatternExperiment, NamedPattern } from '../../lib/patterns';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { LearnMore } from '../LearnMore';

interface Lesson6PatternVsMeaningProps {
  seed: string;
  onCompleteStep: () => void;
}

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
    text: 'عدد پی بی‌نهایت رقم اعشار دارد که هرگز وارد یک چرخه تکراری ثابت نمی‌شوند.',
    answer: 'correct',
    explanation:
      'درست است. گنگ بودن عدد پی در ریاضیات اثبات شده؛ پس ارقام اعشاری آن نه پایان می‌یابند و نه دوره‌ای می‌شوند.',
    conceptTag: 'گنگ بودن پی',
  },
  {
    id: 'every-6-digit-guaranteed',
    text: 'قطعاً هر دنباله شش‌رقمی دلخواه در ارقام عدد پی ظاهر می‌شود.',
    answer: 'unproven',
    explanation:
      'هنوز اثبات نشده است. هرچند الگوهای فراوانی در ارقام محاسبه‌شده دیده می‌شوند، هنوز اثبات نشده که عدد پی نرمال است و شامل همه دنباله‌های متناهی می‌شود.',
    conceptTag: 'نرمال بودن اثبات‌نشده پی',
  },
  {
    id: 'birthday-can-appear',
    text: 'تاریخ تولد یک فرد ممکن است در بخش‌هایی از ارقام عدد پی دیده شود.',
    answer: 'correct',
    explanation:
      'درست است. برای نمونه الگوی ۶ رقمی 800102 در بخش پیش دقیقاً در جایگاه ۲۸٬۱۸۰ پیدا شد، در حالی که الگوهای طولانی‌تر مثل 20001231 در ۱۰۰٬۰۰۰ رقم اول دیده نشدند.',
    conceptTag: 'مشاهده تجربی',
  },
  {
    id: 'birthday-proves-message',
    text: 'پیدا شدن تاریخ تولد در پی ثابت می‌کند که پی حاوی یک پیام پنهان برای ماست.',
    answer: 'incorrect',
    explanation:
      'نادرست است. در رشته‌های طولانی یا هنگام جستجوی هم‌زمان چند قالب تاریخ و شماره، دیدن تطابق نتیجه طبیعی احتمال است نه رمزگذاری عمدی.',
    conceptTag: 'الگو در برابر معنا',
  },
  {
    id: 'infinite-random-almost-surely',
    text: 'در یک دنباله نامتناهی از ارقام تصادفی مستقل و یکنواخت، هر الگوی متناهی تقریباً به‌طور قطع ظاهر می‌شود.',
    answer: 'correct',
    explanation:
      'درست است. در مدل تصادفیِ بی‌نهایتِ مستقل، احتمال پدیدار شدن هر الگوی متناهی برابر ۱ («تقریباً به‌طور قطع») است.',
    conceptTag: 'مدل دنباله بی‌نهایت',
  },
  {
    id: 'irrational-proves-all',
    text: 'گنگ بودن یک عدد ثابت می‌کند که همه دنباله‌های عددی ممکن در آن رخ می‌دهند.',
    answer: 'incorrect',
    explanation:
      'نادرست است. عدد 0.1010010001... گنگ و بی‌نهایت است، اما هرگز رقم ۲ در آن دیده نمی‌شود.',
    conceptTag: 'گنگ بودن ≠ نرمال بودن',
  },
];

const ANSWER_LABELS: Record<StatementAnswer, string> = {
  correct: 'درست',
  incorrect: 'نادرست',
  unproven: 'هنوز اثبات نشده',
};

export const Lesson6PatternVsMeaning: React.FC<Lesson6PatternVsMeaningProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [sequenceLength, setSequenceLength] = useState<number>(600);
  const [enabledIds, setEnabledIds] = useState<string[]>([
    'bday1',
    'anniv',
    'fav',
    'phone',
    'bday2',
  ]);
  const [inspectedPatternText, setInspectedPatternText] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, StatementAnswer>>({});

  const candidatePatterns: NamedPattern[] = useMemo(() => {
    const rng = createPrng(seed, 'lesson6-familiar-examples');
    return [
      { id: 'bday1', label: 'تاریخ تولد خودتان (کوتاه ۳ رقمی)', pattern: rng.nextDigits(3) },
      { id: 'anniv', label: 'سالگرد یا روز مهم', pattern: rng.nextDigits(3) },
      { id: 'fav', label: 'عدد موردعلاقه', pattern: rng.nextDigits(3) },
      { id: 'phone', label: '۳ رقم آخر شماره آشنا', pattern: rng.nextDigits(3) },
      { id: 'bday2', label: 'تولد یکی از نزدیکان', pattern: rng.nextDigits(3) },
    ];
  }, [seed]);

  const activePatterns = useMemo(
    () => candidatePatterns.filter((p) => enabledIds.includes(p.id)),
    [candidatePatterns, enabledIds]
  );

  const experiment = useMemo(
    () =>
      runMultiPatternExperiment({
        seed,
        patterns: activePatterns.length > 0 ? activePatterns : [candidatePatterns[0]],
        sequenceLength,
        simulationTrials: 100,
      }),
    [seed, activePatterns, candidatePatterns, sequenceLength]
  );

  const orderedStatements = useMemo(() => {
    const rng = createPrng(seed, 'lesson6-quiz-order');
    return shuffleDeterministic(STATEMENTS, rng);
  }, [seed]);

  const answeredCount = Object.keys(responses).length;
  const correctCount = orderedStatements.filter((s) => responses[s.id] === s.answer).length;
  const allAnswered = answeredCount === orderedStatements.length;

  useEffect(() => {
    if (allAnswered) onCompleteStep();
  }, [allAnswered, onCompleteStep]);

  const togglePattern = (id: string) => {
    onCompleteStep();
    setEnabledIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const primaryDisplayHit =
    experiment.hits.find((h) => h.pattern === inspectedPatternText && h.count > 0) ??
    experiment.hits.find((h) => h.count > 0) ??
    experiment.hits[0];

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          چرا پیدا شدن یک الگو، نشانه پیام پنهان نیست؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          وقتی دنبال یک عدد خاص می‌گردیم با وقتی که هر عدد آشنایی برای ما جالب به نظر می‌رسد زمین تا آسمان فرق دارد. ببین با باز کردنِ تورِ جستجو چه اتفاقی می‌افتد.
        </p>
      </header>

      {/* Beat 1: Widening the Target Visual Comparison */}
      <section className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label htmlFor="l6-seq-len" className="text-slate-100 font-medium">
                  طول دنباله تصادفی:
                </label>
                <span className="text-sky-300 font-bold tabular-nums">
                  {formatFaNumber(sequenceLength)} رقم
                </span>
              </div>
              <input
                id="l6-seq-len"
                type="range"
                dir="ltr"
                min={100}
                max={2000}
                step={100}
                value={sequenceLength}
                onChange={(e) => {
                  setSequenceLength(Number(e.target.value));
                  onCompleteStep();
                }}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs text-slate-300">
                چند عدد آشنا را هم‌زمان دنبالش بگردیم؟
              </span>
              <div className="space-y-1.5">
                {candidatePatterns.map((p) => {
                  const checked = enabledIds.includes(p.id);
                  const hit = experiment.hits.find((h) => h.pattern === p.pattern && h.label === p.label);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors min-h-[42px] ${
                        checked
                          ? 'border-sky-500/50 bg-sky-500/10 text-slate-100'
                          : 'border-slate-800 bg-[#0B1120] text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePattern(p.id)}
                          className="h-4 w-4 rounded border-slate-500 bg-[#0B1120] accent-sky-400"
                        />
                        <span>{p.label}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span dir="ltr" className="font-mono text-sky-300 font-semibold">{p.pattern}</span>
                        {checked && hit && (
                          <span className={hit.count > 0 ? 'text-emerald-300 font-medium' : 'text-slate-400'}>
                            ({formatFaNumber(hit.count)})
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* Visual Comparison Gauge */}
            <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">اگر فقط ۱ هدف ثابت را می‌جستیم</span>
                  <strong className="text-slate-100 tabular-nums">{formatPercentFa(experiment.singlePatternHitRate, 0)}</strong>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-slate-400 rounded-full transition-all"
                    style={{ width: `${Math.round(experiment.singlePatternHitRate * 100)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-sky-300 font-medium">
                    وقتی هم‌زمان {formatFaNumber(activePatterns.length)} عدد آشنا برایمان جالب است
                  </span>
                  <strong className="text-emerald-300 text-sm tabular-nums">
                    {formatPercentFa(experiment.anyPatternHitRate, 0)}
                  </strong>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full transition-all"
                    style={{ width: `${Math.round(experiment.anyPatternHitRate * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-3">
              <div className="text-xs text-slate-200">
                در همین یک نمونه، <strong className="text-emerald-300">{formatFaNumber(experiment.matchedPatternCount)} از {formatFaNumber(activePatterns.length)}</strong> مورد دیده شد:
              </div>

              {experiment.hits.some((h) => h.count > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {experiment.hits
                    .filter((h) => h.count > 0)
                    .map((h) => (
                      <button
                        key={`${h.label}-${h.pattern}`}
                        type="button"
                        onClick={() => {
                          setInspectedPatternText(h.pattern);
                          onCompleteStep();
                        }}
                        className={`rounded-md border px-2.5 py-1 text-xs min-h-[34px] ${
                          primaryDisplayHit?.pattern === h.pattern
                            ? 'border-amber-400 bg-amber-400/20 text-amber-100'
                            : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        <span dir="ltr" className="font-mono font-semibold">{h.pattern}</span>{' '}
                        ({formatFaNumber(h.count)})
                      </button>
                    ))}
                </div>
              )}

              {primaryDisplayHit && (
                <DigitHighlighter
                  digits={experiment.sequence}
                  pattern={primaryDisplayHit.pattern}
                  matchIndices={primaryDisplayHit.matchIndices}
                  maxDisplayChars={540}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Beat 2: Four Clear Distinctions */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-slate-100">
          چهار چیزی که نباید با هم یکی گرفته شوند
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              num: '۱',
              title: 'در داده وجود دارد',
              body: 'فقط یعنی این چند رقم کنار هم در رشته دیده شده‌اند؛ یک حقیقت عددی ساده و قابل بررسی.',
            },
            {
              num: '۲',
              title: 'از نظر آماری عجیب است',
              body: 'باید بپرسیم با این طول رشته و این همه عددِ مورد علاقه، چقدر انتظار رخ دادنش را داشتیم؟',
            },
            {
              num: '۳',
              title: 'برای ما معنادار است',
              body: 'اینکه یک تاریخ برایمان عزیز و خاطره‌انگیز است طبیعی و محترم است؛ اما این معنا را ذهن ما می‌سازد.',
            },
            {
              num: '۴',
              title: 'نشانه پیام عمدی است',
              body: 'ثابت کردن اینکه کسی پیامی را پنهان کرده، مدرک مستقل می‌خواهد؛ تطابق عددی به‌تنهایی نشانه قصد نیست.',
            },
          ].map((card) => (
            <div key={card.num} className="rounded-xl border border-slate-800 bg-[#10182B] p-4 space-y-1.5">
              <div className="text-xs font-bold text-sky-300">{card.num}.</div>
              <h3 className="text-sm font-semibold text-slate-100">{card.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Beat 3: Final Reflection Cards */}
      <section className="space-y-4 pt-2 border-t border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-50">مرور پایانی: کدام جمله دقیق است؟</h2>
            <p className="text-xs sm:text-sm text-slate-300">
              خودتان را با ۶ جمله کوتاه محک بزنید ({formatFaNumber(answeredCount)} از {formatFaNumber(orderedStatements.length)} بررسی‌شده).
            </p>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setResponses({})}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#10182B] px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500 min-h-[38px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>شروع دوباره</span>
            </button>
          )}
        </div>

        <div className="space-y-3.5">
          {orderedStatements.map((stmt, idx) => {
            const userChoice = responses[stmt.id];
            const isAnswered = userChoice !== undefined;
            const isCorrect = userChoice === stmt.answer;
            return (
              <div key={stmt.id} className="rounded-xl border border-slate-800 bg-[#10182B] p-4 sm:p-5 space-y-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    جمله {formatFaNumber(idx + 1)} · {stmt.conceptTag}
                  </div>
                  <h3 className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed">
                    {stmt.text}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(['correct', 'incorrect', 'unproven'] as StatementAnswer[]).map((opt) => {
                    const selected = userChoice === opt;
                    let cls = 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500';
                    if (selected) {
                      cls =
                        opt === stmt.answer
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                          : 'border-amber-400 bg-amber-500/20 text-amber-100';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setResponses((prev) => ({ ...prev, [stmt.id]: opt }));
                          onCompleteStep();
                        }}
                        aria-pressed={selected}
                        className={`rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${cls}`}
                      >
                        {ANSWER_LABELS[opt]}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`animate-soft-reveal rounded-lg border p-3.5 flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed ${
                      isCorrect
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : stmt.answer === 'unproven' || userChoice === 'unproven' ? (
                      <HelpCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {isCorrect
                          ? `دقیق بود («${ANSWER_LABELS[stmt.answer]}»)`
                          : `پاسخ دقیق: «${ANSWER_LABELS[stmt.answer]}»`}
                      </div>
                      <p className="text-slate-200">{stmt.explanation}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {allAnswered && (
          <div className="animate-soft-reveal rounded-xl border border-sky-500/35 bg-[#10182B] p-5 flex items-start gap-3">
            <Award className="h-6 w-6 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-base font-bold text-slate-50">
                نتیجه مرور: {formatFaNumber(correctCount)} از {formatFaNumber(orderedStatements.length)} دقیق
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                این آزمایش نشان داد چطور تکرار و بی‌نهایت چیزهای نادر را در دنباله تصادفی عادی می‌کنند، چرا وضعیت پی هنوز اثبات‌نشده باقی مانده، و چرا الگو داشتنِ عدد به معنای پیام پنهان نیست.
              </p>
            </div>
          </div>
        )}
      </section>

      <LearnMore title="جمع‌بندی یک‌خطی کل این ۷ بخش">
        <p>
          در دنباله‌های تصادفیِ بی‌نهایت، پدیدار شدن هر الگوی محدود تقریباً قطعی است؛ درباره عدد پی هنوز این موضوع اثبات نشده، و حتی وقتی تاریخ آشنایی در ارقام آن دیده می‌شود، محصول احتمال است نه نشانه پیام پنهان.
        </p>
      </LearnMore>
    </article>
  );
};
