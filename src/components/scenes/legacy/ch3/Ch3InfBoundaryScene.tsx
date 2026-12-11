import React, { useMemo } from 'react';
import { ArrowUpLeft, Check, ShieldAlert } from 'lucide-react';
import type { SceneComponentProps } from '../../../../experience/types';
import {
  computeIndependentTrialMetrics,
  formatStrictNonZeroMissFa,
  formatStrictSubCertainHitFa,
  getInfinityEventPreset,
} from '../../../../lib/infinityLab';
import { formatFaNumber } from '../../../../lib/persianFormat';
import {
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../../../stage/NarrativeBlock';
import { ProgressiveReveal } from '../../../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  SceneContinue,
  type ChoiceOption,
} from '../../../stage/InteractionPrimitives';

type BoundaryGuess = 'hits-100' | 'never-100' | 'unsure';

interface Ch3BoundaryState {
  guess: BoundaryGuess | null;
  scaleIndex: number;
  reachedHuge: boolean;
}

const GUESS_OPTIONS: readonly ChoiceOption<BoundaryGuess>[] = [
  {
    id: 'hits-100',
    label: 'بله، بالاخره دقیقاً ۱۰۰٪ می‌شود',
  },
  {
    id: 'never-100',
    label: 'خیلی نزدیک می‌شود، نه دقیقاً ۱۰۰٪',
  },
  {
    id: 'unsure',
    label: 'بگذار عددها را بزرگ کنیم و ببینیم',
  },
];

const Ch3InfBoundaryScene: React.FC<SceneComponentProps<Ch3BoundaryState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const preset = getInfinityEventPreset(experiment.infinityEventId);
  const scales = preset.boundaryCounts;
  const guess = sceneState?.guess ?? null;
  const scaleIndex = Math.min(scales.length - 1, Math.max(0, sceneState?.scaleIndex ?? 2));
  const reachedHuge = sceneState?.reachedHuge ?? false;

  const currentTrials = scales[scaleIndex] ?? 100;
  const metrics = useMemo(
    () => computeIndependentTrialMetrics(preset.probability, currentTrials),
    [preset.probability, currentTrials]
  );
  const hitText = useMemo(
    () => formatStrictSubCertainHitFa(metrics, 2),
    [metrics]
  );
  const missFormatted = useMemo(
    () => formatStrictNonZeroMissFa(metrics),
    [metrics]
  );

  const isMaxScale = scaleIndex >= scales.length - 1;
  // On the macro meter, ALWAYS leave a deliberate visible 3px sliver on the miss side
  // so the diagram honestly shows finite repetition never touches 100% certainty.
  const rawPct = metrics.underflowedToZero ? 99.9 : metrics.probAtLeastOnce * 100;
  const macroFillPct = Math.max(1.5, Math.min(99.2, rawPct));

  // Microscope zoom bar tracks log-depth of the shrinking failure chance
  const logDepth = Number.isFinite(metrics.log10FailAll) ? Math.abs(metrics.log10FailAll) : 0;
  const maxLogDepth = Math.abs(
    computeIndependentTrialMetrics(preset.probability, scales[scales.length - 1]).log10FailAll
  );
  const zoomMeterPct =
    maxLogDepth > 0
      ? Math.max(4, Math.min(100, (Math.log10(1 + logDepth) / Math.log10(1 + maxLogDepth)) * 100))
      : 4;

  const handleGuess = (picked: BoundaryGuess) => {
    setSceneState({
      guess: picked,
      scaleIndex,
      reachedHuge,
    });
  };

  const selectScaleIndex = (idx: number) => {
    const safeIdx = Math.min(scales.length - 1, Math.max(0, idx));
    const hitsHuge = reachedHuge || scales[safeIdx] >= 10_000;
    if (hitsHuge) {
      markCompleted();
    }
    setSceneState({
      guess: guess ?? 'unsure',
      scaleIndex: safeIdx,
      reachedHuge: hitsHuge,
    });
  };

  return (
    <article className="space-y-6">
      <header className="space-y-2.5">
        <SceneTitle eyebrow="مرزِ دنیای متناهی">
          آیا با بیشتر کردنِ تلاش‌ها بالاخره اتفاق حتماً رخ می‌دهد؟
        </SceneTitle>
        <NarrativeText>
          در صحنه قبل تا چند صد تلاش رفتیم. حالا فرض کن حوصله‌ات آن‌قدر زیاد است که رویداد{' '}
          <strong className="text-amber-300">{preset.ratioLabelFa}</strong> را هزار، یک میلیون یا حتی یک میلیارد بارِ مستقل تکرار کنی.
        </NarrativeText>
      </header>

      <section aria-label="پیش‌بینی درباره قطعیت در تعداد متناهی" className="space-y-3.5">
        <ScenePrompt>آیا جایی هست که شانسِ شکست دقیقاً صفر شود؟</ScenePrompt>
        <ChoiceGroup
          label="پیش‌بینی رسیدن به ۱۰۰ درصد"
          options={GUESS_OPTIONS.map((opt) => ({
            ...opt,
            state:
              guess === null
                ? 'neutral'
                : guess === opt.id
                ? opt.id === 'never-100' && reachedHuge
                  ? 'correct'
                  : 'selected'
                : 'neutral',
          }))}
          selectedId={guess}
          onSelect={handleGuess}
          columns={3}
        />
      </section>

      <ProgressiveReveal show={guess !== null} reducedMotion={reducedMotion}>
        <section
          aria-label="آزمایش عددهای بسیار بزرگ متناهی"
          className="rounded-2xl stage-well p-4 sm:p-6 space-y-6"
        >
          {/* Top headline count + primary escalate trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#939CAD]">تعداد تلاش‌های مستقلِ فعلی (هنوز متناهی):</p>
              <p
                data-testid="ch3-boundary-trials"
                className="text-2xl sm:text-3xl font-bold text-[#F4F1EA] tabular-nums"
              >
                {formatFaNumber(currentTrials)} تلاش
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectScaleIndex(isMaxScale ? 0 : scaleIndex + 1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>{isMaxScale ? 'بازگشت به ۱ تلاش' : 'تعداد را بزرگ‌تر کن'}</span>
              <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Direct scale rail */}
          <div
            role="group"
            aria-label="انتخاب مقیاس تلاش‌ها"
            className="flex flex-wrap gap-1.5"
          >
            {scales.map((n, idx) => {
              const active = idx === scaleIndex;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectScaleIndex(idx)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-[#F4F1EA] text-slate-950 font-bold'
                      : 'border border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  {formatFaNumber(n)}
                </button>
              );
            })}
          </div>

          {/* Macro bar with permanent nonzero finite sliver */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#939CAD]">
              <span>۰٪</span>
              <span className="text-rose-300 font-medium">خطِ ۱۰۰٪ (قطعیتِ منطقی)</span>
            </div>
            <div className="relative h-7 w-full rounded-xl bg-[#111726] border border-slate-800 overflow-hidden flex items-stretch">
              <div
                className={`h-full bg-emerald-400 ${
                  reducedMotion ? '' : 'transition-[width] duration-400 ease-out'
                }`}
                style={{ width: `calc(${macroFillPct}% - 3px)` }}
              />
              {/* Strict non-zero residual gap marker */}
              <div
                className="flex-1 min-w-[3px] bg-rose-400/85"
                title="شکاف باقی‌مانده: هرچند ریز، هنوز بزرگ‌تر از صفر است"
              />
            </div>
          </div>

          {/* Exact numeric readouts — NEVER 100% hit or 0% miss for finite n */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/70 pt-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                <span>احتمالِ دست‌کم یک بار دیدن</span>
              </span>
              <p
                data-testid="ch3-boundary-hit"
                className="text-base sm:text-lg font-bold text-[#F4F1EA] tabular-nums"
              >
                {hitText}
              </p>
              {metrics.leadingNinesCount >= 4 && (
                <p className="text-xs text-[#C7CDD8] leading-relaxed">
                  شروعِ این عدد از{' '}
                  <span className="type-mono-num text-emerald-300">99.999...</span>{' '}
                  با حدود{' '}
                  <strong className="text-[#F4F1EA] tabular-nums">
                    {formatFaNumber(metrics.leadingNinesCount)}
                  </strong>{' '}
                  رقمِ «۹» پیاپی است — اما هنوز به ۱۰۰ نمی‌رسد.
                </p>
              )}
            </div>

            <div className="space-y-1 sm:border-r sm:border-slate-800/70 sm:pr-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>احتمالِ هرگز رخ ندادن (هنوز بزرگ‌تر از صفر)</span>
              </span>
              <p
                data-testid="ch3-boundary-miss"
                className="text-base sm:text-lg font-bold text-rose-200 tabular-nums"
              >
                {missFormatted.faLabel}
              </p>
              {missFormatted.scientificLtr && (
                <p className="type-mono-num text-xs text-rose-300/90 text-right">
                  {missFormatted.scientificLtr} &gt; 0
                </p>
              )}
            </div>
          </div>

          {/* Log-depth zoom indicator showing the gap keeps shrinking without ever vanishing */}
          <div className="space-y-1.5 border-t border-slate-800/70 pt-3.5">
            <div className="flex items-center justify-between text-xs text-[#939CAD]">
              <span>فاصله از ۱۰۰٪ چقدر ریزتر شد؟</span>
              <span className="tabular-nums text-[#C7CDD8]">
                {logDepth < 1
                  ? 'هنوز با چشم معمولی دیده می‌شود'
                  : `کوچک‌تر از ۱ تقسیم بر ۱۰ به توان ${formatFaNumber(Math.floor(logDepth))}`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#0A0E17] overflow-hidden">
              <div
                className={`h-full rounded-full bg-rose-400/75 ${
                  reducedMotion ? '' : 'transition-[width] duration-400'
                }`}
                style={{ width: `${zoomMeterPct}%` }}
              />
            </div>
            {metrics.underflowedToZero && (
              <p className="text-xs text-[#939CAD] pt-1 leading-relaxed">
                ماشین‌حسابِ معمولی در این مقیاس از شدتِ کوچکیِ عدد مجبور می‌شود «۰» نمایش دهد؛ اما از نظر ریاضی ضربِ عددِ مثبتِ{' '}
                <span className="type-mono-num text-[#C7CDD8]">
                  ({preset.denominator - 1}/{preset.denominator})
                </span>{' '}
                در خودش هرگز دقیقاً صفر نمی‌شود.
              </p>
            )}
          </div>
        </section>
      </ProgressiveReveal>

      <ProgressiveReveal show={reachedHuge} reducedMotion={reducedMotion}>
        <DiscoveryHighlight
          tone={guess === 'never-100' ? 'correct' : 'discovery'}
          title="این همان مرزِ دنیای متناهی است"
          testId="ch3-boundary-discovery"
        >
          <p>
            در <strong>هر</strong> تعدادِ متناهی — چه هزار، چه یک میلیون و چه یک میلیارد — هنوز از نظر منطقی ممکن است تمام تلاش‌ها ناموفق باشند. خیلی نزدیکِ ۱۰۰٪ می‌شویم، اما دیوار را نمی‌شکنیم.
          </p>
        </DiscoveryHighlight>
      </ProgressiveReveal>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'یک قدم جلوتر از عددهای بزرگ'}
        variant={reachedHuge ? 'primary' : 'subtle'}
        promptText={
          <span>
            اگر هیچ عددِ متناهی‌ای دیوار را نمی‌شکند، فقط یک سؤال باقی می‌ماند...
          </span>
        }
        onContinue={() => {
          markCompleted();
          goNext();
        }}
      />
    </article>
  );
};

export default Ch3InfBoundaryScene;
