import React, { useMemo, useState, useEffect } from 'react';
import { Layers, Sparkles } from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { runMultiPatternExperiment, NamedPattern } from '../../lib/patterns';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';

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

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  const candidatePatterns: NamedPattern[] = useMemo(() => {
    const rng = createPrng(seed, 'module7-candidates');
    return [
      { id: 'bday1', label: 'تاریخ تولد خودتان (نمونه ۳ رقمی)', pattern: rng.nextDigits(3) },
      { id: 'bday2', label: 'تولد یکی از دوستان', pattern: rng.nextDigits(3) },
      { id: 'phone', label: '۳ رقم پایانی شماره تلفن', pattern: rng.nextDigits(3) },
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
    setEnabledIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // keep at least 1
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  // Highlight first matched pattern in the preview, or first candidate
  const primaryDisplayHit =
    experiment.hits.find((h) => h.count > 0) ?? experiment.hits[0];

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش هفتم</span>
          <span aria-hidden="true">·</span>
          <span>مقایسه‌های متعدد و تفسیر انسانی</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          تفاوت بزرگ: ظاهر شدن یک الگو به معنای «پیام پنهان» نیست
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          پیدا کردن عددهای آشنا در پی یا در دنباله‌های بزرگ طبیعی است که هیجان‌انگیز باشد. اما علم آمار توضیح ساده‌ای دارد: «اگر در جاهای به اندازه کافی زیاد به‌دنبال الگوهای به اندازه کافی زیاد بگردید، برخوردهای تصادفی دیگر شگفت‌انگیز نیستند.»
        </p>
      </div>

      {/* Interactive Multiple-Comparisons Experiment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Layers className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>آزمایش جستجوی چند الگوی هم‌زمان</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="m7-seq-len" className="text-slate-300">
                طول متن تصادفی برای جستجو:
              </label>
              <span className="text-sky-300 tabular-nums">
                <span className="ltr-inline font-mono">{sequenceLength}</span> رقم
              </span>
            </div>
            <input
              id="m7-seq-len"
              type="range"
              min={100}
              max={2000}
              step={100}
              value={sequenceLength}
              onChange={(e) => setSequenceLength(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-slate-400">
              الگوهای آشنای انتخاب‌شده (نمونه بذرمحور ۳ رقمی):
            </span>
            <div className="space-y-2">
              {candidatePatterns.map((p) => {
                const checked = enabledIds.includes(p.id);
                const hit = experiment.hits.find((h) => h.pattern === p.pattern && h.label === p.label);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-indigo-500/50 bg-indigo-500/10 text-slate-100'
                        : 'border-slate-800 bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePattern(p.id)}
                        className="h-4 w-4 rounded border-slate-600 accent-indigo-400"
                      />
                      <span>{p.label}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span dir="ltr" className="font-mono text-sky-300">
                        {p.pattern}
                      </span>
                      {checked && hit && (
                        <span
                          className={
                            hit.count > 0 ? 'text-emerald-400 font-medium' : 'text-slate-500'
                          }
                        >
                          ({hit.count} بار)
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
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-slate-400">جستجوی فقط ۱ الگوی مشخص</div>
              <div dir="ltr" className="text-2xl font-mono font-bold text-slate-200 tabular-nums">
                {formatPercentFa(experiment.singlePatternHitRate, 0)}
              </div>
              <p className="text-xs text-slate-400">
                درصد موفقیت در ۱۰۰ شبیه‌سازی با طول {formatFaNumber(sequenceLength)} رقم
              </p>
            </div>

            <div className="rounded-xl border border-indigo-500/40 bg-[#111A2E] p-4 space-y-1.5">
              <div className="text-xs text-indigo-300">
                جستجوی هم‌زمان {formatFaNumber(activePatterns.length)} الگو
              </div>
              <div dir="ltr" className="text-2xl font-mono font-bold text-indigo-300 tabular-nums">
                {formatPercentFa(experiment.anyPatternHitRate, 0)}
              </div>
              <p className="text-xs text-slate-400">
                شانس پیدا شدن حداقل یکی از الگوها در همان ۱۰۰ شبیه‌سازی
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200">
                در همین یک نمونه {formatFaNumber(sequenceLength)} رقمی،{' '}
                <strong className="text-emerald-300">
                  {formatFaNumber(experiment.matchedPatternCount)} الگو از {formatFaNumber(activePatterns.length)} الگو
                </strong>{' '}
                پیدا شد
              </span>
              {primaryDisplayHit && (
                <span className="text-slate-400">
                  برجسته‌سازی الگوی <span dir="ltr" className="font-mono text-amber-300">{primaryDisplayHit.pattern}</span>
                </span>
              )}
            </div>

            {primaryDisplayHit && (
              <DigitHighlighter
                digits={experiment.sequence}
                pattern={primaryDisplayHit.pattern}
                matchIndices={primaryDisplayHit.matchIndices}
                maxDisplayChars={550}
              />
            )}
          </div>
        </div>
      </div>

      {/* Four crucial distinctions */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          <span>چهار مفهوم که نباید با هم یکی گرفته شوند:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              body: 'اینکه یک عدد برای زندگی شخصی ما خاطره‌انگیز باشد، ویژگی ذهن ماست، نه ویژگی ریاضی آن دنباله.',
            },
            {
              num: '۴',
              title: 'شواهد پیام عمدی',
              body: 'اثبات اینکه کسی عمداً پیامی رمزگذاری کرده نیازمند شواهد مستقل و بسیار فراتر از یک تطابق عددی است.',
            },
          ].map((card) => (
            <div
              key={card.num}
              className="rounded-xl border border-slate-800/90 bg-[#111A2E] p-4 space-y-2"
            >
              <div className="text-xs font-mono text-sky-400">{card.num}.</div>
              <h3 className="text-sm font-semibold text-slate-100">{card.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
