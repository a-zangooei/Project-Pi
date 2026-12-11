import React, { useEffect, useId, useMemo, useState } from 'react';
import { AlertCircle, Check, HelpCircle, Layers, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_RARE_LENGTH,
  MAX_COMPARED_RUNS,
  MAX_RARE_LENGTH,
  MIN_RARE_LENGTH,
  RARE_LENGTH_PRESETS,
  RARE_PATTERN_PRESETS,
  runRarePatternComparison,
  type FinalLabSessionSnapshots,
} from '../../../lib/finalLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ScientificBoundaryNote } from '../../stage';

interface RarePatternExperimentProps {
  seed: string;
  onSnapshot: (snapshot: NonNullable<FinalLabSessionSnapshots['rarePattern']>) => void;
}

const INITIAL_RUNS = [1, 2, 3] as const;

export const RarePatternExperiment: React.FC<RarePatternExperimentProps> = ({
  seed,
  onSnapshot,
}) => {
  const patternId = useId();
  const lengthId = useId();

  const [rawPattern, setRawPattern] = useState('777');
  const [sequenceLength, setSequenceLength] = useState<number>(DEFAULT_RARE_LENGTH);
  const [runNumbers, setRunNumbers] = useState<number[]>([...INITIAL_RUNS]);
  const [nextRunId, setNextRunId] = useState(4);

  const summary = useMemo(
    () =>
      runRarePatternComparison({
        seed,
        rawPattern,
        sequenceLength,
        runNumbers,
      }),
    [seed, rawPattern, sequenceLength, runNumbers]
  );

  useEffect(() => {
    if (!summary.isValid) return;
    onSnapshot({
      pattern: summary.pattern,
      sequenceLength: summary.sequenceLength,
      hitRunCount: summary.hitRunCount,
      totalRuns: summary.totalRuns,
      earliestPosition1Based: summary.earliestPosition1Based,
    });
  }, [
    summary.isValid,
    summary.pattern,
    summary.sequenceLength,
    summary.hitRunCount,
    summary.totalRuns,
    summary.earliestPosition1Based,
    onSnapshot,
  ]);

  const appendRuns = (count: number) => {
    setRunNumbers((prev) => {
      const additions: number[] = [];
      for (let i = 0; i < count; i += 1) {
        additions.push(nextRunId + i);
      }
      const combined = [...prev, ...additions];
      return combined.slice(-MAX_COMPARED_RUNS);
    });
    setNextRunId((n) => n + count);
  };

  const replaceWithFreshBatch = () => {
    const fresh = [nextRunId, nextRunId + 1, nextRunId + 2];
    setRunNumbers(fresh);
    setNextRunId((n) => n + 3);
  };

  const handleReset = () => {
    setRawPattern('777');
    setSequenceLength(DEFAULT_RARE_LENGTH);
    setRunNumbers([...INITIAL_RUNS]);
    setNextRunId(4);
  };

  return (
    <div
      data-testid="lab-exp-rare-pattern"
      className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA]">
            دنبال یک الگوی کمیاب بگرد
          </h2>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            الگوی یکسان را در چند اجرای مستقلِ تصادفی با طول برابر جست‌وجو کن و ببین جایگاه یا پیدا شدن آن چطور در هر اجرا تغییر می‌کند.
          </p>
        </div>

        <button
          type="button"
          data-testid="lab-rare-reset"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>شروع دوباره</span>
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-800/70 pt-5">
        <div className="space-y-2.5">
          <label htmlFor={patternId} className="block text-xs font-medium text-[#939CAD]">
            ۱. الگوی عددی (تا ۱۰ رقم)
          </label>
          <input
            id={patternId}
            type="text"
            inputMode="numeric"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            data-testid="lab-rare-pattern-input"
            value={rawPattern}
            onChange={(e) => setRawPattern(e.target.value)}
            placeholder="مثلاً 777 یا 1234"
            className="w-full rounded-xl border border-slate-700/90 bg-[#070A12] px-3.5 py-2.5 font-mono text-base text-[#F4F1EA] text-left min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
          <div className="flex flex-wrap gap-1.5">
            {RARE_PATTERN_PRESETS.map((preset) => {
              const active = summary.isValid && summary.pattern === preset.pattern;
              return (
                <button
                  key={preset.pattern}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRawPattern(preset.pattern)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-semibold'
                      : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  <span dir="ltr" className="font-mono tabular-nums">
                    {preset.pattern}
                  </span>
                  <span aria-hidden="true" className="mx-1 text-slate-600">
                    ·
                  </span>
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor={lengthId} className="font-medium text-[#939CAD]">
              ۲. طول هر اجرای تصادفی
            </label>
            <span className="font-semibold text-[#F4F1EA] tabular-nums">
              {formatFaNumber(sequenceLength)} رقم
            </span>
          </div>
          <input
            id={lengthId}
            type="range"
            dir="ltr"
            min={MIN_RARE_LENGTH}
            max={MAX_RARE_LENGTH}
            step={50}
            value={sequenceLength}
            onChange={(e) => setSequenceLength(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer h-2"
          />
          <div className="flex flex-wrap gap-1.5">
            {RARE_LENGTH_PRESETS.map((preset) => {
              const active = sequenceLength === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSequenceLength(preset)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs tabular-nums transition-colors min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                      : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {formatFaNumber(preset)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Multi-run actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          data-testid="lab-rare-add-run"
          onClick={() => appendRuns(1)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>افزودن یک اجرای جدید</span>
        </button>

        <button
          type="button"
          data-testid="lab-rare-fresh-batch"
          onClick={replaceWithFreshBatch}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0E17] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-slate-500 transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Layers className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>۳ اجرای تازه</span>
        </button>

        <span className="text-xs text-[#939CAD] tabular-nums">
          نمایش هم‌زمان تا {formatFaNumber(MAX_COMPARED_RUNS)} اجرای اخیر
        </span>
      </div>

      {/* Results list */}
      <div className="space-y-4 border-t border-slate-800/70 pt-5">
        {!summary.isValid ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-400/35 px-4 py-3 text-sm text-rose-100"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{summary.validationError}</span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#C7CDD8]">
              <span data-testid="lab-rare-summary-line" className="tabular-nums">
                در{' '}
                <strong className="text-[#F4F1EA]">
                  {formatFaNumber(summary.hitRunCount)} از {formatFaNumber(summary.totalRuns)}
                </strong>{' '}
                اجرا، الگوی{' '}
                <span dir="ltr" className="font-mono text-amber-300 font-semibold">
                  {summary.pattern}
                </span>{' '}
                در {formatFaNumber(summary.sequenceLength)} رقم دیده شد.
              </span>
              {summary.earliestPosition1Based !== null &&
                summary.latestPosition1Based !== null && (
                  <span className="text-xs text-[#939CAD] tabular-nums">
                    زودترین: جایگاه {formatFaNumber(summary.earliestPosition1Based)} · دیرترین:{' '}
                    جایگاه {formatFaNumber(summary.latestPosition1Based)}
                  </span>
                )}
            </div>

            <div className="divide-y divide-slate-800/70 border-y border-slate-800/70">
              {summary.runs.map((row) => (
                <div
                  key={row.runNumber}
                  data-testid={`lab-rare-row-${row.runNumber}`}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-[6.5rem_1fr_11.5rem] items-center gap-3 text-xs sm:text-sm"
                >
                  <span className="font-medium text-[#F4F1EA] tabular-nums">
                    اجرای {formatFaNumber(row.runNumber)}
                  </span>

                  {/* Clean horizontal position track (LTR from digit 1 to N) */}
                  <div className="space-y-1">
                    <div
                      dir="ltr"
                      aria-hidden="true"
                      className="relative h-2.5 w-full rounded-full bg-[#070A12] overflow-hidden"
                    >
                      {row.found && row.relativePositionPct !== null ? (
                        <>
                          <div
                            className="h-full bg-sky-400/25"
                            style={{ width: `${row.relativePositionPct}%` }}
                          />
                          <div
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300"
                            style={{ left: `${row.relativePositionPct}%` }}
                          />
                        </>
                      ) : (
                        <div className="h-full w-full bg-slate-800/40" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center sm:justify-end gap-1.5 tabular-nums">
                    {row.found && row.firstPosition1Based !== null ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          جایگاه {formatFaNumber(row.firstPosition1Based)}
                          {row.totalMatches > 1
                            ? ` · ${formatFaNumber(row.totalMatches)} بار`
                            : ''}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#939CAD]">
                        <HelpCircle className="h-4 w-4 shrink-0 text-amber-300/80" aria-hidden="true" />
                        <span>دیده نشد</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
              شانس ظاهر شدن این الگوی {formatFaNumber(summary.pattern.length)} رقمی در هر جایگاهِ مشخص برابر با{' '}
              <span className="tabular-nums text-[#F4F1EA]">
                ۱ در {formatFaNumber(summary.perPositionDenominator)}
              </span>{' '}
              است؛ به همین دلیل در برش‌های محدود، نتیجهٔ هر اجرا می‌تواند زود، دیر یا بدون تطابق باشد.
            </p>
          </>
        )}

        <ScientificBoundaryNote title="چرا اجراها شبیه هم نیستند؟">
          همهٔ اجراها با قانونِ یکسان اما جریان مستقل ساخته شده‌اند (بر پایهٔ بذر فعال). افزایش طول دنباله شانس دیدن الگو را بالا می‌برد، اما در هیچ طول محدودی به قطعیت ۱۰۰٪ نمی‌رسد.
        </ScientificBoundaryNote>
      </div>
    </div>
  );
};
