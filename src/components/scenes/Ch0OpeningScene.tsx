import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { SceneComponentProps } from '../../experience/types';
import {
  extendOpeningDigitStream,
  getOpeningTargetPattern,
} from '../../lib/infinityLab';
import { formatFaNumber } from '../../lib/persianFormat';
import {
  InstructionHint,
  NarrativeText,
  ScenePrompt,
  SceneTitle,
} from '../stage/NarrativeBlock';
import { ProgressiveReveal } from '../stage/ProgressiveReveal';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  PatternHighlighter,
  SceneContinue,
  VisualComparison,
  type ChoiceOption,
} from '../stage/InteractionPrimitives';

type IntuitionChoice = 'impossible' | 'maybe-long' | 'inevitable';

interface Ch0SceneState {
  intuition: IntuitionChoice | null;
}

const STREAM_WINDOW_WIDTH = 20;
const STREAM_TICK_MS = 140;
const STREAM_BUFFER_STEP = 400;

const INTUITION_OPTIONS: readonly ChoiceOption<IntuitionChoice>[] = [
  {
    id: 'impossible',
    label: 'بعید است؛ خیلی تصادفی و نادر است',
  },
  {
    id: 'maybe-long',
    label: 'بستگی به طول دنباله دارد',
  },
  {
    id: 'inevitable',
    label: 'بله، بالاخره جایی پیدایش می‌شود',
  },
];

const INTUITION_REPLIES: Record<
  IntuitionChoice,
  { title: string; body: string; tone: 'active' | 'discovery' | 'correct' }
> = {
  impossible: {
    title: 'کاملاً قابل درک است.',
    body: 'شانس دیده شدن یک الگوی ۳رقمیِ مشخص در چند ده رقمِ اول کم است. در آزمایش‌های بعدی می‌بینیم با ادامه پیدا کردن دنباله چطور این شانس بالا می‌رود.',
    tone: 'active',
  },
  'maybe-long': {
    title: 'نکتهٔ دقیقی را حدس زدید.',
    body: 'طول رشته همه‌چیز را عوض می‌کند؛ اما بین «رشتهٔ خیلی بزرگ» و «دنبالهٔ بی‌نهایت» — و همین‌طور نوع دنباله — تفاوتی اساسی وجود دارد که همین الان با هم آزمایش می‌کنیم.',
    tone: 'discovery',
  },
  inevitable: {
    title: 'حدسِ وسوسه‌انگیزی است!',
    body: 'خیلی‌ها همین‌طور فکر می‌کنند؛ ولی حتی هر دنبالهٔ بی‌نهایتی هم چنین تضمینی نمی‌دهد! بیایید شرط‌هایش را یکی‌یکی امتحان کنیم.',
    tone: 'correct',
  },
};

const Ch0OpeningScene: React.FC<SceneComponentProps<Ch0SceneState>> = ({
  experiment,
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  onOpenSeedDrawer,
  reducedMotion,
}) => {
  const intuition = sceneState?.intuition ?? null;

  const targetPattern = useMemo(
    () => getOpeningTargetPattern(experiment.seed, 3),
    [experiment.seed]
  );

  const [offset, setOffset] = useState<number>(0);
  const [streamDigits, setStreamDigits] = useState<string>(() =>
    extendOpeningDigitStream({
      seed: experiment.seed,
      length: STREAM_BUFFER_STEP,
    })
  );

  // Reset to start of deterministic stream whenever active Seed or global reset changes
  useEffect(() => {
    setOffset(0);
    setStreamDigits(
      extendOpeningDigitStream({
        seed: experiment.seed,
        length: STREAM_BUFFER_STEP,
      })
    );
  }, [experiment.seed, experiment.resetNonce]);

  // Continuously advance the live digit stream without finite caps or looping back
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setOffset((prev) => prev + 1);
    }, STREAM_TICK_MS);

    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  // Extend deterministic prefix seamlessly ahead of the moving window
  useEffect(() => {
    const neededLength = offset + STREAM_WINDOW_WIDTH + 60;
    if (streamDigits.length < neededLength) {
      setStreamDigits((prev) =>
        extendOpeningDigitStream({
          seed: experiment.seed,
          length: neededLength + STREAM_BUFFER_STEP,
          existingPrefix: prev,
        })
      );
    }
  }, [offset, streamDigits.length, experiment.seed]);

  const totalGenerated = offset + STREAM_WINDOW_WIDTH;
  const visibleSlice = streamDigits.slice(offset, totalGenerated);
  const matchVisibleInWindow = visibleSlice.includes(targetPattern);

  const handleSelectIntuition = (choice: IntuitionChoice) => {
    setSceneState({ intuition: choice });
    markCompleted();
  };

  const handleContinue = () => {
    markCompleted();
    goNext();
  };

  const reply = intuition ? INTUITION_REPLIES[intuition] : null;

  return (
    <article data-testid="scene-ch0-opening" className="space-y-8">
      {/* Beat 1: Simple Narrative Opening */}
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-sky-400">آغاز کاوش · یک پرسش ساده</span>
          <button
            type="button"
            data-testid="ch0-seed-badge"
            onClick={onOpenSeedDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726]/80 px-2.5 py-1 text-[11px] text-[#939CAD] hover:border-sky-400/50 hover:text-[#F4F1EA] transition-colors min-h-[32px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="مشاهده یا تغییر کد آزمایش (Seed)"
          >
            <SlidersHorizontal className="h-3 w-3 text-sky-400" aria-hidden="true" />
            <span>کد تکرار:</span>
            <span dir="ltr" className="font-mono text-sky-300">
              {experiment.seed}
            </span>
          </button>
        </div>

        <SceneTitle>
          {sceneMeta.prompt ??
            'اگر رقم‌های تصادفی همین‌طور ادامه پیدا کنند، بالاخره هر الگویی را می‌بینیم؟'}
        </SceneTitle>

        <NarrativeText>
          رایانه بر پایهٔ کد تکرارِ فعلی بی‌وقفه رقم‌های شبه‌تصادفیِ ۰ تا ۹ را یکی پس از دیگری
          تولید می‌کند؛ ببینیم الگوی ۳رقمیِ{' '}
          <span
            dir="ltr"
            data-testid="ch0-target-pattern-lead"
            className="type-mono-num text-amber-300 font-semibold"
          >
            {targetPattern}
          </span>{' '}
          چطور در میان آن‌ها ظاهر می‌شود.
        </NarrativeText>
      </header>

      {/* Beat 2: Unbounded Live Digit Stream */}
      <section aria-label="جریان پیوسته رقم‌های تصادفی" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span data-testid="ch0-generated-count" className="text-[#C7CDD8] tabular-nums">
            رقم‌های تولیدشده تا الان:{' '}
            <strong className="text-[#F4F1EA]">{formatFaNumber(totalGenerated)}</strong>
          </span>

          <span className="flex items-center gap-2 text-[#C7CDD8]">
            <span>الگوی هدف:</span>
            <span
              dir="ltr"
              data-testid="ch0-target-pattern"
              className="type-mono-num text-amber-300 font-bold"
            >
              {targetPattern}
            </span>
            {matchVisibleInWindow && (
              <span data-testid="ch0-live-match" className="text-xs font-medium text-emerald-300">
                · در قاب دیده شد
              </span>
            )}
          </span>
        </div>

        <PatternHighlighter
          digits={visibleSlice}
          pattern={targetPattern}
          prefixEllipsis={offset > 0}
          suffixEllipsis={true}
          reducedMotion={reducedMotion}
        />
      </section>

      {/* Beat 3: Intuition Prediction */}
      <section aria-label="پیش‌بینی اولیه شما" className="space-y-4 pt-2 border-t border-slate-800/60">
        <div className="space-y-1">
          <ScenePrompt>پیش از هر آزمایشی، حس شما چه می‌گوید؟</ScenePrompt>
          <InstructionHint>
            اگر این جریان رقم‌ها هیچ‌وقت متوقف نشود، هر الگوی عددیِ مشخص بالاخره جایی دیده می‌شود؟
          </InstructionHint>
        </div>

        <ChoiceGroup
          label="حدس اولیه شما"
          options={INTUITION_OPTIONS}
          selectedId={intuition}
          onSelect={handleSelectIntuition}
          columns={3}
        />

        <ProgressiveReveal show={Boolean(reply)} reducedMotion={reducedMotion}>
          {reply && (
            <div className="space-y-4">
              <DiscoveryHighlight
                tone={reply.tone}
                title={reply.title}
                testId="lesson0-intuition-reply"
              >
                <p>{reply.body}</p>
              </DiscoveryHighlight>

              <div className="rounded-xl stage-surface p-4">
                <VisualComparison
                  title="مقایسه دو نگاه پیش از شروع آزمایش:"
                  rows={[
                    {
                      id: 'short-run',
                      label: 'در ۱۰۰ رقمِ اول، شانس دیده شدن یک الگوی ۳رقمیِ مشخص',
                      valueLabel: 'حدود ۹٪',
                      percent: 9,
                      tone: 'muted',
                    },
                    {
                      id: 'infinite-run',
                      label: 'وقتی آزمایش هیچ‌وقت متوقف نمی‌شود (بی‌نهایت)',
                      valueLabel: 'پرسش اصلی همین سفر',
                      percent: 88,
                      tone: 'discovery',
                    },
                  ]}
                />
              </div>
            </div>
          )}
        </ProgressiveReveal>
      </section>

      {/* Beat 4: Single Contextual Continuation */}
      <SceneContinue
        label={sceneMeta.continueLabel ?? 'شروع با یک دنبالهٔ بی‌پایان'}
        variant={intuition ? 'primary' : 'subtle'}
        promptText={
          <span>
            برای فهمیدن جوابِ واقعی، اول از یک{' '}
            <strong className="text-sky-300">دنبالهٔ بی‌پایانِ ساده</strong> شروع می‌کنیم.
          </span>
        }
        onContinue={handleContinue}
      />
    </article>
  );
};

export default Ch0OpeningScene;
