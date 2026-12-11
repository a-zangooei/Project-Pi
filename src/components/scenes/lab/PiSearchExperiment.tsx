import React, { useCallback, useState } from 'react';
import { Info, RotateCcw } from 'lucide-react';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  PI_PATTERN_PRESETS,
  type PiScopedSearchResult,
} from '../../../lib/investigationLab';
import type { FinalLabSessionSnapshots } from '../../../lib/finalLab';
import { PiSearchBox, ScientificBoundaryNote } from '../../stage';

interface PiSearchExperimentProps {
  initialScope?: number;
  reducedMotion: boolean;
  onSnapshot: (snapshot: NonNullable<FinalLabSessionSnapshots['piSearch']>) => void;
}

const DEFAULT_QUERY = '12345';

export const PiSearchExperiment: React.FC<PiSearchExperimentProps> = ({
  initialScope = DEFAULT_PI_SEARCH_SCOPE,
  reducedMotion,
  onSnapshot,
}) => {
  const [boxKey, setBoxKey] = useState(0);
  const [seedQuery, setSeedQuery] = useState(DEFAULT_QUERY);
  const [seedScope, setSeedScope] = useState(initialScope);
  const [lastQuery, setLastQuery] = useState(DEFAULT_QUERY);
  const [lastFound, setLastFound] = useState<boolean | null>(null);

  const handleResultChange = useCallback(
    (result: PiScopedSearchResult) => {
      if (!result.isValid) return;
      setLastQuery(result.query);
      setLastFound(result.found);
      onSnapshot({
        query: result.query,
        found: result.found,
        firstPosition1Based: result.firstPosition1Based,
        totalOccurrences: result.totalOccurrences,
        scope: result.scope,
      });
    },
    [onSnapshot]
  );

  const loadPreset = (query: string) => {
    setSeedQuery(query);
    setBoxKey((k) => k + 1);
  };

  const handleReset = () => {
    setSeedQuery(DEFAULT_QUERY);
    setSeedScope(DEFAULT_PI_SEARCH_SCOPE);
    setBoxKey((k) => k + 1);
  };

  return (
    <div data-testid="lab-exp-pi-search" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA]">جست‌وجو در π</h2>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            میزِ بازِ جست‌وجو در ۱۰۰٬۰۰۰ رقم واقعیِ بعد از ممیز (بدون ارسال به سرور یا ذخیره در پیوند)؛ اینجا نتیجهٔ جست‌وجو برای مقایسهٔ مستقیم در کنار آزمایش‌های سکه و دنبالهٔ تصادفی ثبت می‌شود (در فصل ۵ نقشهٔ تصویری و گام‌به‌گام آن را دیدی).
          </p>
        </div>

        <button
          type="button"
          data-testid="lab-pi-reset"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>شروع دوباره</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#939CAD]">نمونه‌های آماده:</span>
        {['12345', ...PI_PATTERN_PRESETS.map((p) => p.query).filter((q) => q !== '12345')].map(
          (query) => {
            const active = lastQuery === query;
            return (
              <button
                key={query}
                type="button"
                aria-pressed={active}
                onClick={() => loadPreset(query)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-semibold'
                    : 'border-slate-800 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                {query}
              </button>
            );
          }
        )}
      </div>

      {/* Directly reuses the shared lazy-loaded PiSearchBox primitive */}
      <PiSearchBox
        key={boxKey}
        initialQuery={seedQuery}
        initialScope={seedScope}
        label="الگوی عددی موردنظر در رقم‌های بعد از ممیز π (تا ۲۴ رقم)"
        placeholder="مثلاً 12345 یا 777777"
        onResultChange={handleResultChange}
        reducedMotion={reducedMotion}
        testId="lab-pi-search-box"
      />

      {lastFound === false && lastQuery.startsWith('31415') && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-400/35 bg-sky-500/8 px-4 py-3 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
          <span>
            توجه کن جایگاه ۱ از نخستین رقم <strong>بعد از ممیز</strong> (
            <span dir="ltr" className="font-mono text-sky-300">
              14159…
            </span>
            ) آغاز می‌شود و عدد <span dir="ltr" className="font-mono">3</span> پیش از ممیز در جست‌وجو حساب نمی‌شود.
          </span>
        </div>
      )}

      <ScientificBoundaryNote title="محدودیت مجموعهٔ داده">
        این ابزار فقط ۱۰۰٬۰۰۰ رقمِ اولِ بعد از ممیز عدد π را بررسی می‌کند. پیدا شدن یک عدد وجود همان عدد را در این بخش تأیید می‌کند و پیدا نشدن آن هیچ ادعایی دربارهٔ ادامهٔ بی‌پایان π مطرح نمی‌کند.
      </ScientificBoundaryNote>
    </div>
  );
};
