import React, { useMemo } from 'react';
import { Check, Lock, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  buildCh6MultipleSearchCandidates,
  runPairedMultiPatternSimulation,
} from '../../../../lib/investigationLab';
import { formatFaNumber, formatPercentFa } from '../../../../lib/persianFormat';
import { NarrativePrompt } from '../../../stage/NarrativeBlock';
import {
  DiscoveryHighlight,
  SceneContinue,
  VisualComparison,
} from '../../../stage/InteractionPrimitives';
import { DigitHighlighter } from '../../../DigitHighlighter';

interface Ch6MultipleState {
  selectedIds: string[];
  sequenceLength: number;
  runNumber: number;
  inspectedPatternId: string | null;
}

const LENGTH_OPTIONS = [300, 600, 1200] as const;
const SIMULATION_TRIALS = 180;

const Ch6MeaningMultipleScene: React.FC<SceneComponentProps<Ch6MultipleState>> = ({
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
}) => {
  const candidates = useMemo(
    () => buildCh6MultipleSearchCandidates(experiment.seed),
    [experiment.seed]
  );
  const baseline = candidates[0];

  const selectedIds = sceneState?.selectedIds ?? [baseline.id, candidates[4].id];
  const sequenceLength = sceneState?.sequenceLength ?? 300;
  const runNumber = sceneState?.runNumber ?? 1;
  const inspectedPatternId = sceneState?.inspectedPatternId ?? null;

  const patchState = (partial: Partial<Ch6MultipleState>) => {
    setSceneState((prev) => ({
      selectedIds: prev?.selectedIds ?? selectedIds,
      sequenceLength: prev?.sequenceLength ?? sequenceLength,
      runNumber: prev?.runNumber ?? runNumber,
      inspectedPatternId: prev?.inspectedPatternId ?? inspectedPatternId,
      ...partial,
    }));
    markCompleted();
  };

  const activePatterns = useMemo(() => {
    const idSet = new Set(selectedIds);
    idSet.add(baseline.id);
    return candidates.filter((c) => idSet.has(c.id));
  }, [baseline.id, candidates, selectedIds]);

  const simulation = useMemo(
    () =>
      runPairedMultiPatternSimulation({
        seed: experiment.seed,
        baseline,
        activePatterns,
        sequenceLength,
        simulationTrials: SIMULATION_TRIALS,
        runNumber,
      }),
    [activePatterns, baseline, experiment.seed, runNumber, sequenceLength]
  );

  const matchedHits = simulation.activeHits.filter((h) => h.count > 0);
  const inspectedHit =
    simulation.activeHits.find((h) => h.id === inspectedPatternId && h.count > 0) ??
    matchedHits[0] ??
    simulation.activeHits[0];

  const handleToggleCandidate = (id: string) => {
    if (id === baseline.id) return;
    const exists = activePatterns.some((p) => p.id === id);
    const nextIds = exists
      ? activePatterns.filter((p) => p.id !== id).map((p) => p.id)
      : [...activePatterns.map((p) => p.id), id];
    patchState({ selectedIds: nextIds });
  };

  const ratioDeltaPct = Math.round(
    (simulation.anyActiveHitRate - simulation.baselineHitRate) * 100
  );

  return (
    <div className="space-y-4">
      <NarrativePrompt
        eyebrow="مشکلِ جستجوی چندگانه"
        title="دنبال چند الگوی آشنا می‌گردیم؟"
        lead="کمتر پیش می‌آید فقط به «یک» عدد راضی شویم؛ چند الگوی آشنا را روشن کن و ببین روی همان رشته‌ها نتیجه چطور بالا می‌رود."
      />

      {/* Interactive candidate collection */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs sm:text-sm text-[#C7CDD8]">
            الگوهای فعال:{' '}
            <strong
              data-testid="ch6-active-pattern-count"
              className="text-amber-300 tabular-nums"
            >
              {formatFaNumber(activePatterns.length)} از {formatFaNumber(candidates.length)}
            </strong>
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => patchState({ selectedIds: [baseline.id] })}
              className="rounded-lg border border-slate-800 bg-[#111726] px-2.5 py-1 text-xs text-[#C7CDD8] hover:border-slate-600 min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              فقط ۱ الگو
            </button>
            <button
              type="button"
              data-testid="ch6-select-all-patterns"
              onClick={() => patchState({ selectedIds: candidates.map((c) => c.id) })}
              className="rounded-lg border border-amber-400/50 bg-amber-400/10 px-2.5 py-1 text-xs text-amber-200 hover:bg-amber-400/20 min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              روشن کردن همه ({formatFaNumber(candidates.length)})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {candidates.map((item) => {
            const isBaseline = item.id === baseline.id;
            const isActive = isBaseline || activePatterns.some((p) => p.id === item.id);
            const hitCount =
              simulation.activeHits.find((h) => h.id === item.id)?.count ?? 0;

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleToggleCandidate(item.id)}
                className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[54px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isBaseline
                    ? 'border-sky-400/75 bg-sky-500/12 text-[#F4F1EA] cursor-default'
                    : isActive
                    ? 'border-amber-400/70 bg-amber-400/10 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726]/65 text-[#939CAD] hover:border-slate-600 hover:text-[#F4F1EA]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="type-mono-num text-sm font-bold tracking-wider">
                    {item.pattern}
                  </span>
                  {isBaseline ? (
                    <Lock className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-label="الگوی پایه" />
                  ) : isActive ? (
                    <Check className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  ) : null}
                </div>
                <span className="block text-[11px] leading-snug mt-0.5 text-[#C7CDD8] truncate">
                  {item.label}
                  {isActive && hitCount > 0 ? ` · ${formatFaNumber(hitCount)}×` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paired deterministic comparison bars */}
      <div className="rounded-2xl stage-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="group"
            aria-label="طول هر رشته شبیه‌سازی‌شده"
            className="inline-flex flex-wrap items-center gap-1.5"
          >
            <span className="text-xs text-[#939CAD] ml-1">طول هر رشته:</span>
            {LENGTH_OPTIONS.map((len) => {
              const active = sequenceLength === len;
              return (
                <button
                  key={len}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patchState({ sequenceLength: len })}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#0D1322] text-[#939CAD] hover:border-slate-600'
                  }`}
                >
                  {formatFaNumber(len)} رقم
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => patchState({ runNumber: runNumber + 1 })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1322] px-3 py-1.5 text-xs text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>نمونه‌های تازه</span>
          </button>
        </div>

        <div data-testid="ch6-multi-comparison">
          <VisualComparison
            title={`مقایسه روی دقیقاً ${formatFaNumber(SIMULATION_TRIALS)} رشتهٔ یکسانِ شبه‌تصادفی (${formatFaNumber(sequenceLength)} رقمی):`}
            rows={[
              {
                id: 'single',
                label: `فقط ۱ الگوی مشخص از پیش (\u2066${baseline.pattern}\u2069)`,
                valueLabel: `${formatFaNumber(simulation.baselineHitTrials)} / ${formatFaNumber(SIMULATION_TRIALS)} (${formatPercentFa(simulation.baselineHitRate, 1)})`,
                percent: simulation.baselineHitRate * 100,
                tone: 'active',
              },
              {
                id: 'multi',
                label: `دست‌کم یکی از ${formatFaNumber(activePatterns.length)} الگوی روشن`,
                valueLabel: `${formatFaNumber(simulation.anyActiveHitTrials)} / ${formatFaNumber(SIMULATION_TRIALS)} (${formatPercentFa(simulation.anyActiveHitRate, 1)})`,
                percent: simulation.anyActiveHitRate * 100,
                tone: 'discovery',
              },
            ]}
          />
        </div>

        <p className="text-[11px] sm:text-xs text-[#939CAD] leading-relaxed">
          این مقایسه یک <strong>شبیه‌سازیِ قطعیِ کامپیوتری (PRNG)</strong> است و هر دو سطر دقیقاً روی یک مجموعه رشتهٔ مشترک شمرده شده‌اند؛ چون الگوهای مختلف می‌توانند هم‌پوشانی یا وابستگی داشته باشند، احتمال آن‌ها را به‌سادگی در هم ضرب نمی‌کنیم.
        </p>
      </div>

      {/* Inspect actual hits inside the single sample string */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7CDD8]">
          <span>
            در نمونهٔ رقم‌های فعلی ({formatFaNumber(sequenceLength)} رقم):{' '}
            <strong className="text-[#F4F1EA]">
              {matchedHits.length > 0
                ? `${formatFaNumber(matchedHits.length)} الگوی انتخابی دیده شد`
                : 'هنوز هیچ‌کدام در این یک نمونه نیامد (الگوی بیشتری روشن کن یا «نمونه‌های تازه» بزن)'}
            </strong>
          </span>
          {matchedHits.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {matchedHits.map((hit) => (
                <button
                  key={hit.id}
                  type="button"
                  aria-pressed={inspectedHit?.id === hit.id}
                  onClick={() => patchState({ inspectedPatternId: hit.id })}
                  className={`rounded-md border px-2 py-1 type-mono-num text-xs min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    inspectedHit?.id === hit.id
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200 font-bold'
                      : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {hit.pattern} ({formatFaNumber(hit.count)})
                </button>
              ))}
            </div>
          )}
        </div>

        {inspectedHit && (
          <DigitHighlighter
            digits={simulation.sequence}
            pattern={inspectedHit.pattern}
            matchIndices={[...inspectedHit.matchIndices]}
            maxDisplayChars={240}
          />
        )}
      </div>

      {activePatterns.length >= 4 && (
        <DiscoveryHighlight tone="discovery" title="تعداد «قابل‌قبول‌ها» همه‌چیز را عوض می‌کند">
          با روشن کردن{' '}
          <strong>{formatFaNumber(activePatterns.length)} الگوی آشنا</strong>، سهم رشته‌هایی که دست‌کم یکی از آن‌ها را داشتند{' '}
          {ratioDeltaPct > 0
            ? `حدود ${formatFaNumber(ratioDeltaPct)} واحدِ درصد نسبت به جستجوی تک‌الگویی بالاتر رفت`
            : 'در همان سطح یا بالاتر قرار گرفت'}
          . وقتی فهرست چیزهای معنادار در ذهنمان بزرگ است، پیدا شدنِ «یکی از آن‌ها» دیگر چندان عجیب نیست.
        </DiscoveryHighlight>
      )}

      <SceneContinue
        label="حالا برویم به «کارخانهٔ شگفتی»"
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </div>
  );
};

export default Ch6MeaningMultipleScene;
