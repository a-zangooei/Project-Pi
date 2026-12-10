import React, { useEffect, useMemo, useState } from 'react';
import { Search, CheckCircle2, AlertCircle, Info, HelpCircle, Sparkles } from 'lucide-react';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT, PI_DATASET_SOURCE } from '../../data/piDigits';
import { findAllMatchIndices, searchPiDigits } from '../../lib/piSearch';
import { getBirthdayOddsSummary } from '../../lib/piChallenge';
import { formatFaNumber, formatPercentFa } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { PiDigitMapCanvas } from '../PiDigitMapCanvas';
import { LearnMore } from '../LearnMore';

interface Module2PiSearchProps {
  query: string;
  resetNonce?: number;
  onChangeQuery: (newQuery: string) => void;
  onGoToPatternBuilder: () => void;
  onCompleteStep: () => void;
}

type BirthdayGuess = 'yes' | 'no' | 'skipped';

const PRESET_PATTERNS = [
  { label: '1379', hint: 'سال شمسی' },
  { label: '800102', hint: '۲ فروردین ۱۳۸۰' },
  { label: '120519', hint: 'تاریخ ۶ رقمی' },
  { label: '20001231', hint: 'تاریخ ۸ رقمی' },
  { label: '987654', hint: 'دنباله نزولی' },
  { label: '999999', hint: 'نقطه فاینمن' },
];

export const Module2PiSearch: React.FC<Module2PiSearchProps> = ({
  query,
  resetNonce = 0,
  onChangeQuery,
  onGoToPatternBuilder,
  onCompleteStep,
}) => {
  const [guess, setGuess] = useState<BirthdayGuess | null>(null);
  const [inspectedPosition, setInspectedPosition] = useState<number | null>(null);

  useEffect(() => {
    if (resetNonce > 0) {
      setGuess(null);
      setInspectedPosition(null);
    }
  }, [resetNonce]);

  const result = useMemo(() => searchPiDigits(PI_DECIMAL_DIGITS, query, 22), [query]);
  const allMatchIndices = useMemo(
    () => (result.isValid && result.query ? findAllMatchIndices(PI_DECIMAL_DIGITS, result.query) : []),
    [result.isValid, result.query]
  );
  const birthdayOdds = useMemo(() => getBirthdayOddsSummary(PI_DIGITS_COUNT), []);

  const handleQueryUpdate = (next: string) => {
    setInspectedPosition(null);
    onChangeQuery(next);
    onCompleteStep();
  };

  const handleGuess = (picked: BirthdayGuess) => {
    setGuess(picked);
    onCompleteStep();
  };

  const isRevealed = guess !== null;

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">
          بخش ۲ از ۸ · جستجو در {formatFaNumber(PI_DIGITS_COUNT)} رقم واقعی پی
        </div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          آیا عدد مورد نظر شما در ۱۰۰٬۰۰۰ رقم نخست پی پیدا می‌شود؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          پیش از دیدن نتیجه حدس خود را ثبت کنید، سپس عدد دلخواه‌تان را در ارقام واقعی و نقشه تصویری پی بگردید.
        </p>
      </div>

      {/* Guess First Gate */}
      <section
        aria-label="حدس پیش از جستجو"
        className={`rounded-xl border p-4 sm:p-5 space-y-3.5 transition-colors ${
          isRevealed
            ? 'border-indigo-500/35 bg-[#121C33]'
            : 'border-sky-400/50 bg-[#13203A]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-sky-300 shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold text-slate-50">
              فکر می‌کنی تاریخ تولدت در ۱۰۰٬۰۰۰ رقم اول پی هست؟
            </h2>
          </div>
          {!isRevealed && (
            <button
              type="button"
              onClick={() => handleGuess('skipped')}
              className="text-xs text-slate-300 underline underline-offset-4 hover:text-sky-300 min-h-[32px]"
            >
              نمایش مستقیم نتیجه
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleGuess('yes')}
            aria-pressed={guess === 'yes'}
            className={`rounded-lg border px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
              guess === 'yes'
                ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-sky-400/60'
            }`}
          >
            آره، احتمالاً پیدا می‌شود
          </button>
          <button
            type="button"
            onClick={() => handleGuess('no')}
            aria-pressed={guess === 'no'}
            className={`rounded-lg border px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
              guess === 'no'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                : 'border-slate-700 bg-[#0B1120] text-slate-100 hover:border-emerald-400/60'
            }`}
          >
            نه، احتمالاً در این برش نیست
          </button>
        </div>

        {isRevealed && (
          <div
            data-testid="birthday-guess-reveal"
            className="rounded-lg border border-slate-700/80 bg-[#0B1120] p-3.5 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed"
          >
            <div className="flex items-center gap-2 font-semibold text-sky-300">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {guess === 'no'
                  ? 'درست حدس زدید! برای اغلب تاریخ‌های تولد پاسخ «نه» است.'
                  : guess === 'yes'
                  ? 'بسیاری همین تصور را دارند، اما در ۱۰۰٬۰۰۰ رقم شانسش کمتر از حد انتظار است!'
                  : 'پاسخ ریاضی و شانس واقعی در ۱۰۰٬۰۰۰ رقم اول:'}
              </span>
            </div>
            <p>
              یک تاریخ تولد <strong className="text-slate-50">۶ رقمی</strong> (مثل{' '}
              <span dir="ltr" className="font-mono text-sky-300">800102</span>) یک میلیون حالت ممکن دارد؛ پس در ۱۰۰٬۰۰۰ رقم نخست پی، احتمال پیدا شدنش حدود{' '}
              <strong className="text-emerald-300">{formatPercentFa(birthdayOdds.prob6DigitIn100k, 1)}</strong>{' '}
              (حدود ۱ نفر از هر ۱۰ نفر) است. اگر قالب <strong className="text-slate-50">۸ رقمی</strong> کامل (مثل{' '}
              <span dir="ltr" className="font-mono text-amber-300">13800102</span>) را بجویید، این شانس به حدود{' '}
              <strong className="text-amber-300">{formatPercentFa(birthdayOdds.prob8DigitIn100k, 2)}</strong>{' '}
              (۱ نفر از هر ۱٬۰۰۰ نفر) سقوط می‌کند!
            </p>
          </div>
        )}
      </section>

      {/* 2. Search Controls */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="pi-search-input" className="block text-xs font-medium text-slate-200">
              الگوی عددی برای جستجو در پی:
            </label>
            <div className="relative flex items-center">
              <Search className="absolute right-3.5 h-4 w-4 text-slate-300 pointer-events-none" aria-hidden="true" />
              <input
                id="pi-search-input"
                type="text"
                dir="ltr"
                inputMode="numeric"
                value={query}
                onChange={(e) => handleQueryUpdate(e.target.value)}
                placeholder="مثلاً 1379 یا 800102"
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] pr-10 pl-4 py-2.5 text-base font-mono text-sky-200 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[44px]"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                onCompleteStep();
                onGoToPatternBuilder();
              }}
              className="w-full sm:w-auto rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2.5 text-xs sm:text-sm font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors min-h-[44px] whitespace-nowrap"
            >
              ساخت الگو از تاریخ تولد
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-300">نمونه‌ها:</span>
          {PRESET_PATTERNS.map((preset) => {
            const active = result.query === preset.label;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  if (!isRevealed) setGuess('skipped');
                  handleQueryUpdate(preset.label);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[38px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="font-mono font-semibold text-sky-300">
                  {preset.label}
                </span>
                <span className="text-slate-300">({preset.hint})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results & Pi Map (revealed after guess or search action) */}
      {!isRevealed ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-[#111A2E]/60 p-5 text-center space-y-2">
          <p className="text-sm text-slate-200">
            برای دیدن نتیجه جستجوی الگوی{' '}
            <span dir="ltr" className="font-mono font-semibold text-sky-300 mx-1">
              {result.query || query}
            </span>{' '}
            و نقشه ۱۰۰٬۰۰۰ رقمی پی، ابتدا یکی از گزینه‌های حدس بالا را بزنید.
          </p>
        </div>
      ) : (
        <>
          {!result.isValid ? (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center gap-3 text-sm text-amber-200"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{result.validationError}</span>
            </div>
          ) : result.found && result.context ? (
            <div className="rounded-xl border border-emerald-500/35 bg-[#111A2E] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <h2 className="text-sm sm:text-base font-semibold text-emerald-300">
                    الگوی{' '}
                    <span dir="ltr" className="font-mono text-slate-50 mx-1">
                      {result.query}
                    </span>{' '}
                    پیدا شد
                  </h2>
                </div>
                <span className="text-xs text-slate-300">
                  در {formatFaNumber(result.searchedDigitsCount)} رقم نخست پی
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
                  <div className="text-xs text-slate-300">نخستین جایگاه</div>
                  <div className="text-lg font-bold text-sky-300">
                    رقم {formatFaNumber(result.firstPosition1Based!)}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
                  <div className="text-xs text-slate-300">تعداد تکرار</div>
                  <div className="text-lg font-bold text-indigo-300">
                    {formatFaNumber(result.totalOccurrences)} بار
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
                  <div className="text-xs text-slate-300">طول الگو</div>
                  <div className="text-lg font-bold text-slate-100">
                    {formatFaNumber(result.query.length)} رقم
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-slate-200">
                  نمایش ارقام پیرامون نخستین رخداد (از موقعیت {formatFaNumber(result.context.startPosition1Based)}):
                </div>
                <DigitHighlighter
                  digits={`${result.context.before}${result.context.match}${result.context.after}`}
                  pattern={result.query}
                  matchIndices={[result.context.before.length]}
                  startPosition1Based={result.context.startPosition1Based}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-500/35 bg-[#111A2E] p-4 sm:p-5 flex items-start gap-3">
              <Info className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5">
                <h2 className="text-sm sm:text-base font-semibold text-amber-200">
                  الگوی{' '}
                  <span dir="ltr" className="font-mono text-slate-50 mx-1">
                    {result.query}
                  </span>{' '}
                  در {formatFaNumber(result.searchedDigitsCount)} رقم نخست پیدا نشد
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  پیدا نشدن یک الگوی ۶ یا ۸ رقمی در ۱۰۰٬۰۰۰ رقم نخست کاملاً طبیعی است؛ بخش محدودی از عدد پی را گشته‌ایم.
                </p>
              </div>
            </div>
          )}

          {/* 100,000-Digit Colored Pi Map */}
          <PiDigitMapCanvas
            query={result.isValid ? result.query : ''}
            matchIndices={allMatchIndices}
            onInspectPosition={(pos) => {
              setInspectedPosition(pos);
              onCompleteStep();
            }}
          />
          {inspectedPosition !== null && (
            <div className="text-xs text-slate-300 text-center">
              برای بررسی دقیق‌تر روی هر بخش از نقشه پی کلیک کنید (موقعیت فعلی: رقم {formatFaNumber(inspectedPosition)}).
            </div>
          )}
        </>
      )}

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        الگوهای کوتاه معمولاً در ۱۰۰٬۰۰۰ رقم اول دیده می‌شوند، اما پیدا نشدن یک عدد طولانی در این برشِ محدود به معنای نبودنش در ادامه پی نیست.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: منبع داده‌ها و چرا طول الگو مهم است؟">
        <p>
          این جستجوگر مستقیماً میان <strong className="text-slate-50">{formatFaNumber(PI_DIGITS_COUNT)} رقم اعشار واقعی</strong> پس از <span dir="ltr" className="font-mono text-sky-300">3.</span> می‌گردد و هیچ عدد تصادفی جایگزین پی نمی‌شود.
        </p>
        <p>
          برای یک الگوی ۸ رقمی، صد میلیون ترکیب هم‌طول وجود دارد؛ بنابراین ۱۰۰٬۰۰۰ رقم تنها بخش کوچکی از فضای مورد نیاز برای دیدن آن است. در بخش‌های ۴ و ۵ به‌صورت دقیق دلیل عددی این موضوع را آزمایش می‌کنیم.
        </p>
        <p className="text-xs text-slate-300 border-t border-slate-800 pt-3">
          منبع داده پی: {PI_DATASET_SOURCE}
        </p>
      </LearnMore>
    </div>
  );
};
