import React, { useMemo, useState } from 'react';
import { Layers, Sparkles } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { runMultiPatternExperiment, NamedPattern } from '../../lib/patterns';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { LearnMore } from '../LearnMore';

interface Module7PatternVsMeaningProps {
  seed: string;
  onCompleteStep: () => void;
}

export const Module7PatternVsMeaning: React.FC<Module7PatternVsMeaningProps> = ({
  seed,
  onCompleteStep,
}) => {
  const [sequenceLength, setSequenceLength] = useState<number>(600);
  const [enabledIds, setEnabledIds] = useState<string[]>([
    'bday1',
    'bday2',
    'phone',
    'student',
    'fav',
    'anniv',
  ]);
  const [inspectedPatternText, setInspectedPatternText] = useState<string | null>(null);

  const candidatePatterns: NamedPattern[] = useMemo(() => {
    const rng = createPrng(seed, 'module7-candidates');
    return [
      { id: 'bday1', label: 'تاریخ تولد فرضی (نمونه ۳ رقمی)', pattern: rng.nextDigits(3) },
      { id: 'bday2', label: 'تولد فرضی یکی از دوستان', pattern: rng.nextDigits(3) },
      { id: 'phone', label: '۳ رقم پایانی شماره تلفن فرضی', pattern: rng.nextDigits(3) },
      { id: 'student', label: 'کد دانشجویی یا کدملی کوتاه', pattern: rng.nextDigits(3) },
      { id: 'fav', label: 'عدد موردعلاقه', pattern: rng.nextDigits(3) },
      { id: 'anniv', label: 'یک تاریخ خاطره‌انگیز دیگر', pattern: rng.nextDigits(3) },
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
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">بخش ۷ از ۸ · الگو در برابر معنا</div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          اگر چندین عدد آشنا را هم‌زمان جستجو کنیم، شانس پیدا شدن چقدر بالا می‌رود؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          گزینه‌های زیر را کم و زیاد کنید و ببینید جستجوی چند الگو به‌جای یک الگو چه تفاوتی می‌سازد.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Layers className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>جستجوی چند الگوی هم‌زمان</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label htmlFor="m7-seq-len" className="text-slate-200">
                طول متن تصادفی:
              </label>
              <span className="text-sky-300 font-semibold">
                {formatFaNumber(sequenceLength)} رقم
              </span>
            </div>
            <input
              id="m7-seq-len"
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
            <span className="block text-xs text-slate-200">
              الگوهای فرضی انتخاب‌شده:
            </span>
            <div className="space-y-2">
              {candidatePatterns.map((p) => {
                const checked = enabledIds.includes(p.id);
                const hit = experiment.hits.find((h) => h.pattern === p.pattern && h.label === p.label);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors min-h-[42px] ${
                      checked
                        ? 'border-indigo-500/60 bg-indigo-500/15 text-slate-100'
                        : 'border-slate-800 bg-[#0B1120] text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePattern(p.id)}
                        className="h-4 w-4 rounded border-slate-500 accent-indigo-400"
                      />
                      <span>{p.label}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span dir="ltr" className="font-mono text-sky-300 font-semibold">
                        {p.pattern}
                      </span>
                      {checked && hit && (
                        <span
                          className={
                            hit.count > 0 ? 'text-emerald-300 font-medium' : 'text-slate-300'
                          }
                        >
                          ({formatFaNumber(hit.count)} بار)
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Comparison Results */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-slate-200">جستجوی فقط ۱ الگوی مشخص</div>
              <div className="text-2xl font-bold text-slate-50">
                {formatPercentFa(experiment.singlePatternHitRate, 0)}
              </div>
              <p className="text-xs text-slate-300">
                موفقیت در ۱۰۰ شبیه‌سازی با {formatFaNumber(sequenceLength)} رقم
              </p>
            </div>

            <div className="rounded-xl border border-indigo-500/40 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-indigo-300">
                جستجوی هم‌زمان {formatFaNumber(activePatterns.length)} الگو
              </div>
              <div className="text-2xl font-bold text-indigo-300">
                {formatPercentFa(experiment.anyPatternHitRate, 0)}
              </div>
              <p className="text-xs text-slate-300">
                شانس پیدا شدن حداقل یکی از الگوها در همان ۱۰۰ شبیه‌سازی
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-100">
                در همین نمونه {formatFaNumber(sequenceLength)} رقمی،{' '}
                <strong className="text-emerald-300">
                  {formatFaNumber(experiment.matchedPatternCount)} از {formatFaNumber(activePatterns.length)} الگو
                </strong>{' '}
                پیدا شد
              </span>
              {primaryDisplayHit && (
                <span className="text-slate-200">
                  الگوی برجسته:{' '}
                  <span dir="ltr" className="font-mono text-amber-300 font-semibold">
                    {primaryDisplayHit.pattern}
                  </span>
                </span>
              )}
            </div>

            {experiment.hits.some((h) => h.count > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-200">رخدادهای یافت‌شده:</span>
                {experiment.hits
                  .filter((h) => h.count > 0)
                  .map((h) => {
                    const isSelected = primaryDisplayHit?.pattern === h.pattern;
                    return (
                      <button
                        key={`${h.label}-${h.pattern}`}
                        type="button"
                        onClick={() => {
                          setInspectedPatternText(h.pattern);
                          onCompleteStep();
                        }}
                        className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors min-h-[36px] ${
                          isSelected
                            ? 'border-amber-400 bg-amber-400/20 text-amber-100'
                            : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        <span dir="ltr" className="font-mono font-semibold">{h.pattern}</span>{' '}
                        <span>({formatFaNumber(h.count)})</span>
                      </button>
                    );
                  })}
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

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        وقتی در یک متن طولانی به‌دنبال ده‌ها تاریخ و شماره آشنا بگردیم، پیدا شدن یکی از آن‌ها نتیجه طبیعی احتمال است نه نشانه پیام پنهان.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: چهار مفهومی که نباید با هم یکی گرفته شوند">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          <span>مرز دقیق آمار و تفسیر شخصی</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              num: '۱',
              title: 'ظاهر شدن یک الگو',
              body: 'صرفِ دیده شدن یک رشته رقم (مثل تاریخ تولد) در بخشی از ارقام یک عدد.',
            },
            {
              num: '۲',
              title: 'غیرمعمول بودن آماری',
              body: 'آیا رخ دادن این اتفاق با توجه به طول دنباله و تعداد جستجوها واقعاً بعید بوده است؟',
            },
            {
              num: '۳',
              title: 'معنادار بودن برای ما',
              body: 'خاطره‌انگیز بودن یک عدد ویژگی ذهن ماست، نه ویژگی ریاضی آن دنباله.',
            },
            {
              num: '۴',
              title: 'شواهد پیام عمدی',
              body: 'اثبات پیام رمزگذاری‌شده نیازمند شواهد مستقل و بسیار فراتر از تطابق عددی است.',
            },
          ].map((card) => (
            <div
              key={card.num}
              className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 space-y-1.5"
            >
              <div className="text-xs font-bold text-sky-300">{card.num}.</div>
              <h3 className="text-sm font-semibold text-slate-100">{card.title}</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      </LearnMore>
    </div>
  );
};
