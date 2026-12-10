import React, { useMemo, useEffect } from 'react';
import { Search, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT, PI_DATASET_SOURCE } from '../../data/piDigits';
import { searchPiDigits } from '../../lib/piSearch';
import { formatFaNumber } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';

interface Module2PiSearchProps {
  query: string;
  onChangeQuery: (newQuery: string) => void;
  onGoToPatternBuilder: () => void;
  onCompleteStep: () => void;
}

const PRESET_PATTERNS = [
  { label: '1379', hint: 'سال شمسی' },
  { label: '120519', hint: 'تاریخ ۶ رقمی' },
  { label: '20001231', hint: 'تاریخ ۸ رقمی' },
  { label: '987654', hint: 'دنباله نزولی' },
  { label: '999999', hint: 'نقطه فاینمن' },
];

export const Module2PiSearch: React.FC<Module2PiSearchProps> = ({
  query,
  onChangeQuery,
  onGoToPatternBuilder,
  onCompleteStep,
}) => {
  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  const result = useMemo(() => searchPiDigits(PI_DECIMAL_DIGITS, query, 22), [query]);

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش دوم</span>
          <span aria-hidden="true">·</span>
          <span>جستجو در مجموعه واقعی پی</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatFaNumber(PI_DIGITS_COUNT)} رقم اعشار تأییدشده</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          جستجو در ارقام واقعی عدد پی
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          این ابزار مستقیماً در میان <strong className="text-slate-100">{formatFaNumber(PI_DIGITS_COUNT)} رقم اعشار واقعی پی</strong> (پس از <span dir="ltr" className="font-mono">3.</span>) جستجو می‌کند؛ هیچ عدد تصادفی جایگزین پی نمی‌شود و هیچ موقعیتی ساخته نمی‌شود.
        </p>
      </div>

      {/* Search Bar & Presets */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="pi-search-input" className="block text-xs font-medium text-slate-300">
              الگوی عددی مورد نظر برای جستجو در پی:
            </label>
            <div className="relative flex items-center">
              <Search className="absolute right-3.5 h-4 w-4 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                id="pi-search-input"
                type="text"
                dir="ltr"
                inputMode="numeric"
                value={query}
                onChange={(e) => onChangeQuery(e.target.value)}
                placeholder="مثلاً 1379 یا 120519"
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] pr-10 pl-4 py-2.5 text-base font-mono text-sky-200 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 min-h-[44px]"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={onGoToPatternBuilder}
              className="w-full sm:w-auto rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors min-h-[44px] whitespace-nowrap"
            >
              ساخت الگو از تاریخ تولد در بخش بعد
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">نمونه‌های آماده:</span>
          {PRESET_PATTERNS.map((preset) => {
            const active = result.query === preset.label;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeQuery(preset.label)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[36px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-600'
                }`}
              >
                <span dir="ltr" className="font-mono font-semibold">
                  {preset.label}
                </span>
                <span className="text-slate-400">({preset.hint})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Validation or Search Results */}
      {!result.isValid ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center gap-3 text-sm text-amber-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <span>{result.validationError}</span>
        </div>
      ) : result.found && result.context ? (
        <div className="rounded-xl border border-emerald-500/35 bg-[#111A2E] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-emerald-300">
                الگوی{' '}
                <span dir="ltr" className="font-mono text-slate-100 mx-1">
                  {result.query}
                </span>{' '}
                در مجموعه داده‌های پی یافت شد
              </h2>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              بازه جستجو: {formatFaNumber(result.searchedDigitsCount)} رقم نخست بعد از ممیز
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1">
              <div className="text-xs text-slate-400">نخستین موقعیت رخداد</div>
              <div className="text-xl font-bold text-sky-300 tabular-nums">
                رقم {formatFaNumber(result.firstPosition1Based!)}
              </div>
              <div className="text-[11px] text-slate-500">شمارش از اولین رقم بعد از ممیز (رقم ۱ = 1)</div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1">
              <div className="text-xs text-slate-400">تعداد تکرار در ۱۰۰٬۰۰۰ رقم</div>
              <div className="text-xl font-bold text-indigo-300 tabular-nums">
                {formatFaNumber(result.totalOccurrences)} بار
              </div>
              <div className="text-[11px] text-slate-500">با احتساب موقعیت‌های هم‌پوشان</div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-1">
              <div className="text-xs text-slate-400">طول الگوی جستجوشده</div>
              <div className="text-xl font-bold text-slate-100 tabular-nums">
                {formatFaNumber(result.query.length)} رقم
              </div>
              <div className="text-[11px] text-slate-500">الگوی ثابت در داده واقعی</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-slate-300">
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
        <div className="rounded-xl border border-amber-500/35 bg-[#111A2E] p-5 space-y-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-amber-200">
                الگوی{' '}
                <span dir="ltr" className="font-mono text-slate-100 mx-1">
                  {result.query}
                </span>{' '}
                در {formatFaNumber(result.searchedDigitsCount)} رقم نخست پی یافت نشد
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                این ابزار فقط تا <strong className="text-slate-100">{formatFaNumber(result.searchedDigitsCount)} رقم</strong> اعشار واقعی عدد پی را بررسی می‌کند و نمی‌تواند فراتر از مجموعه ذخیره شده را تأیید کند.
              </p>
              <p className="text-sm text-slate-400 leading-relaxed">
                نکته علمی مهم: <strong className="text-slate-200">پیدا نشدن یک الگو در ۱۰۰٬۰۰۰ رقم نخست به هیچ وجه ثابت نمی‌کند که آن الگو در ارقام بعدی پی ظاهر نمی‌شود.</strong> برای الگوهای ۷ یا ۸ رقمی، ۱۰۰٬۰۰۰ رقم فضای کوچکی است (که در بخش ۴ و ۵ به‌دقت دلیل آن را آزمایش می‌کنیم).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Scientific provenance notice */}
      <div className="rounded-xl border border-slate-800/80 bg-[#0E1629] p-4 text-xs text-slate-400 leading-relaxed flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>منبع داده پی: {PI_DATASET_SOURCE}</span>
        <span>تمایز حیاتی: این بخش داده واقعی پی را می‌گردد، نه دنباله تصادفی تولیدشده با بذر.</span>
      </div>
    </div>
  );
};
