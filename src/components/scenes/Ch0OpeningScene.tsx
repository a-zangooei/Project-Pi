import React, { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { SceneComponentProps } from '../../experience/types';
import { generateOpeningExperiment } from '../../lib/infinityLab';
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
  offset?: number;
  paused: boolean;
  runNumber: number;
  plantedMode: boolean;
}

const STREAM_WINDOW_WIDTH = 20;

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
    body: 'در یک برش کوتاه از ارقام شبه‌تصادفی، شانس ظاهر شدن یک الگوی ۴رقمی مشخص بسیار کم است. در آزمایش‌های بعدی می‌بینیم با بزرگ‌تر شدن دنباله چطور این تصویر عوض می‌شود.',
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
  const paused = sceneState?.paused ?? reducedMotion;
  const runNumber = sceneState?.runNumber ?? 1;
  const plantedMode = sceneState?.plantedMode ?? false;

  const openingExp = useMemo(
    () =>
      generateOpeningExperiment({
        seed: experiment.seed,
        runNumber,
        patternLength: 4,
        plantedMode,
      }),
    [experiment.seed, runNumber, plantedMode]
  );

  const maxOffset = Math.max(1, openingExp.streamDigits.length - STREAM_WINDOW_WIDTH);
  const matchSpotlightOffset =
    openingExp.firstIndex0Based !== null
      ? Math.max(0, Math.min(maxOffset - 1, openingExp.firstIndex0Based - 7))
      : 0;

  const [offset, setOffset] = useState<number>(
    () => sceneState?.offset ?? (reducedMotion ? matchSpotlightOffset : 0)
  );

  useEffect(() => {
    if (sceneState?.offset !== undefined) {
      setOffset(Math.min(maxOffset - 1, Math.max(0, sceneState.offset)));
    } else if (reducedMotion) {
      setOffset(matchSpotlightOffset);
    } else {
      setOffset(0);
    }
  }, [sceneState?.offset, maxOffset, matchSpotlightOffset, reducedMotion]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setOffset((prev) => (prev + 1) % maxOffset);
    }, 280);

    return () => window.clearInterval(timer);
  }, [paused, maxOffset]);

  const safeOffset = Math.min(Math.max(0, offset), Math.max(0, maxOffset - 1));
  const visibleSlice = openingExp.streamDigits.slice(
    safeOffset,
    safeOffset + STREAM_WINDOW_WIDTH
  );
  const matchVisibleInWindow = visibleSlice.includes(openingExp.targetPattern);

  const patchState = (partial: Partial<Ch0SceneState>) => {
    setSceneState((prev) => ({
      intuition: partial.intuition !== undefined ? partial.intuition : (prev?.intuition ?? intuition),
      paused: partial.paused !== undefined ? partial.paused : (prev?.paused ?? paused),
      offset: partial.offset !== undefined ? partial.offset : safeOffset,
      runNumber: partial.runNumber !== undefined ? partial.runNumber : (prev?.runNumber ?? runNumber),
      plantedMode:
        partial.plantedMode !== undefined ? partial.plantedMode : (prev?.plantedMode ?? plantedMode),
    }));
  };

  const handleSelectIntuition = (choice: IntuitionChoice) => {
    patchState({ intuition: choice });
    markCompleted();
  };

  const togglePause = () => {
    patchState({ paused: !paused });
  };

  const handleNewRun = () => {
    setOffset(0);
    patchState({
      runNumber: runNumber + 1,
      offset: 0,
    });
  };

  const handleTogglePlanted = () => {
    const nextPlanted = !plantedMode;
    const previewExp = generateOpeningExperiment({
      seed: experiment.seed,
      runNumber,
      patternLength: 4,
      plantedMode: nextPlanted,
    });
    const previewMax = Math.max(1, previewExp.streamDigits.length - STREAM_WINDOW_WIDTH);
    const nextSpot =
      previewExp.firstIndex0Based !== null
        ? Math.max(0, Math.min(previewMax - 1, previewExp.firstIndex0Based - 7))
        : 0;
    setOffset(nextPlanted ? nextSpot : 0);
    patchState({
      plantedMode: nextPlanted,
      paused: nextPlanted ? true : paused,
      offset: nextPlanted ? nextSpot : 0,
    });
  };

  const jumpToFoundMatch = () => {
    if (openingExp.firstIndex0Based === null) return;
    setOffset(matchSpotlightOffset);
    patchState({
      paused: true,
      offset: matchSpotlightOffset,
    });
  };

  const handleContinue = () => {
    markCompleted();
    goNext();
  };

  const reply = intuition ? INTUITION_REPLIES[intuition] : null;

  return (
    <article data-testid="scene-ch0-opening" className="space-y-8">
      {/* Beat 1: Narrative Curiosity Opening */}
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
              {openingExp.seed}
            </span>
          </button>
        </div>

        <SceneTitle>
          {sceneMeta.prompt ??
            'آیا یک الگوی مشخص در دل رشته‌ای از رقم‌های شبه‌تصادفی پیدا می‌شود؟'}
        </SceneTitle>

        <NarrativeText>
          فرض کن رایانه با کد تکرارِ فعلی، رشته‌ای از رقم‌های شبه‌تصادفیِ ۰ تا ۹ به طول{' '}
          <strong className="text-[#F4F1EA] tabular-nums">
            {formatFaNumber(openingExp.sampleLength)} رقم
          </strong>{' '}
          ساخته و دنبال الگوی هدفِ{' '}
          <span
            dir="ltr"
            data-testid="ch0-target-pattern"
            className="type-mono-num text-amber-300 font-semibold"
          >
            {openingExp.targetPattern}
          </span>{' '}
          می‌گردد. آیا در همین نمونهٔ کوتاه پیدایش می‌کند؟
        </NarrativeText>
      </header>

      {/* Beat 2: Tactile Visual Instrument (Honest Seeded Stream Search) */}
      <section aria-label="جریان شبه‌تصادفی تولیدشده از Seed" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#939CAD] tabular-nums">
            جریان شبه‌تصادفی (اجرای {formatFaNumber(openingExp.runNumber)} ·{' '}
            {formatFaNumber(openingExp.sampleLength)} رقم)
          </span>
          <span
            data-testid="ch0-stream-status"
            className={`inline-flex items-center gap-1.5 font-medium ${
              matchVisibleInWindow
                ? 'text-amber-300'
                : openingExp.found
                ? 'text-emerald-300'
                : 'text-[#C7CDD8]'
            }`}
          >
            {matchVisibleInWindow && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>
              {matchVisibleInWindow ? (
                <>
                  الگوی <span className="type-mono-num">{openingExp.targetPattern}</span> همین الان
                  در قاب دیده می‌شود
                </>
              ) : openingExp.wasPlanted && openingExp.firstPosition1Based !== null ? (
                `حالت کاشته‌شده: الگو در جایگاه ${formatFaNumber(openingExp.firstPosition1Based)} قرار داده شده است`
              ) : openingExp.found && openingExp.firstPosition1Based !== null ? (
                `در جست‌وجوی خالص در جایگاه ${formatFaNumber(openingExp.firstPosition1Based)} پیدا شد`
              ) : (
                `در این ${formatFaNumber(openingExp.sampleLength)} رقمِ شبه‌تصادفی پیدا نشد`
              )}
            </span>
          </span>
        </div>

        <PatternHighlighter
          digits={visibleSlice}
          pattern={openingExp.targetPattern}
          reducedMotion={reducedMotion}
        />

        {/* Explicit Search & Mode Readout */}
        <div
          data-testid="ch0-search-summary"
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${
            openingExp.wasPlanted
              ? 'border-amber-400/40 bg-amber-500/10 text-amber-100'
              : openingExp.found
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
              : 'border-slate-800 bg-[#111726]/70 text-[#C7CDD8]'
          }`}
        >
          {openingExp.wasPlanted ? (
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">
                الگوی کاشته‌شده (فقط برای نمایش مقایسه)
              </p>
              <p>
                در جست‌وجوی خالصِ این نمونه، الگوی{' '}
                <span dir="ltr" className="font-mono font-bold text-amber-200">
                  {openingExp.targetPattern}
                </span>{' '}
                وجود نداشت؛ با روشن کردن این حالت، الگو به‌طور عمدی در جایگاه{' '}
                <strong className="tabular-nums">
                  {formatFaNumber(openingExp.firstPosition1Based ?? 0)}
                </strong>{' '}
                جریان قرار داده شد تا تفاوت «اتفاق تصادفی» و «قرارگذاری دستی» را ببینی.
              </p>
            </div>
          ) : openingExp.found ? (
            <p>
              جست‌وجوی صادقانه روی تمام{' '}
              <strong className="tabular-nums">{formatFaNumber(openingExp.sampleLength)}</strong> رقمِ
              این جریان نشان داد الگوی{' '}
              <span dir="ltr" className="font-mono font-bold text-emerald-200">
                {openingExp.targetPattern}
              </span>{' '}
              به‌صورت اتفاقی در جایگاه{' '}
              <strong className="tabular-nums">
                {formatFaNumber(openingExp.firstPosition1Based ?? 0)}
              </strong>{' '}
              ظاهر شده است.
            </p>
          ) : (
            <p>
              جست‌وجوی صادقانه روی هر{' '}
              <strong className="tabular-nums">
                {formatFaNumber(openingExp.candidatePositions)}
              </strong>{' '}
              جایگاهِ ممکنِ این نمونه انجام شد و الگوی{' '}
              <span dir="ltr" className="font-mono font-bold text-amber-300">
                {openingExp.targetPattern}
              </span>{' '}
              در آن دیده نشد؛ در یک برش کوتاهِ شبه‌تصادفی، نیافتنِ الگو کاملاً طبیعی است.
            </p>
          )}
        </div>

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

            <button
              type="button"
              data-testid="ch0-new-run"
              onClick={handleNewRun}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111726] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-sky-400/60 hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>نمونه تازه</span>
            </button>

            <button
              type="button"
              data-testid="ch0-planted-toggle"
              aria-pressed={plantedMode}
              onClick={handleTogglePlanted}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                plantedMode
                  ? 'border-amber-400/75 bg-amber-400/15 text-amber-200'
                  : 'border-slate-800 bg-[#111726] text-[#C7CDD8] hover:border-amber-400/50 hover:text-[#F4F1EA]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{plantedMode ? 'حالت کاشته‌شده: روشن' : 'آزمایش با الگوی کاشته‌شده'}</span>
            </button>

            {openingExp.found && (
              <button
                type="button"
                data-testid="ch0-focus-match"
                onClick={jumpToFoundMatch}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نمایش جایگاه در قاب</span>
              </button>
            )}
          </div>

          <InstructionHint>
            این ارقام توسط مولد شبه‌تصادفی رایانه (نه عدد π) بر اساس Seed فعال تولید شده‌اند.
          </InstructionHint>
        </div>
      </section>

      {/* Beat 3: Intuition Prediction */}
      <section aria-label="پیش‌بینی اولیه شما" className="space-y-4 pt-2 border-t border-slate-800/60">
        <div className="space-y-1">
          <ScenePrompt>پیش از هر آزمایشی، حس شما چه می‌گوید؟</ScenePrompt>
          <InstructionHint>
            اگر یک دنبالهٔ شبه‌تصادفیِ یکنواخت هیچ‌وقت متوقف نشود، هر الگوی عددیِ مشخص بالاخره جایی دیده می‌شود؟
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
                      label: `در یک برش کوتاه (~${formatFaNumber(openingExp.sampleLength)} رقم)، شانس یک الگوی ۴رقمی مشخص`,
                      valueLabel: 'حدود ۱٪',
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
