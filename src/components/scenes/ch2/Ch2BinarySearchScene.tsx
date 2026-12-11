import React, { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  buildMatchMask,
  exactBinaryPatternProbability,
  formatHonestFiniteHitPercentFa,
  generateFairBinarySequence,
} from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { findAllMatchIndices } from '../../../lib/piSearch';
import {
  ExperimentBox,
  StoryScene,
  VisualComparison,
  type ChoiceOption,
  type ComparisonRow,
} from '../../stage';

type BinaryGuess = 'yes' | 'no' | 'hard-to-tell';

interface Ch2BinarySearchState {
  prediction: BinaryGuess | null;
  pattern: string;
  length: number;
  runNumber: number;
  interactions: number;
  beat: number;
}

const LENGTH_CHOICES = [15, 30, 60, 120, 200] as const;
const PATTERN_CHOICES = ['11', '111', '101', '1111', '10110', '111111'] as const;
const COMPARE_PATTERNS = ['11', '111', '1111', '10110', '111111'] as const;

const PREDICTION_OPTIONS: readonly ChoiceOption<BinaryGuess>[] = [
  { id: 'yes', label: 'آره، احتمالاً پیدا می‌شود' },
  { id: 'no', label: 'نه، سه «1» پشت‌سرهم کم می‌آید' },
  { id: 'hard-to-tell', label: 'بستگی به طول دنباله دارد' },
];

const Ch2BinarySearchScene: React.FC<SceneComponentProps<Ch2BinarySearchState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const prediction = sceneState?.prediction ?? null;
  const pattern = sceneState?.pattern ?? '111';
  const length = sceneState?.length ?? 30;
  const runNumber = sceneState?.runNumber ?? 1;
  const interactions = sceneState?.interactions ?? 0;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const sequence = useMemo(
    () =>
      generateFairBinarySequence({
        seed: experiment.seed,
        length,
        runNumber,
        streamPrefix: 'ch2-binary-search',
      }),
    [experiment.seed, length, runNumber]
  );

  const matchIndices = useMemo(() => findAllMatchIndices(sequence, pattern), [sequence, pattern]);
  const mask = useMemo(
    () => buildMatchMask(sequence, matchIndices, pattern.length),
    [sequence, matchIndices, pattern.length]
  );
  const found = matchIndices.length > 0;

  const comparisonRows: ComparisonRow[] = useMemo(
    () =>
      COMPARE_PATTERNS.map((candidate) => {
        const prob = exactBinaryPatternProbability(candidate, length);
        const isCurrent = candidate === pattern;
        return {
          id: candidate,
          label: `الگوی ${candidate} (${formatFaNumber(candidate.length)} رقم)`,
          valueLabel: formatHonestFiniteHitPercentFa(prob, 1),
          percent: prob * 100,
          tone: isCurrent ? 'discovery' : candidate.length <= 3 ? 'active' : 'muted',
        };
      }),
    [length, pattern]
  );

  const updateExperiment = (patch: Partial<Ch2BinarySearchState>) => {
    const nextInteractions = interactions + 1;
    setSceneState({
      prediction,
      pattern,
      length,
      runNumber,
      interactions: nextInteractions,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
      ...patch,
    });
    markCompleted();
  };

  const visual = (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>
          اجرای شمارهٔ <span className="tabular-nums text-[#F4F1EA]">{formatFaNumber(runNumber)}</span>
        </span>
        <span>
          الگوی هدف:{' '}
          <span dir="ltr" className="font-mono font-semibold text-amber-300">
            {pattern}
          </span>{' '}
          در <span className="tabular-nums text-[#F4F1EA]">{formatFaNumber(length)}</span> رقم
        </span>
      </div>

      <div
        dir="ltr"
        data-testid="ch2-binary-stream"
        aria-label={`دنباله تصادفی دودویی به طول ${length}`}
        className="max-h-52 overflow-y-auto rounded-xl border border-slate-800/90 bg-[#070A12] p-3 font-mono text-sm sm:text-base leading-relaxed tabular-nums select-none flex flex-wrap gap-1"
      >
        {sequence.split('').map((bit, idx) => {
          const hit = mask[idx];
          return (
            <span
              key={idx}
              className={`inline-flex h-6 w-5 sm:h-7 sm:w-6 items-center justify-center rounded ${
                hit
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : bit === '1'
                  ? 'bg-slate-900/90 text-[#F4F1EA]'
                  : 'bg-slate-900/40 text-sky-300/90'
              }`}
            >
              {bit}
            </span>
          );
        })}
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={() => updateExperiment({ runNumber: runNumber + 1 })}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>ساخت دنبالهٔ تازه</span>
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-[#939CAD]">انتخاب الگو (از کوتاه تا بلند):</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="انتخاب الگوی دودویی">
          {PATTERN_CHOICES.map((choice) => {
            const active = pattern === choice;
            return (
              <button
                key={choice}
                type="button"
                dir="ltr"
                aria-pressed={active}
                onClick={() => updateExperiment({ pattern: choice })}
                className={`rounded-lg border px-3 py-2 font-mono text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-amber-400 bg-amber-400/18 text-amber-200 font-semibold'
                    : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-[#939CAD]">طول دنباله:</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="انتخاب طول دنباله">
          {LENGTH_CHOICES.map((len) => {
            const active = length === len;
            return (
              <button
                key={len}
                type="button"
                aria-pressed={active}
                onClick={() => updateExperiment({ length: len })}
                className={`rounded-lg border px-3.5 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                    : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500 hover:text-[#F4F1EA]'
                }`}
              >
                {formatFaNumber(len)} رقم
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const readout = found ? (
    <span>
      پیدا شد! الگوی{' '}
      <span dir="ltr" className="font-mono font-semibold text-amber-300">
        {pattern}
      </span>{' '}
      در این دنباله <strong className="text-emerald-300">{formatFaNumber(matchIndices.length)}</strong>{' '}
      بار دیده شد (اولین شروع از رقم{' '}
      <span className="tabular-nums">{formatFaNumber(matchIndices[0] + 1)}</span>).
    </span>
  ) : (
    <span>
      در این دنبالهٔ{' '}
      <span className="tabular-nums">{formatFaNumber(length)}</span> رقمی، الگوی{' '}
      <span dir="ltr" className="font-mono font-semibold text-rose-300">
        {pattern}
      </span>{' '}
      پیدا نشد — این به معنای غیرممکن بودن نیست؛ دنبالهٔ تازه بساز یا طول را بیشتر کن.
    </span>
  );

  return (
    <StoryScene
      eyebrow="فصل ۲ · دنبال یک الگو بگرد"
      question="فکر می‌کنی الگوی 111 در این دنباله پیدا می‌شود؟"
      lead="این بار به‌جای تاس، یک صفِ تصادفی از 0 و 1 می‌سازیم؛ مثل «010011010110101...»."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          prediction: prev?.prediction ?? null,
          pattern: prev?.pattern ?? '111',
          length: prev?.length ?? 30,
          runNumber: prev?.runNumber ?? 1,
          interactions: prev?.interactions ?? 0,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'حدس تو برای یک دنبالهٔ کوتاهِ ۳۰ رقمی چیست؟',
        options: PREDICTION_OPTIONS,
        selectedId: prediction,
        advanceOnSelect: false,
        onSelect: (choice) => {
          setSceneState((prev) => ({
            prediction: choice,
            pattern: prev?.pattern ?? '111',
            length: prev?.length ?? 30,
            runNumber: prev?.runNumber ?? 1,
            interactions: prev?.interactions ?? 0,
            beat: Math.max(prev?.beat ?? STORY_BEAT.PREDICT, STORY_BEAT.RESULT),
          }));
        },
        columns: 3,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="در یک دنبالهٔ تصادفی از 0 و 1 بگرد"
          prompt="مدل شبیه‌سازی: هر رقم مستقل است و شانس آمدن 0 و 1 دقیقاً برابر (۱ از ۲) است."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={found ? 'correct' : 'caution'}
          onReset={
            interactions > 0
              ? () =>
                  setSceneState({
                    prediction,
                    pattern: '111',
                    length: 30,
                    runNumber: 1,
                    interactions: 0,
                    beat: STORY_BEAT.RESULT,
                  })
              : undefined
          }
          resetLabel="حالت اول"
        />
      }
      resultHeading="کوتاه‌ها راحت‌تر، بلندها سخت‌تر"
      result={
        <div className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-5 space-y-2">
          <VisualComparison
            title={`احتمال دقیقِ دیده شدنِ الگوهای کوتاه و بلند در طول ${formatFaNumber(length)} رقم:`}
            rows={comparisonRows}
          />
          <p className="text-xs text-[#939CAD] pt-1">
            الگوهای بلندتری مثل <span dir="ltr" className="font-mono">111111</span> را امتحان کن و
            تفاوت را خودت ببین.
          </p>
        </div>
      }
      discoveryTitle="چرا بعضی الگوها دیرتر پیدا می‌شوند؟"
      discoveryTone="discovery"
      discovery={
        <p>
          الگوهای کوتاه مثل <span dir="ltr" className="font-mono text-[#F4F1EA]">11</span> یا{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">111</span> خیلی زود سر و کله‌شان پیدا
          می‌شود، اما هرچه الگو بلندتر باشد، شانسِ جور شدنِ همهٔ رقم‌هایش کنار هم کوچک‌تر است. پیدا
          نشدن در یک نمونهٔ محدود هم هیچ‌وقت به معنای غیرممکن بودن نیست.
        </p>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'ببینیم طولانی‌تر کردن چه می‌کند'}
      reducedMotion={reducedMotion}
      testId="scene-ch2-binary-search"
    />
  );
};

export default Ch2BinarySearchScene;
