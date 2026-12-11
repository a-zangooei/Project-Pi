import React, { useEffect, useState } from 'react';
import { Pause, Play, Sparkles } from 'lucide-react';
import { PI_TEASER_SLICE_28158 } from '../../data/piTeaser';
import type { SceneComponentProps } from '../../experience/types';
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
  PressHoldOrTapButton,
  SceneContinue,
  VisualComparison,
  type ChoiceOption,
} from '../stage/InteractionPrimitives';

type IntuitionChoice = 'impossible' | 'maybe-long' | 'inevitable';

interface Ch0SceneState {
  intuition: IntuitionChoice | null;
  offset?: number;
  paused: boolean;
}

const STREAM_WINDOW_WIDTH = 20;
const HIGHLIGHT_PATTERN = '800102';
const TEASER_STREAM = PI_TEASER_SLICE_28158;
const MAX_OFFSET = Math.max(1, TEASER_STREAM.length - STREAM_WINDOW_WIDTH);
const PATTERN_INDEX = TEASER_STREAM.indexOf(HIGHLIGHT_PATTERN);
const SPOTLIGHT_OFFSET = Math.max(
  0,
  Math.min(MAX_OFFSET - 1, PATTERN_INDEX - 7)
);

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
    body: 'در نگاه اول عجیب است که یک مشت عددِ تصادفی دقیقاً تاریخ تولد شما را کنار هم بچینند. بیایید با ساده‌ترین مثال آزمایش کنیم و ببینیم چه زمانی این حس درست است و کجا غافلگیر می‌شویم.',
    tone: 'active',
  },
  'maybe-long': {
    title: 'نکته جالبی را حدس زدید.',
    body: 'طول رشته همه‌چیز را عوض می‌کند. اما بین «رشته خیلی بزرگ» و «رشته بی‌نهایت» یک فرق اساسی وجود دارد که همین الان قرار است با چشم ببینیم.',
    tone: 'discovery',
  },
  inevitable: {
    title: 'حدسِ وسوسه‌انگیزی است!',
    body: 'خیلی‌ها همین‌طور فکر می‌کنند. ولی آیا همیشه و برای هر دنباله‌ای حتماً این اتفاق می‌افتد؟ بیایید شرط‌هایش را یکی‌یکی امتحان کنیم.',
    tone: 'correct',
  },
};

const Ch0OpeningScene: React.FC<SceneComponentProps<Ch0SceneState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  markCompleted,
  goNext,
  reducedMotion,
}) => {
  const intuition = sceneState?.intuition ?? null;
  const paused = sceneState?.paused ?? reducedMotion;
  const [offset, setOffset] = useState<number>(
    () => sceneState?.offset ?? (reducedMotion ? SPOTLIGHT_OFFSET : 0)
  );

  // Sync only when scene state provides an explicit saved offset or resets while paused for reduced motion
  useEffect(() => {
    if (sceneState?.offset !== undefined) {
      setOffset(sceneState.offset);
    } else if (sceneState === undefined && reducedMotion) {
      setOffset(SPOTLIGHT_OFFSET);
    }
  }, [sceneState, reducedMotion]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setOffset((prev) => (prev + 1) % MAX_OFFSET);
    }, 300);

    return () => window.clearInterval(timer);
  }, [paused]);

  const visibleSlice = TEASER_STREAM.slice(offset, offset + STREAM_WINDOW_WIDTH);
  const matchFound = visibleSlice.includes(HIGHLIGHT_PATTERN);

  const handleSelectIntuition = (choice: IntuitionChoice) => {
    setSceneState((prev) => ({
      intuition: choice,
      paused: prev?.paused ?? reducedMotion,
      offset,
    }));
    markCompleted();
  };

  const togglePause = () => {
    setSceneState((prev) => ({
      intuition: prev?.intuition ?? null,
      paused: !(prev?.paused ?? reducedMotion),
      offset,
    }));
  };

  const jumpToSpotlight = () => {
    setOffset(SPOTLIGHT_OFFSET);
    setSceneState((prev) => ({
      intuition: prev?.intuition ?? null,
      paused: true,
      offset: SPOTLIGHT_OFFSET,
    }));
  };

  const handleContinue = () => {
    markCompleted();
    goNext();
  };

  const reply = intuition ? INTUITION_REPLIES[intuition] : null;

  return (
    <article className="space-y-8">
      {/* Beat 1: Narrative Curiosity Opening */}
      <header className="space-y-3.5">
        <SceneTitle eyebrow="آغاز کاوش · یک پرسش ساده">
          {sceneMeta.prompt ??
            'آیا تاریخ تولد شما ممکن است جایی وسط یک رشته از عددهای تصادفی پیدا شود؟'}
        </SceneTitle>
        <NarrativeText>
          تصور کنید ماشینی بی‌وقفه عددهای صفر تا نه را به صف می‌کند. آیا روزی تاریخ تولد خودتان — مثلاً{' '}
          <span className="type-mono-num text-amber-300 font-semibold">800102</span>{' '}
          — از دل این صف بیرون می‌آید؟
        </NarrativeText>
      </header>

      {/* Beat 2: Tactile Visual Instrument (Live Digit Stream) */}
      <section aria-label="نوار زنده ارقام در حال عبور" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#939CAD]">جریان پی‌درپی از رقم‌ها</span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              matchFound ? 'text-amber-300' : 'text-[#939CAD]'
            }`}
          >
            {matchFound && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>
              {matchFound ? (
                <>
                  الگوی <span className="type-mono-num">800102</span> همین الان در قاب دیده شد
                </>
              ) : paused ? (
                'جریان متوقف است'
              ) : (
                'در حال عبور...'
              )}
            </span>
          </span>
        </div>

        <PatternHighlighter
          digits={visibleSlice}
          pattern={HIGHLIGHT_PATTERN}
          reducedMotion={reducedMotion}
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>ادامه جریان</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>توقف جریان</span>
                </>
              )}
            </button>

            <PressHoldOrTapButton
              label="شکار لحظه 800102"
              holdingLabel="در حال تمرکز روی الگو..."
              holdDurationMs={420}
              reducedMotion={reducedMotion}
              onTrigger={jumpToSpotlight}
            />
          </div>

          <InstructionHint>
            اگر چنین صفی هیچ‌وقت متوقف نشود، چه چیزهایی در آن ظاهر می‌شوند؟
          </InstructionHint>
        </div>
      </section>

      {/* Beat 3: Intuition Prediction */}
      <section aria-label="پیش‌بینی اولیه شما" className="space-y-4 pt-2 border-t border-slate-800/60">
        <div className="space-y-1">
          <ScenePrompt>پیش از هر آزمایشی، حس شما چه می‌گوید؟</ScenePrompt>
          <InstructionHint>
            اگر یک دنباله تصادفی تا بی‌نهایت ادامه پیدا کند، هر عدد مشخصی بالاخره جایی دیده می‌شود؟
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
                      label: 'در یک صف کوتاه (مثلاً ۲۰ رقم)، شانس دیدن یک تاریخ ۶ رقمی',
                      valueLabel: 'بسیار ناچیز',
                      percent: 4,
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
