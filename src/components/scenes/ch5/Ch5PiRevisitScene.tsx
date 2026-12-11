import React, { useMemo } from 'react';
import { ArrowLeft, Plus, RotateCcw } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import { DEFAULT_PI_QUERY } from '../../../experience/flowEngine';
import { usePiDigits } from '../../../data/usePiDigits';
import { PI_OPENING_DIGITS } from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  ExperimentBox,
  StoryScene,
  type ChoiceOption,
} from '../../stage';

type RevisitGuess = 'fixed-rule' | 'same-as-random' | 'repeats-eventually';

interface Ch5RevisitState {
  guess: RevisitGuess | null;
  revealedDigits: number;
  beat: number;
}

const GUESS_OPTIONS: readonly ChoiceOption<RevisitGuess>[] = [
  {
    id: 'fixed-rule',
    label: 'ارقام π ثابت و مشخص‌اند و با شانس و قرعه‌کشی ساخته نمی‌شوند',
  },
  {
    id: 'same-as-random',
    label: 'هیچ فرقی ندارند؛ ارقام π هم هر بار تصادفی تولید می‌شوند',
  },
  {
    id: 'repeats-eventually',
    label: 'اگر بیشتر جلو برویم، ارقام π از یک جا به بعد تکراری می‌شوند',
  },
];

const REVEAL_STEPS = [20, 60, 180, 500, 1000] as const;

const Ch5PiRevisitScene: React.FC<SceneComponentProps<Ch5RevisitState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  goToScene,
  reducedMotion,
}) => {
  const guess = sceneState?.guess ?? null;
  const revealedDigits = Math.max(20, Math.min(1000, sceneState?.revealedDigits ?? 20));
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const { digits: loadedPiDigits } = usePiDigits({
    enabled: revealedDigits > PI_OPENING_DIGITS.length,
  });

  const visiblePiDigits = useMemo(() => {
    const source = loadedPiDigits ?? PI_OPENING_DIGITS;
    return source.slice(0, Math.min(revealedDigits, source.length));
  }, [loadedPiDigits, revealedDigits]);

  const carriedPattern =
    experiment.piSearchQuery &&
    experiment.piSearchQuery !== DEFAULT_PI_QUERY &&
    /^[0-9]+$/.test(experiment.piSearchQuery)
      ? experiment.piSearchQuery
      : null;

  const setRevealed = (nextCount: number) => {
    const clamped = Math.max(20, Math.min(1000, nextCount));
    const reachedDiscovery = clamped >= 60;
    if (reachedDiscovery) markCompleted();
    setSceneState({
      guess: guess ?? 'fixed-rule',
      revealedDigits: clamped,
      beat: reachedDiscovery
        ? Math.max(beat, STORY_BEAT.DISCOVERY)
        : Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
  };

  const nextRevealTarget =
    REVEAL_STEPS.find((step) => step > revealedDigits) ?? 1000;

  const visual = (
    <div className="space-y-4">
      {carriedPattern && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-400/8 px-3.5 py-2.5 text-xs text-[#F4F1EA]">
          <span>
            الگوی{' '}
            <span dir="ltr" className="font-mono font-bold text-amber-300">
              {carriedPattern}
            </span>{' '}
            از فصل قبل آماده است؛ می‌توانی همین فصل را قدم‌به‌قدم ببینی یا مستقیم در آزمایشگاه جستجو کنی.
          </span>
          <button
            type="button"
            onClick={() => {
              markCompleted();
              goToScene('ch5-pi-all-numbers');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-[#0A0E17] px-3 py-1.5 font-medium text-amber-200 hover:border-amber-300 min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <span>پرش به جستجوی الگو</span>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-800/85 bg-[#070A12] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
          <span>
            عدد واقعی <span dir="ltr" className="font-mono text-sky-300 font-semibold">π</span>{' '}
            (نسبتِ محیط به قطر دایره)
          </span>
          <span className="tabular-nums">
            نمایش{' '}
            <strong data-testid="ch5-revisit-count" className="text-[#F4F1EA]">
              {formatFaNumber(visiblePiDigits.length)}
            </strong>{' '}
            رقمِ اول بعد از ممیز
          </span>
        </div>

        <div
          dir="ltr"
          data-testid="ch5-revisit-digits"
          aria-label={`عدد پی تا ${visiblePiDigits.length} رقم اعشار`}
          className="rounded-xl stage-well p-3.5 sm:p-4 font-mono text-sm sm:text-base leading-7 tracking-[0.12em] text-left break-all max-h-56 overflow-y-auto"
        >
          <span className="inline-block text-sky-300 font-bold mr-0.5">3.</span>
          <span className="text-[#F4F1EA]">{visiblePiDigits.slice(0, 20)}</span>
          {visiblePiDigits.length > 20 && (
            <span className="text-amber-300/95">{visiblePiDigits.slice(20)}</span>
          )}
          <span className="text-slate-500">…</span>
        </div>

        {/* Visual reminder of post-decimal 1-based numbering */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD] border-t border-slate-800/70 pt-3">
          <span>
            قرارداد شمارش جایگاه‌ها: از رقم اولِ <strong className="text-[#F4F1EA]">بعد از ممیز</strong>{' '}
            (بدون <span dir="ltr" className="font-mono text-sky-300">3</span>)
          </span>
          <div dir="ltr" className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="text-sky-300">3.</span>
            <span>#1=1</span>
            <span>#2=4</span>
            <span>#3=1</span>
            <span>#4=5</span>
            <span>#5=9</span>
          </div>
        </div>
      </div>
    </div>
  );

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {revealedDigits < 1000 ? (
        <button
          type="button"
          data-testid="ch5-revisit-more-btn"
          onClick={() => setRevealed(nextRevealTarget)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>مشاهدهٔ {formatFaNumber(nextRevealTarget)} رقم بعد از ممیز</span>
        </button>
      ) : null}

      {[60, 200, 1000].map((target) => {
        const active = revealedDigits === target;
        return (
          <button
            key={target}
            type="button"
            aria-pressed={active}
            onClick={() => setRevealed(target)}
            className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-medium tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              active
                ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA]'
                : 'border-slate-700 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
            }`}
          >
            {formatFaNumber(target)} رقم
          </button>
        );
      })}

      {revealedDigits > 20 && (
        <button
          type="button"
          onClick={() => setRevealed(20)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#070A12] px-3.5 py-2 text-xs sm:text-sm text-[#C7CDD8] hover:border-slate-600 min-h-[44px]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>بازگشت به ۲۰ رقم</span>
        </button>
      )}
    </div>
  );

  const readout =
    revealedDigits >= 60 ? (
      <span>
        هر بار که ارقام بیشتری از π را باز می‌کنیم، هیچ تکراری به چشم نمی‌خورد — اما این رقم‌ها با
        شانس ساخته نشده‌اند؛ برای هر دایره‌ای همیشه همین{' '}
        <span dir="ltr" className="font-mono text-[#F4F1EA]">
          3.14159265…
        </span>{' '}
        به دست می‌آید.
      </span>
    ) : (
      <span>
        دکمهٔ «مشاهدهٔ ارقام بیشتر» را بزن تا ببینی دنبالهٔ ثابتِ π چطور بدون دورهٔ تناوب ادامه پیدا می‌کند.
      </span>
    );

  return (
    <StoryScene
      eyebrow="فصل ۵ · آیا π همه‌چیز را در خود دارد؟"
      question="π را دوباره ببینیم"
      lead="فصل‌های قبل نشان دادند در یک دنبالهٔ تصادفیِ یکنواخت، هر الگوی محدود با احتمالِ یک ظاهر می‌شود. حالا نوبتِ عددِ مشهورِ π است: «3.14159265358979323846…»"
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          guess: prev?.guess ?? null,
          revealedDigits: prev?.revealedDigits ?? 20,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'فکر می‌کنی این دنباله با دنبالهٔ تصادفی چه تفاوتی دارد؟',
        options: GUESS_OPTIONS.map((opt) => ({
          ...opt,
          state:
            guess === null
              ? 'neutral'
              : opt.id === 'fixed-rule'
              ? 'correct'
              : guess === opt.id
              ? 'incorrect'
              : 'neutral',
        })),
        selectedId: guess,
        advanceOnSelect: false,
        onSelect: (picked) =>
          setSceneState({
            guess: picked,
            revealedDigits,
            beat: Math.max(beat, STORY_BEAT.EXPERIMENT),
          }),
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="ارقام واقعی π را بیشتر باز کن"
          prompt="از ۲۰ رقم اولیه تا ۱٬۰۰۰ رقمِ بعد از ممیز را ببین و دقت کن که هر رقم از پیش مشخص و ثابت است."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={revealedDigits >= 60 ? 'discovery' : 'active'}
        />
      }
      result={null}
      discoveryTitle="ثابت در تعریف، بی‌پایان و غیرتکراری در ارقام"
      discoveryTone="discovery"
      discovery={
        <div className="space-y-1.5">
          <p>
            <strong>۱. π یک عدد مشخص و ثابت است:</strong> ارقامش با پرتاب سکه یا قرعه‌کشی تولید
            نمی‌شوند؛ هر کامپیوتری در هر زمانی حسابش کند دقیقاً همین رقم‌ها را می‌دهد.
          </p>
          <p>
            <strong>۲. ارقام آن پایان و دورهٔ تکرار ندارند:</strong> این یعنی عدد π گنگ است — اما
            هنوز نمی‌دانیم آیا ویژگی‌های دنبالهٔ تصادفی را هم دارد یا نه!
          </p>
        </div>
      }
      deepDive={
        <div className="space-y-2 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <p>
            عدد <span dir="ltr" className="font-mono text-sky-300">π</span> برابر با نسبتِ محیط یک دایره به قطرش است.
          </p>
          <p>
            در جستجوهای عددیِ این بخش، عدد صحیح ابتدایی (<span dir="ltr" className="font-mono text-sky-300">3.</span>)
            را جدا نگه می‌داریم و جایگاه‌ها را از نخستین رقمِ بعد از ممیز (رقم ۱ ={' '}
            <span dir="ltr" className="font-mono">1</span>، رقم ۲ = <span dir="ltr" className="font-mono">4</span>، …) شماره‌گذاری می‌کنیم.
          </p>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'مقایسه با دنبالهٔ تصادفی'}
      reducedMotion={reducedMotion}
      testId="scene-ch5-pi-revisit"
    />
  );
};

export default Ch5PiRevisitScene;
