import React from 'react';
import { ArrowUpLeft } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import { STORY_BEAT } from '../../../experience/storyFlow';
import {
  disjointBlockMissProbability,
  formatFiniteMissChanceFa,
} from '../../../lib/infinityFoundations';
import { formatFaNumber } from '../../../lib/persianFormat';
import { ExperimentBox, StoryScene, type ChoiceOption } from '../../stage';

type InfiniteGuess = 'almost-sure' | 'logical-guarantee' | 'stays-missing';

interface Ch2AlwaysState {
  prediction: InfiniteGuess | null;
  stepIndex: number;
  beat: number;
}

const LENGTH_STEPS = [3, 24, 90, 300, 1500, 3000] as const;

const PREDICTION_OPTIONS: readonly ChoiceOption<InfiniteGuess>[] = [
  {
    id: 'almost-sure',
    label: 'با احتمالِ کامل (۱) ظاهر می‌شود، اما نه با تضمین منطقی',
  },
  {
    id: 'logical-guarantee',
    label: 'از نظر منطقی غیرممکن است ظاهر نشود',
  },
  {
    id: 'stays-missing',
    label: 'شانس دیده نشدنش همیشه بزرگ می‌ماند',
  },
];

const Ch2AlwaysAppearScene: React.FC<SceneComponentProps<Ch2AlwaysState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const prediction = sceneState?.prediction ?? null;
  const stepIndex = sceneState?.stepIndex ?? 0;
  const beat = sceneState?.beat ?? STORY_BEAT.PREDICT;

  const currentLength = LENGTH_STEPS[stepIndex] ?? LENGTH_STEPS[0];
  const missSummary = disjointBlockMissProbability(3, currentLength);
  const missPercentVisual =
    missSummary.missProbabilityApprox > 0
      ? Math.max(0.8, Math.min(100, missSummary.missProbabilityApprox * 100))
      : 0.8;
  const isLastStep = stepIndex >= LENGTH_STEPS.length - 1;

  const goToStep = (nextIndex: number) => {
    const safeIdx = Math.max(0, Math.min(LENGTH_STEPS.length - 1, nextIndex));
    setSceneState({
      prediction,
      stepIndex: safeIdx,
      beat: safeIdx >= 2 ? STORY_BEAT.DISCOVERY : Math.max(beat, STORY_BEAT.EXPERIMENT),
    });
    if (safeIdx >= 2) {
      markCompleted();
    }
  };

  const visual = (
    <div className="space-y-4 rounded-xl border border-slate-800/85 bg-[#070A12] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
        <span className="text-[#C7CDD8]">
          طول محدود:{' '}
          <strong className="text-[#F4F1EA] tabular-nums">{formatFaNumber(currentLength)}</strong>{' '}
          رقم (
          <span className="tabular-nums">{formatFaNumber(missSummary.independentBlocks)}</span> بستهٔ
          ۳رقمی جدا از هم)
        </span>
        <span className="text-xs text-[#939CAD]">
          هدف نمونه: <span dir="ltr" className="font-mono text-amber-300">111</span>
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-rose-300 font-medium">حداکثر شانسِ «اصلاً دیده نشدن»</span>
          <span
            data-testid="ch2-miss-readout"
            className="text-[#F4F1EA] font-semibold tabular-nums text-left"
          >
            {formatFiniteMissChanceFa(missSummary.log10MissProbability)}
          </span>
        </div>

        <div className="h-5 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex items-center">
          <div
            className={`h-full rounded-full bg-rose-400/90 ${
              reducedMotion ? '' : 'transition-all duration-500'
            }`}
            style={{ width: `${missPercentVisual}%`, minWidth: '4px' }}
          />
        </div>

        <p className="text-xs text-[#939CAD]">
          باریکهٔ صورتی با هر پله کوچک و کوچک‌تر می‌شود، اما در هیچ طولِ محدودی کاملاً ناپدید
          نمی‌شود.
        </p>
      </div>

      <div
        dir="ltr"
        className="flex items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-xs font-mono text-[#939CAD]"
      >
        <span>000000000000...</span>
        <span dir="rtl" className="font-sans text-[#C7CDD8]">
          این دنباله هنوز از نظر منطقی قابل تصور است!
        </span>
      </div>
    </div>
  );

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {LENGTH_STEPS.map((len, idx) => {
          const active = idx === stepIndex;
          return (
            <button
              key={len}
              type="button"
              aria-pressed={active}
              onClick={() => goToStep(idx)}
              className={`rounded-lg border px-3 py-2 text-xs sm:text-sm tabular-nums transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'border-sky-400 bg-sky-500/18 text-[#F4F1EA] font-semibold'
                  : 'border-slate-700/90 bg-[#070A12] text-[#C7CDD8] hover:border-slate-500'
              }`}
            >
              {formatFaNumber(len)} رقم
            </button>
          );
        })}
      </div>

      {!isLastStep && (
        <button
          type="button"
          onClick={() => goToStep(stepIndex + 1)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span>طول را بزرگ‌تر کن</span>
          <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const readout =
    stepIndex < 2
      ? 'دست‌کم دو پله جلوتر برو تا ببینی شانسِ دیده نشدن با چه سرعتی آب می‌رود.'
      : isLastStep
      ? 'حتی در ۳٬۰۰۰ رقم، شانسِ ندیدن «111» به‌طرز باورنکردنی کوچک است — ولی هنوز دقیقاً صفر نیست!'
      : 'هرچه جلوتر می‌روی، جا برای پنهان شدنِ الگو تنگ‌تر می‌شود.';

  return (
    <StoryScene
      eyebrow="فصل ۲ · یک قدم به سمت بی‌نهایت"
      question="اگر یک دنبالهٔ تصادفی را بی‌نهایت ادامه بدهیم، آیا هر الگوی محدود بالاخره پیدا می‌شود؟"
      lead="به‌جای نگاه کردن به شانسِ دیدن، یک بار به شانسِ «ندیدن» نگاه کن."
      beat={beat}
      onBeatChange={(nextBeat) =>
        setSceneState((prev) => ({
          prediction: prev?.prediction ?? null,
          stepIndex: prev?.stepIndex ?? 0,
          beat: nextBeat,
        }))
      }
      prediction={{
        heading: 'قبل از آزمایش، کدام جمله به نظرت دقیق‌تر است؟',
        options: PREDICTION_OPTIONS,
        selectedId: prediction,
        advanceOnSelect: false,
        onSelect: (choice) => {
          setSceneState((prev) => ({
            prediction: choice,
            stepIndex: prev?.stepIndex ?? 0,
            beat: Math.max(prev?.beat ?? STORY_BEAT.PREDICT, STORY_BEAT.EXPERIMENT),
          }));
        },
        columns: 1,
      }}
      experimentHeading={null}
      experiment={
        <ExperimentBox
          goal="کوچک شدنِ شانسِ «دیده نشدن» را تماشا کن"
          prompt="مدل: دنبالهٔ تصادفی دودویی مستقل با شانس برابر برای 0 و 1."
          visual={visual}
          controls={controls}
          result={readout}
          resultTone={stepIndex >= 2 ? 'discovery' : 'neutral'}
          onReset={stepIndex > 0 ? () => goToStep(0) : undefined}
          resetLabel="برگشت به اول"
        />
      }
      result={null}
      discoveryTitle="احتمالِ یک، اما نه تضمینِ منطقی"
      discoveryTone="discovery"
      discovery={
        <p>
          در یک مدلِ تصادفیِ یکنواخت و مستقل با شانس برابر برای هر رقم، شانسِ ندیدنِ هر الگوی محدود به صفر
          نزدیک می‌شود؛ پس آن الگو با <strong className="text-[#F4F1EA]">احتمال یک</strong> ظاهر
          می‌شود. اما این به معنای <strong className="text-[#F4F1EA]">تضمین منطقی</strong> برای هر
          دنبالهٔ قابل‌تصور نیست — مثلاً صفِ بی‌پایانِ{' '}
          <span dir="ltr" className="font-mono text-[#F4F1EA]">000000...</span> از نظر منطقی هنوز یک
          نتیجهٔ ممکن است، حتی اگر احتمالش صفر باشد.
        </p>
      }
      deepDiveLabel="بیشتر بدانیم"
      deepDive={
        <div className="space-y-3 text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
          <div>
            <p className="font-semibold text-[#F4F1EA]">۱. احتمال ظاهر شدن در یک جایگاه</p>
            <p>
              وقتی هر رقم به‌صورت مستقل با شانس برابر ۱ از ۲ انتخاب می‌شود، یک الگوی مشخص به طول{' '}
              <span dir="ltr" className="font-mono text-sky-300">k</span> (مثلاً{' '}
              <span dir="ltr" className="font-mono">111</span> با طول ۳) در یک جایگاهِ ثابت دقیقاً
              شانس{' '}
              <span dir="ltr" className="font-mono text-sky-300">p = (1/2)^k</span> دارد (برای طول
              ۳ می‌شود ۱ از ۸).
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#F4F1EA]">۲. تکرار فرصت‌های مستقل</p>
            <p>
              اگر دنباله را به{' '}
              <span dir="ltr" className="font-mono text-sky-300">m</span> بلوکِ جداگانه و بدون
              هم‌پوشانیِ{' '}
              <span dir="ltr" className="font-mono text-sky-300">k</span>رقمی بشکنیم، هر بلوک یک
              فرصتِ مستقل است. شانس اینکه الگو در هیچ‌یک از این{' '}
              <span dir="ltr" className="font-mono text-sky-300">m</span> بلوک نیاید برابر{' '}
              <span dir="ltr" className="font-mono text-sky-300">(1 − p)^m</span> است که برای هر عدد
              محدودِ{' '}
              <span dir="ltr" className="font-mono text-sky-300">m</span> بزرگ‌تر از صفر می‌ماند،
              اما با رفتنِ{' '}
              <span dir="ltr" className="font-mono text-sky-300">m</span> به بی‌نهایت به صفر میل
              می‌کند.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#F4F1EA]">
              ۳. تفاوت «احتمال یک» (تقریباً مطمئن) با «قطعیت منطقی»
            </p>
            <p>
              در نظریهٔ احتمال، «احتمال یک» (یا <em>تقریباً مطمئن</em>) یعنی مجموع کل حالت‌های
              استثنایی وزنِ احتمالیِ صفر دارد؛ در حالی که «قطعیت منطقی» یعنی هیچ حالتِ استثنایی اصلاً
              وجود ندارد. دنبالهٔ <span dir="ltr" className="font-mono">000000...</span> یک حالتِ
              استثناییِ واقعی است که وزن احتمالی‌اش در بی‌نهایت صفر می‌شود.
            </p>
          </div>
        </div>
      }
      onContinue={() => {
        markCompleted();
        goNext();
      }}
      continueLabel={sceneMeta.continueLabel ?? 'جمع‌بندی فصل دوم'}
      reducedMotion={reducedMotion}
      testId="scene-ch2-always-appear"
    />
  );
};

export default Ch2AlwaysAppearScene;
