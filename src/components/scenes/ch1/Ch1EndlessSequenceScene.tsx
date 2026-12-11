import React from 'react';
import { Plus } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { buildConstantOnes } from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ChoiceGroup,
  ExperimentBox,
  ScenePrompt,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type EndlessGuess = 'yes' | 'no' | 'unsure';

interface Ch1EndlessState {
  visibleCount: number;
  lastAddedCount: number;
  extensions: number;
  guess: EndlessGuess | null;
  beat: number;
}

const INITIAL_COUNT = 18;
const MAX_COUNT = 418;
const ADD_STEPS = [10, 50, 100] as const;

const GUESS_OPTIONS: readonly ChoiceOption<EndlessGuess>[] = [
  {
    id: 'yes',
    label: 'آره، بالاخره هر عددی پیدا می‌شود',
  },
  {
    id: 'no',
    label: 'نه، همه‌چیز در آن پیدا نمی‌شود',
  },
  {
    id: 'unsure',
    label: 'مطمئن نیستم، باید امتحان کنیم',
  },
];

const GUESS_LABELS: Record<EndlessGuess, string> = {
  yes: '«آره، بالاخره هر عددی پیدا می‌شود»',
  no: '«نه، همه‌چیز در آن پیدا نمی‌شود»',
  unsure: '«مطمئن نیستم، باید امتحان کنیم»',
};

const Ch1EndlessSequenceScene: React.FC<SceneComponentProps<Ch1EndlessState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  resetSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const visibleCount = sceneState?.visibleCount ?? INITIAL_COUNT;
  const lastAddedCount = sceneState?.lastAddedCount ?? 0;
  const extensions = sceneState?.extensions ?? 0;
  const guess = sceneState?.guess ?? null;
  const beat = sceneState?.beat ?? STORY_BEAT.EXPERIMENT;

  const digits = buildConstantOnes(visibleCount);
  const freshStartIndex = Math.max(0, visibleCount - lastAddedCount);
  const isAtWindowCap = visibleCount >= MAX_COUNT;

  const handleExtend = (amount: number) => {
    const nextCount = Math.min(MAX_COUNT, visibleCount + amount);
    const added = Math.max(0, nextCount - visibleCount);
    setSceneState({
      visibleCount: nextCount,
      lastAddedCount: added,
      extensions: extensions + 1,
      guess,
      beat: Math.max(beat, STORY_BEAT.RESULT),
    });
  };

  const handleSelectGuess = (nextGuess: EndlessGuess) => {
    setSceneState({
      visibleCount,
      lastAddedCount,
      extensions,
      guess: nextGuess,
      beat: Math.max(beat, STORY_BEAT.DISCOVERY),
    });
    markCompleted();
  };

  const handleReset = () => {
    resetSceneState();
  };

  const visual = (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs text-[#939CAD]">
        <span>شروع یک دنبالهٔ بسیار ساده</span>
        <span className="tabular-nums text-[#F4F1EA]">
          <strong className="font-semibold text-sky-300">{formatFaNumber(visibleCount)}</strong>{' '}
          رقمِ نمایش‌داده‌شده (و هنوز ادامه دارد)
        </span>
      </div>

      <div
        dir="ltr"
        data-testid="ch1-ones-stream"
        aria-label={`دنباله شامل ${visibleCount} رقم یک پشت‌سرهم که تا بی‌نهایت ادامه دارد`}
        className="max-h-56 overflow-y-auto rounded-xl border border-slate-800/90 bg-[#070A12] px-4 py-4 font-mono text-lg sm:text-2xl leading-relaxed tracking-[0.22em] break-all select-none tabular-nums"
      >
        <span className="text-[#F4F1EA]">{digits.slice(0, freshStartIndex)}</span>
        {lastAddedCount > 0 && (
          <span
            className={`text-amber-300 ${
              reducedMotion ? '' : 'transition-colors duration-500'
            }`}
          >
            {digits.slice(freshStartIndex)}
          </span>
        )}
        <span className="text-sky-400/90 tracking-normal ml-1 font-semibold" aria-hidden="true">
          ...
        </span>
      </div>

      <p className="text-xs text-[#939CAD]">
        {isAtWindowCap
          ? 'صفحهٔ ما پر شد، اما خودِ دنباله هرگز تمام نمی‌شود — بعد از هر «1»، باز هم یک «1» دیگر هست.'
          : 'سه‌نقطه در انتها یعنی می‌توانی هرچقدر دوست داری جلوتر بروی و هرگز به آخرین رقم نرسی.'}
      </p>
    </div>
  );

  const controls = (
    <div className="flex flex-wrap items-center gap-2.5">
      {ADD_STEPS.map((amount) => (
        <button
          key={amount}
          type="button"
          onClick={() => handleExtend(amount)}
          disabled={isAtWindowCap}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/10 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-sky-300 hover:bg-sky-500/20 transition-colors min-h-[44px] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Plus className="h-4 w-4 text-sky-300" aria-hidden="true" />
          <span>{formatFaNumber(amount)} رقم دیگر ببین</span>
        </button>
      ))}
    </div>
  );

  const readout =
    extensions === 0
      ? 'روی یکی از دکمه‌ها بزن تا ادامهٔ دنباله باز شود.'
      : isAtWindowCap
      ? `الان ${formatFaNumber(visibleCount)} رقمِ «1» روی صفحه است و در ذهن ما تا بی‌نهایت ادامه دارد.`
      : `${formatFaNumber(lastAddedCount)} رقمِ تازه باز شد — تا اینجا ${formatFaNumber(
          visibleCount
        )} رقم دیده‌ایم و هنوز هیچ پایانی در کار نیست.`;

  return (
    <StoryScene
      eyebrow="فصل ۱ · یک دنبالهٔ بی‌پایان"
      question="این دنباله تا کجا ادامه دارد؟"
      lead="این ردیفِ ساده هرگز متوقف نمی‌شود. هر بار که جلوتر بروی، رقم بعدی آماده است."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          visibleCount: prev?.visibleCount ?? INITIAL_COUNT,
          lastAddedCount: prev?.lastAddedCount ?? 0,
          extensions: prev?.extensions ?? 0,
          guess: prev?.guess ?? null,
          beat: nextBeat,
        }))
      }
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="ادامهٔ دنباله را باز کن"
          prompt="با هر کلیک، بخش تازه‌ای از همین صفِ بی‌پایان را می‌بینی."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={extensions > 0 ? 'active' : 'neutral'}
          onReset={extensions > 0 ? handleReset : undefined}
          resetLabel="از اول"
        />
      }
      resultHeading={null}
      result={
        <div className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-4 sm:p-6 space-y-4">
          <div className="space-y-1">
            <ScenePrompt>
              آیا چون این دنباله بی‌نهایت است، می‌توانیم هر عددی را در آن پیدا کنیم؟
            </ScenePrompt>
            <p className="text-xs sm:text-sm text-[#939CAD]">
              فقط حدس خودت را انتخاب کن؛ جواب را همین الان لو نمی‌دهیم.
            </p>
          </div>
          <ChoiceGroup
            label="آیا می‌توانیم هر عددی را در این دنبالهٔ بی‌نهایت پیدا کنیم؟"
            options={GUESS_OPTIONS}
            selectedId={guess}
            onSelect={handleSelectGuess}
            columns={3}
          />
        </div>
      }
      discoveryTitle="حدست ثبت شد"
      discoveryTone="active"
      discovery={
        guess ? (
          <p>
            انتخاب تو: <strong className="text-[#F4F1EA]">{GUESS_LABELS[guess]}</strong>. فعلاً
            داوری نمی‌کنیم — در صفحهٔ بعد این دنباله را کنار یک دنبالهٔ بی‌پایانِ دیگر می‌گذاریم تا
            خودت با جست‌وجو امتحانش کنی.
          </p>
        ) : undefined
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'بریم امتحانش کنیم'}
      reducedMotion={reducedMotion}
      testId="scene-ch1-endless-sequence"
    />
  );
};

export default Ch1EndlessSequenceScene;
