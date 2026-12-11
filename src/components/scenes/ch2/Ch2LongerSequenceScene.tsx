import React, { useMemo } from 'react';
import { FlaskConical } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  buildBinaryLengthCurve,
  exactBinaryPatternProbability,
  formatHonestFiniteHitPercentFa,
  runBinaryPatternTrials,
} from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ExperimentBox, StoryScene, type ChoiceOption } from '../../stage';

type CurveGuess = 'flat' | 'climbs-near-100' | 'instant-100';

interface Ch2LongerState {
  prediction: CurveGuess | null;
  pattern: string;
  length: number;
  trialRun: number;
  movedLength: boolean;
  beat: number;
}

const MIN_LEN = 4;
const MAX_LEN = 160;
const QUICK_LENGTHS = [8, 20, 40, 80, 160] as const;
const FIXED_PATTERNS = ['11', '111', '1011', '1111'] as const;
const BATCH_SIZE = 20;

const CURVE_LENGTHS: readonly number[] = Array.from(
  { length: (MAX_LEN - MIN_LEN) / 4 + 1 },
  (_, i) => MIN_LEN + i * 4
);

const PREDICTION_OPTIONS: readonly ChoiceOption<CurveGuess>[] = [
  { id: 'flat', label: 'ثابت می‌ماند' },
  { id: 'climbs-near-100', label: 'بالا می‌رود و به ۱۰۰٪ نزدیک می‌شود' },
  { id: 'instant-100', label: 'خیلی سریع دقیقاً ۱۰۰٪ و قطعی می‌شود' },
];

// Clean responsive SVG chart coordinate system
const SVG_W = 560;
const SVG_H = 220;
const PAD_L = 48;
const PAD_R = 18;
const PAD_T = 22;
const PAD_B = 34;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function mapX(length: number): number {
  return PAD_L + ((length - MIN_LEN) / (MAX_LEN - MIN_LEN)) * PLOT_W;
}

function mapY(probability: number): number {
  return PAD_T + (1 - probability) * PLOT_H;
}

const Ch2LongerSequenceScene: React.FC<SceneComponentProps<Ch2LongerState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
}) => {
  const prediction = sceneState?.prediction ?? null;
  const pattern = sceneState?.pattern ?? '111';
  const length = sceneState?.length ?? 12;
  const trialRun = sceneState?.trialRun ?? 0;
  const movedLength = sceneState?.movedLength ?? false;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const curvePoints = useMemo(() => buildBinaryLengthCurve(pattern, CURVE_LENGTHS), [pattern]);
  const activeProb = useMemo(
    () => exactBinaryPatternProbability(pattern, length),
    [pattern, length]
  );

  const linePath = useMemo(
    () =>
      curvePoints
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(pt.length).toFixed(1)} ${mapY(pt.probability).toFixed(1)}`)
        .join(' '),
    [curvePoints]
  );

  const areaPath = useMemo(() => {
    const startX = mapX(MIN_LEN).toFixed(1);
    const endX = mapX(MAX_LEN).toFixed(1);
    const baseY = (PAD_T + PLOT_H).toFixed(1);
    return `${linePath} L ${endX} ${baseY} L ${startX} ${baseY} Z`;
  }, [linePath]);

  const batchResult = useMemo(() => {
    if (trialRun === 0) return null;
    return runBinaryPatternTrials({
      seed: experiment.seed,
      pattern,
      sequenceLength: length,
      numTrials: BATCH_SIZE,
      runNumber: trialRun,
    });
  }, [experiment.seed, length, pattern, trialRun]);

  const activeX = mapX(length);
  const activeY = mapY(activeProb);

  const handleLengthChange = (nextLength: number) => {
    const clamped = Math.max(MIN_LEN, Math.min(MAX_LEN, Math.round(nextLength)));
    setSceneState({
      prediction,
      pattern,
      length: clamped,
      trialRun: 0,
      movedLength: true,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
    });
    markCompleted();
  };

  const handlePatternChange = (nextPattern: string) => {
    setSceneState({
      prediction,
      pattern: nextPattern,
      length,
      trialRun: 0,
      movedLength: true,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
    });
    markCompleted();
  };

  const handleRunBatch = () => {
    setSceneState({
      prediction,
      pattern,
      length,
      trialRun: trialRun + 1,
      movedLength: true,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
    });
    markCompleted();
  };

  const visual = (
    <div className="space-y-3 rounded-xl border border-slate-800/85 bg-[#070A12] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs sm:text-sm text-[#C7CDD8]">
          الگوی ثابت:{' '}
          <strong dir="ltr" className="font-mono text-amber-300">
            {pattern}
          </strong>{' '}
          · طول: <strong className="text-[#F4F1EA] tabular-nums">{formatFaNumber(length)}</strong> رقم
        </span>
        <span
          data-testid="ch2-curve-prob"
          className="text-base sm:text-lg font-bold text-amber-300 tabular-nums"
        >
          {formatHonestFiniteHitPercentFa(activeProb, 1)}
        </span>
      </div>

      <svg
        direction="ltr"
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        role="img"
        aria-label={`منحنی احتمال دقیق پیدا شدن الگوی ${pattern}؛ در طول ${length} رقم احتمال برابر ${formatHonestFiniteHitPercentFa(
          activeProb,
          1
        )} است.`}
        className="w-full h-auto overflow-visible"
      >
        <defs>
          <linearGradient id="ch2CurveArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = mapY(tick);
          const isCeiling = tick === 1;
          return (
            <g key={tick}>
              <line
                x1={PAD_L}
                y1={y}
                x2={SVG_W - PAD_R}
                y2={y}
                stroke={isCeiling ? '#FBBF24' : '#1E293B'}
                strokeOpacity={isCeiling ? 0.45 : 0.85}
                strokeDasharray={isCeiling ? '5 4' : undefined}
                strokeWidth="1"
              />
              <text
                x={PAD_L - 8}
                y={y + 4}
                textAnchor="end"
                fill={isCeiling ? '#FDE68A' : '#939CAD'}
                fontSize="11"
                className="font-sans"
              >
                {formatFaNumber(tick * 100)}٪
              </text>
            </g>
          );
        })}

        {/* Vertical axis ticks */}
        {[4, 40, 80, 120, 160].map((tickLen) => {
          const x = mapX(tickLen);
          return (
            <text
              key={tickLen}
              x={x}
              y={SVG_H - 10}
              textAnchor="middle"
              fill="#939CAD"
              fontSize="11"
              className="font-sans"
            >
              {formatFaNumber(tickLen)}
            </text>
          );
        })}

        {/* Area fill & exact Markov probability line */}
        <path d={areaPath} fill="url(#ch2CurveArea)" />
        <path d={linePath} fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />

        {/* Active length guide & marker */}
        <line
          x1={activeX}
          y1={activeY}
          x2={activeX}
          y2={PAD_T + PLOT_H}
          stroke="#FBBF24"
          strokeOpacity="0.55"
          strokeDasharray="3 3"
          strokeWidth="1.5"
        />
        <circle cx={activeX} cy={activeY} r="9" fill="#FBBF24" fillOpacity="0.22" />
        <circle cx={activeX} cy={activeY} r="5.2" fill="#FBBF24" stroke="#070A12" strokeWidth="2" />
      </svg>

      <div className="flex items-center justify-between text-[11px] text-[#939CAD]">
        <span>محور افقی: طول دنبالهٔ تصادفی (تعداد رقم‌های 0 و 1)</span>
        <span className="text-amber-200/85">خط‌چین: مرز ۱۰۰٪</span>
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <label htmlFor="ch2-length-slider" className="font-medium text-[#F4F1EA]">
            طول دنباله را بکش و بیشتر کن
          </label>
          <span className="tabular-nums text-sky-300 font-semibold">
            {formatFaNumber(length)} رقم
          </span>
        </div>
        <input
          id="ch2-length-slider"
          type="range"
          dir="ltr"
          min={MIN_LEN}
          max={MAX_LEN}
          step={2}
          value={length}
          onChange={(e) => handleLengthChange(Number(e.target.value))}
          className="w-full accent-sky-400 h-2 cursor-pointer"
        />
        <div dir="ltr" className="flex flex-wrap justify-between gap-2">
          {QUICK_LENGTHS.map((preset) => (
            <button
              key={preset}
              type="button"
              dir="rtl"
              aria-pressed={length === preset}
              onClick={() => handleLengthChange(preset)}
              className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                length === preset
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {formatFaNumber(preset)} رقم
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="تعویض الگوی ثابت">
          <span className="text-xs text-[#939CAD]">الگو:</span>
          {FIXED_PATTERNS.map((choice) => (
            <button
              key={choice}
              type="button"
              dir="ltr"
              aria-pressed={pattern === choice}
              onClick={() => handlePatternChange(choice)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                pattern === choice
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-semibold'
                  : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
              }`}
            >
              {choice}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRunBatch}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0B101D] px-4 py-2 text-xs sm:text-sm font-medium text-[#F4F1EA] hover:border-sky-400/60 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <FlaskConical className="h-4 w-4 text-sky-300" aria-hidden="true" />
          <span>{formatFaNumber(BATCH_SIZE)} آزمایش در همین طول</span>
        </button>
      </div>
    </div>
  );

  const readout = batchResult ? (
    <span>
      در این <strong className="text-[#F4F1EA]">{formatFaNumber(batchResult.numTrials)}</strong>{' '}
      دنبالهٔ تصادفیِ <span className="tabular-nums">{formatFaNumber(length)}</span> رقمی، الگوی{' '}
      <span dir="ltr" className="font-mono text-amber-300">{pattern}</span> در{' '}
      <strong className="text-emerald-300">{formatFaNumber(batchResult.hits)} از {formatFaNumber(batchResult.numTrials)}</strong>{' '}
      مورد پیدا شد؛ احتمال دقیقِ مدل:{' '}
      <strong className="text-sky-300">
        {formatHonestFiniteHitPercentFa(batchResult.exactProbability, 1)}
      </strong>
      .
    </span>
  ) : movedLength ? (
    <span>
      در طول <strong className="text-[#F4F1EA]">{formatFaNumber(length)}</strong> رقم، احتمال دقیقِ
      پیدا شدن <span dir="ltr" className="font-mono text-amber-300">{pattern}</span> برابر است با{' '}
      <strong className="text-amber-300">{formatHonestFiniteHitPercentFa(activeProb, 1)}</strong>.
    </span>
  ) : (
    'لغزنده را جلو ببر یا روی طول‌های بزرگ‌تر بزن تا بالا رفتنِ شانس را ببینی.'
  );

  return (
    <StoryScene
      eyebrow="فصل ۲ · طولانی‌تر شدن دنباله"
      question="وقتی دنباله را طولانی‌تر کنیم، چه عوض می‌شود؟"
      lead="الگو را ثابت نگه می‌داریم و فقط به دنبالهٔ تصادفیِ 0 و 1 اجازه می‌دهیم بلندتر شود."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          prediction: prev?.prediction ?? null,
          pattern: prev?.pattern ?? '111',
          length: prev?.length ?? 12,
          trialRun: prev?.trialRun ?? 0,
          movedLength: prev?.movedLength ?? false,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'با طولانی‌تر شدن دنباله، شانس پیدا شدن الگو چه تغییری می‌کند؟',
        options: PREDICTION_OPTIONS,
        selectedId: prediction,
        advanceOnSelect: false,
        onSelect: (choice) => {
          setSceneState((prev) => ({
            prediction: choice,
            pattern: prev?.pattern ?? '111',
            length: prev?.length ?? 12,
            trialRun: prev?.trialRun ?? 0,
            movedLength: prev?.movedLength ?? false,
            beat: Math.max(prev?.beat ?? STORY_BEAT.PREDICT, STORY_BEAT.EXPERIMENT),
          }));
        },
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="رشدِ شانس را روی منحنی ببین"
          prompt="هر نقطه روی منحنی، احتمال دقیق مدل تصادفی دودویی (شانس برابر 0 و 1) را نشان می‌دهد."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={batchResult ? 'correct' : movedLength ? 'active' : 'neutral'}
          onReset={
            movedLength
              ? () =>
                  setSceneState({
                    prediction,
                    pattern: '111',
                    length: 12,
                    trialRun: 0,
                    movedLength: false,
                    beat: STORY_BEAT.EXPERIMENT,
                  })
              : undefined
          }
          resetLabel="بازنشانی"
        />
      }
      result={null}
      discoveryTitle="نزدیک به ۱۰۰٪، اما هرگز قطعی نیست"
      discoveryTone="discovery"
      discovery={
        <p>
          الگو عوض نشده و شانسِ هر رقم هم همان ۱ از ۲ است؛ اما طولِ بیشتر یعنی{' '}
          <strong className="text-[#F4F1EA]">فرصت‌های بیشتر</strong>. منحنی به‌سمت ۱۰۰٪ بالا می‌رود،
          ولی در هیچ طول محدودی دقیقاً به خطِ ۱۰۰٪ نمی‌رسد.
        </p>
      }
      deepDive={
        <div className="space-y-2 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <p>
            <strong className="text-[#F4F1EA]">محاسبهٔ دقیق با هم‌پوشانی:</strong> اعداد روی این
            منحنی حدسی نیستند؛ با دنبال کردنِ حالت‌های پیشوندیِ الگو در مدل مستقلِ{' '}
            <span dir="ltr" className="font-mono text-sky-300">P(0) = P(1) = 1/2</span> محاسبه
            شده‌اند، بنابراین هم‌پوشانی‌ها (مثلاً دو «111» در «1111») دقیق لحاظ می‌شوند.
          </p>
          <p className="text-[#939CAD]">
            وقتی دکمهٔ «۲۰ آزمایش» را می‌زنی، عدد مشاهده‌شده ممکن است کمی کمتر یا بیشتر از منحنی
            باشد؛ این نوسانِ طبیعی نمونهٔ محدود است.
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'اگر هیچ‌وقت متوقف نشود چه؟'}
      testId="scene-ch2-longer-sequence"
    />
  );
};

export default Ch2LongerSequenceScene;
