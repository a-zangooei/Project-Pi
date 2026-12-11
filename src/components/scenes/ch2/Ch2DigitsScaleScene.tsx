import React, { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { sanitizeStreamPattern } from '../../../lib/infinityLab';
import {
  buildSmoothLogProbabilityCurve,
  runSeededSimulations,
} from '../../../lib/probability';
import {
  formatFaNumber,
  formatPercentFa,
  formatScientificProbability,
} from '../../../lib/persianFormat';
import type { SceneComponentProps } from '../../../experience/types';
import { DigitHighlighter } from '../../DigitHighlighter';
import {
  InstructionHint,
  NarrativeText,
  OptionalDeepDive,
  SceneTitle,
  ScientificBoundaryNote,
} from '../../stage/NarrativeBlock';
import {
  DiscoveryHighlight,
  SceneContinue,
  VisualComparison,
} from '../../stage/InteractionPrimitives';

interface Ch2ScaleState {
  selectedSampleIdx: number;
  hasAdjusted: boolean;
}

const DIGIT_PRESETS = [
  { label: '123', hint: '۳ رقمی' },
  { label: '777', hint: 'سه‌تایی مشابه' },
  { label: '2026', hint: '۴ رقمی' },
] as const;

const LENGTH_PRESETS = [20, 100, 1000, 5000] as const;

const Ch2DigitsScaleScene: React.FC<SceneComponentProps<Ch2ScaleState>> = ({
  sceneMeta,
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
}) => {
  const { sequenceLength, simulations, runNumber } = experiment.probConfig;
  const rawPattern = experiment.activeDigitPattern ?? '123';

  const activePattern = useMemo(() => {
    const raw = sanitizeStreamPattern(rawPattern, 6);
    return raw.length >= 1 ? raw : '123';
  }, [rawPattern]);

  const selectedSampleIdx = sceneState?.selectedSampleIdx ?? 0;
  const hasAdjusted = sceneState?.hasAdjusted ?? false;

  const simulation = useMemo(
    () =>
      runSeededSimulations({
        seed: experiment.seed,
        pattern: activePattern,
        sequenceLength,
        numSimulations: simulations,
        runNumber,
        streamName: 'probability-lab',
        maxInspectableSamples: 6,
      }),
    [experiment.seed, activePattern, sequenceLength, simulations, runNumber]
  );

  const curvePoints = useMemo(
    () =>
      buildSmoothLogProbabilityCurve(activePattern, 10, 10000, 44, [
        sequenceLength,
      ]),
    [activePattern, sequenceLength]
  );

  const summary = simulation.probabilitySummary;
  const selectedSample =
    simulation.samples[
      Math.min(selectedSampleIdx, Math.max(0, simulation.samples.length - 1))
    ];

  const updatePattern = (val: string) => {
    const cleaned = sanitizeStreamPattern(val, 6);
    experimentActions.setActiveDigitPattern(cleaned);
    markCompleted();
    setSceneState({
      selectedSampleIdx: 0,
      hasAdjusted: true,
    });
  };

  const updateLength = (nextLen: number) => {
    markCompleted();
    setSceneState((prev) => ({
      selectedSampleIdx: prev?.selectedSampleIdx ?? 0,
      hasAdjusted: true,
    }));
    experimentActions.setProbConfig({
      patternLength: activePattern.length,
      sequenceLength: nextLen,
      simulations,
      runNumber,
    });
  };

  const triggerFreshRun = () => {
    markCompleted();
    setSceneState({ selectedSampleIdx: 0, hasAdjusted: true });
    experimentActions.setProbConfig({
      patternLength: activePattern.length,
      sequenceLength,
      simulations,
      runNumber: runNumber + 1,
    });
  };

  // Build SVG coordinates for log-scale curve (10..10000 -> x: 36..576, y: 152..18)
  const svgWidth = 600;
  const svgHeight = 185;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const toX = (len: number) => {
    const clamped = Math.max(10, Math.min(10000, len));
    const ratio = (Math.log10(clamped) - 1) / 3; // log10(10)=1, log10(10000)=4
    return padLeft + ratio * plotW;
  };
  const toY = (prob: number) => {
    const clamped = Math.max(0, Math.min(1, prob));
    return padTop + (1 - clamped) * plotH;
  };

  const pathD = curvePoints
    .map((pt, idx) => {
      const x = toX(pt.sequenceLength).toFixed(1);
      const y = toY(pt.exactProbability).toFixed(1);
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const activeX = toX(sequenceLength);
  const activeY = toY(summary.exactSequenceProbability);
  const observedY = toY(simulation.observedFrequency);

  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <SceneTitle eyebrow="بخش ۳ · اثر طول دنباله و تکرار">
          طول دنباله را عوض کن و صعودِ احتمال را ببین
        </SceneTitle>
        <NarrativeText>
          در هر نوبت،{' '}
          <strong className="text-[#F4F1EA]">{formatFaNumber(simulations)} رشته تصادفی مستقل</strong>{' '}
          می‌سازیم و می‌شماریم چند تای آن‌ها الگوی{' '}
          <span className="type-mono-num text-amber-300 font-semibold">{activePattern}</span>{' '}
          را در خودشان دارند.
        </NarrativeText>
      </header>

      {/* Main Interactive Lab Surface */}
      <section
        aria-label="آزمایشگاه طول دنباله و شبیه‌سازی ارقام"
        className="rounded-2xl stage-well p-4 sm:p-6 space-y-6"
      >
        {/* Pattern + Sequence Length Controls */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#939CAD]">الگو:</span>
              {DIGIT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updatePattern(preset.label)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs min-h-[38px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    activePattern === preset.label
                      ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  <span dir="ltr" className="type-mono-num font-bold text-sky-300">
                    {preset.label}
                  </span>
                </button>
              ))}
              <input
                aria-label="الگوی عددی ۱ تا ۶ رقمی"
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={6}
                value={rawPattern}
                onChange={(e) => updatePattern(e.target.value)}
                placeholder="دلخواه"
                className="w-24 rounded-lg border border-slate-700 bg-[#0A0E17] px-2.5 py-1.5 text-xs sm:text-sm font-mono text-amber-300 min-h-[38px] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>

            <button
              type="button"
              onClick={triggerFreshRun}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/14 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/24 min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>سری تازه (نوبت {formatFaNumber(runNumber)})</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <label htmlFor="ch2-seq-length-slider" className="font-medium text-[#F4F1EA]">
                طول هر رشته تصادفی:
              </label>
              <span className="font-bold text-sky-300 tabular-nums">
                {formatFaNumber(sequenceLength)} رقم ({formatFaNumber(summary.possibleStartPositions)} پنجره لغزان)
              </span>
            </div>

            <input
              id="ch2-seq-length-slider"
              aria-label="طول دنباله ارقام"
              type="range"
              dir="ltr"
              min={10}
              max={10000}
              step={10}
              value={sequenceLength}
              onChange={(e) => updateLength(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />

            <div className="flex flex-wrap gap-2 pt-1">
              {LENGTH_PRESETS.map((lenOpt) => (
                <button
                  key={lenOpt}
                  type="button"
                  onClick={() => updateLength(lenOpt)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium min-h-[38px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    sequenceLength === lenOpt
                      ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                  }`}
                >
                  {formatFaNumber(lenOpt)} رقم
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Log-Scale Growth Curve + Observed Dot */}
        <div className="rounded-xl bg-[#0A0E17] border border-slate-800/80 p-3 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#C7CDD8]">
              منحنی رشد احتمال برای الگوی <span className="type-mono-num text-amber-300 font-semibold">{activePattern}</span>
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <span className="h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />
                <span>مدل دقیق: {formatPercentFa(summary.exactSequenceProbability, 1)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>مشاهده‌شده: {formatPercentFa(simulation.observedFrequency, 1)}</span>
              </span>
            </div>
          </div>

          <div dir="ltr" className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label={`منحنی احتمال برای طول دنباله از ۱۰ تا ۱۰٬۰۰۰ رقم`}
              className="w-full h-auto"
            >
              {/* Grid lines at 0%, 50%, 100% */}
              {[0, 0.5, 1].map((tick) => {
                const y = toY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="rgba(148,163,184,0.14)"
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#939CAD"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* Log-spaced X axis labels */}
              {[10, 100, 1000, 10000].map((tickLen) => {
                const x = toX(tickLen);
                return (
                  <g key={tickLen}>
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={svgHeight - padBottom}
                      stroke="rgba(148,163,184,0.10)"
                    />
                    <text
                      x={x}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      fill="#939CAD"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tickLen}
                    </text>
                  </g>
                );
              })}

              {/* Exact curve */}
              <path
                d={pathD}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Vertical guide for active sequenceLength */}
              <line
                x1={activeX}
                y1={padTop}
                x2={activeX}
                y2={svgHeight - padBottom}
                stroke="rgba(56,189,248,0.45)"
                strokeDasharray="3 3"
              />

              {/* Exact model dot */}
              <circle
                cx={activeX}
                cy={activeY}
                r="5.5"
                fill="#38BDF8"
                stroke="#0A0E17"
                strokeWidth="2"
              />

              {/* Observed simulation marker at active sequenceLength */}
              <circle
                cx={activeX}
                cy={observedY}
                r="5"
                fill="#34D399"
                stroke="#0A0E17"
                strokeWidth="2"
              />
            </svg>
          </div>
          <InstructionHint>
            نقطه آبی احتمالِ دقیق ریاضی را نشان می‌دهد و نقطه سبز نتیجه واقعی همین {formatFaNumber(simulation.numSimulations)} شبیه‌سازی را.
          </InstructionHint>
        </div>

        {/* Comparison Bars */}
        <div className="rounded-xl stage-surface p-4 space-y-3">
          <VisualComparison
            rows={[
              {
                id: 'single-pos',
                label: 'فقط ۱ جایگاه ثابت',
                valueLabel: formatScientificProbability(summary.singlePositionProbability),
                percent: summary.singlePositionProbability * 100,
                tone: 'muted',
              },
              {
                id: 'observed-sim',
                label: `مشاهده‌شده در ${formatFaNumber(simulation.numSimulations)} رشته (${formatFaNumber(simulation.successCount)} رشته موفق)`,
                valueLabel: formatPercentFa(simulation.observedFrequency, 1),
                percent: simulation.observedFrequency * 100,
                tone: 'correct',
              },
              {
                id: 'exact-markov',
                label: `احتمال نظری دقیق در ${formatFaNumber(sequenceLength)} رقم`,
                valueLabel: formatPercentFa(summary.exactSequenceProbability, 1),
                percent: summary.exactSequenceProbability * 100,
                tone: 'active',
              },
            ]}
          />
        </div>

        {/* Sample Inspector */}
        <div className="space-y-3 border-t border-slate-800/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#C7CDD8]">
              نمونه‌های واقعیِ تولیدشده را از نزدیک ببین:
            </span>
            <span className="text-[#939CAD] tabular-nums">
              مجموع کل پیداشدن‌ها در همه نمونه‌ها: {formatFaNumber(simulation.totalOccurrencesAcrossTrials)} بار
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {simulation.samples.map((sample, idx) => (
              <button
                key={sample.trialIndex}
                type="button"
                onClick={() => {
                  markCompleted();
                  setSceneState({ selectedSampleIdx: idx, hasAdjusted: true });
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs min-h-[36px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  selectedSampleIdx === idx
                    ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                    : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                نمونه {formatFaNumber(sample.trialIndex)} (
                {sample.found ? `${formatFaNumber(sample.matchIndices.length)} بار` : 'نیامد'})
              </button>
            ))}
          </div>

          {selectedSample && (
            <DigitHighlighter
              digits={selectedSample.digits}
              pattern={activePattern}
              matchIndices={selectedSample.matchIndices}
              maxDisplayChars={420}
            />
          )}
        </div>
      </section>

      <OptionalDeepDive label="تعداد شبیه‌سازی‌ها و پشت‌صحنه ریاضی">
        <p>
          در یک جایگاه ثابت، شانس دیدن <span className="type-mono-num text-amber-300">{activePattern}</span> برابر{' '}
          <strong className="text-[#F4F1EA]">
            {formatScientificProbability(summary.singlePositionProbability)}
          </strong>{' '}
          است. در یک دنباله {formatFaNumber(sequenceLength)} رقمی،{' '}
          <strong className="text-[#F4F1EA]">{formatFaNumber(summary.possibleStartPositions)}</strong>{' '}
          جایگاه شروعِ لغزان داریم و احتمال دقیقِ زنجیره مارکوف به{' '}
          <strong className="text-sky-300">{formatPercentFa(summary.exactSequenceProbability, 2)}</strong>{' '}
          می‌رسد.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="text-[#939CAD]">تعداد رشته‌های شبیه‌سازی (M):</span>
          {[50, 100, 300, 500].map((mOpt) => (
            <button
              key={mOpt}
              type="button"
              onClick={() => {
                markCompleted();
                experimentActions.setProbConfig({
                  patternLength: activePattern.length,
                  sequenceLength,
                  simulations: mOpt,
                  runNumber,
                });
              }}
              className={`rounded-md border px-3 py-1.5 text-xs min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                simulations === mOpt
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA]'
                  : 'border-slate-800 bg-[#0A0E17] text-[#C7CDD8]'
              }`}
            >
              {formatFaNumber(mOpt)} رشته
            </button>
          ))}
        </div>
      </OptionalDeepDive>

      {hasAdjusted && summary.exactSequenceProbability > 0.9 && (
        <DiscoveryHighlight tone="correct" title="مشاهده مهم">
          <p>
            وقتی دنباله خیلی طولانی می‌شود، احتمال ظاهر شدن یک الگوی کوتاه مثل{' '}
            <span className="type-mono-num text-amber-300">{activePattern}</span> به بالای ۹۰٪ می‌رسد — اما حتی در ۱۰٬۰۰۰ رقم هم هرگز دقیقاً ۱۰۰٪ نیست.
          </p>
        </DiscoveryHighlight>
      )}

      <ScientificBoundaryNote title="مدل نظری در برابر مشاهده محدود">
        <p>
          نتیجه شبیه‌سازی‌ها (نقطه سبز) همیشه کمی دور و برِ احتمال نظری (منحنی آبی) نوسان می‌کند؛ هرچه تعداد رشته‌ها (<span className="type-mono-num">M</span>) را بیشتر کنی، این نوسان کمتر می‌شود.
        </p>
      </ScientificBoundaryNote>

      <SceneContinue
        label={sceneMeta.continueLabel ?? 'یک معمای غافلگیرکننده'}
        variant="primary"
        promptText={
          <span>
            یک سوالِ عجیب پیش از جمع‌بندی: آیا همه الگوهای ۳ رقمی — مثل{' '}
            <span className="type-mono-num text-sky-300">123</span> و{' '}
            <span className="type-mono-num text-amber-300">111</span> — شانس یکسانی دارند؟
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

export default Ch2DigitsScaleScene;
