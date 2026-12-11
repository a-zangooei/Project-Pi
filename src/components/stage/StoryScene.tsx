import React, { useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  computeStoryStepVisibility,
  getInitialStoryBeat,
  MAX_STORY_BEAT,
  STORY_BEAT,
  type StoryStepVisibility,
} from '../../experience/storyFlow';
import { useBeatController } from '../../experience/useBeatController';
import { usePrefersReducedMotion } from '../../experience/usePrefersReducedMotion';
import {
  ChoiceGroup,
  DiscoveryHighlight,
  RepeatActionButton,
  SceneContinue,
  type ChoiceOption,
  type DiscoveryTone,
} from './InteractionPrimitives';
import {
  InstructionHint,
  NarrativePrompt,
  OptionalDeepDive,
  ScenePrompt,
} from './NarrativeBlock';
import { ProgressiveReveal } from './ProgressiveReveal';

export interface StorySceneControls {
  /** Active progressive reveal beat (0..4) */
  beat: number;
  /** Computed visibility flags for each part of the 6-step template */
  visibility: StoryStepVisibility;
  /** Reveal up to at least a target STORY_BEAT index */
  revealAtLeast: (targetBeat: number) => void;
  /** Reveal the experiment slot */
  revealExperiment: () => void;
  /** Reveal the visual result slot */
  revealResult: () => void;
  /** Reveal the short discovery note (and continue button by default) */
  revealDiscovery: () => void;
  /** Explicitly reveal the final continue button when separated from discovery */
  revealContinue: () => void;
  /** Reset progressive reveal back to the initial beat of this scene */
  resetStory: () => void;
}

export interface StoryPredictionConfig<T extends string = string> {
  /** Friendly heading above the choices (default: 'حدس تو چیست؟') */
  heading?: string;
  /** Short helper line under the heading */
  hint?: string;
  options: readonly ChoiceOption<T>[];
  selectedId: T | null;
  onSelect: (id: T) => void;
  columns?: 1 | 2 | 3;
  /** Automatically reveal the experiment step right after choosing (default: true) */
  advanceOnSelect?: boolean;
}

export interface StorySceneProps<T extends string = string> {
  /** Optional short chapter indicator line shown above the opening question */
  eyebrow?: string;
  /** Step 1: Simple opening question written in everyday Persian */
  question: React.ReactNode;
  /** Optional 1-2 sentence warm intro directly beneath the question */
  lead?: React.ReactNode;
  /** Step 2 (optional): Prediction choice shown before the experiment */
  prediction?: StoryPredictionConfig<T>;
  /** Optional heading above the experiment (omit or pass null to hide) */
  experimentHeading?: string | null;
  /** Step 3: Hands-on short experiment (node or render function with beat controls) */
  experiment: React.ReactNode | ((controls: StorySceneControls) => React.ReactNode);
  /** Optional heading above the result area */
  resultHeading?: string | null;
  /** Step 4 (optional): Immediate visual result revealed after running the experiment */
  result?: React.ReactNode | ((controls: StorySceneControls) => React.ReactNode);
  /** Title for the short takeaway box (default: 'چی یاد گرفتیم؟') */
  discoveryTitle?: string;
  /** Semantic accent tone for the takeaway box */
  discoveryTone?: DiscoveryTone;
  /** Step 5 (optional): Short 1-2 sentence everyday discovery note */
  discovery?: React.ReactNode;
  /** Label for the optional collapsed explanation (default: 'بیشتر بدانیم') */
  deepDiveLabel?: string;
  /** Optional deeper math or scientific note, always collapsed by default */
  deepDive?: React.ReactNode;
  /** Step 6: Primary forward button handler (e.g. goNext from SceneComponentProps) */
  onContinue?: () => void;
  /** Primary forward button text (default: 'بریم بعدی') */
  continueLabel?: string;
  /** Short prompt beside the continue button */
  continuePrompt?: React.ReactNode;
  /** Visual variant for the continue CTA */
  continueVariant?: 'primary' | 'subtle';
  /** Optional quiet backward navigation button */
  onBack?: () => void;
  /** Backward button text (default: 'قبلی') */
  backLabel?: string;
  /** Optional callback triggered when the learner restarts this story scene */
  onReset?: () => void;
  /** Reset button text (default: 'دوباره امتحان کن') */
  resetLabel?: string;
  /** Controlled beat index for storing progressive state in isolated sceneState */
  beat?: number;
  /** Change handler paired with the controlled `beat` prop */
  onBeatChange?: (nextBeat: number) => void;
  /** Keep the continue CTA aligned with discovery reveal (default: true) */
  revealContinueWithDiscovery?: boolean;
  /** Keep the continue CTA visible from the start (default: false) */
  alwaysAllowContinue?: boolean;
  /** Override prefers-reduced-motion detection */
  reducedMotion?: boolean;
  testId?: string;
}

/**
 * Standardized 6-step guided story template inspired by interactive essays:
 * 1. Simple question -> 2. Optional prediction -> 3. Short experiment
 * -> 4. Visual result -> 5. Short discovery (+ collapsed "بیشتر بدانیم")
 * -> 6. Continue / Back.
 *
 * Designed as an optional layer on top of the existing SceneStage engine so
 * chapters can migrate one by one without rewriting navigation or persistence.
 */
export function StoryScene<T extends string = string>({
  eyebrow,
  question,
  lead,
  prediction,
  experimentHeading = 'امتحانش کن',
  experiment,
  resultHeading = 'چه چیزی دیدیم؟',
  result,
  discoveryTitle = 'چی یاد گرفتیم؟',
  discoveryTone = 'discovery',
  discovery,
  deepDiveLabel = 'بیشتر بدانیم',
  deepDive,
  onContinue,
  continueLabel = 'بریم بعدی',
  continuePrompt,
  continueVariant = 'primary',
  onBack,
  backLabel = 'قبلی',
  onReset,
  resetLabel = 'دوباره امتحان کن',
  beat: controlledBeat,
  onBeatChange,
  revealContinueWithDiscovery = true,
  alwaysAllowContinue = false,
  reducedMotion: reducedMotionProp,
  testId,
}: StorySceneProps<T>) {
  const systemReducedMotion = usePrefersReducedMotion();
  const reducedMotion = reducedMotionProp ?? systemReducedMotion;
  const hasPrediction = Boolean(prediction);
  const initialBeat = getInitialStoryBeat(hasPrediction);

  const internal = useBeatController(initialBeat, MAX_STORY_BEAT);
  const isControlled = controlledBeat !== undefined;
  const rawBeat = isControlled ? controlledBeat : internal.beat;

  const visibility = computeStoryStepVisibility(rawBeat, {
    hasPrediction,
    hasResult: result !== undefined && result !== null,
    hasDiscovery: discovery !== undefined && discovery !== null,
    hasDeepDive: deepDive !== undefined && deepDive !== null,
    revealContinueWithDiscovery,
    alwaysAllowContinue,
  });

  const revealAtLeast = useCallback(
    (targetBeat: number) => {
      const clamped = Math.max(initialBeat, Math.min(MAX_STORY_BEAT, Math.floor(targetBeat)));
      if (isControlled) {
        if (rawBeat < clamped) {
          onBeatChange?.(clamped);
        }
        return;
      }
      internal.revealAtLeast(clamped);
    },
    [initialBeat, internal, isControlled, onBeatChange, rawBeat]
  );

  const resetStory = useCallback(() => {
    if (isControlled) {
      onBeatChange?.(initialBeat);
    } else {
      internal.reset();
    }
    onReset?.();
  }, [initialBeat, internal, isControlled, onBeatChange, onReset]);

  const controls: StorySceneControls = {
    beat: visibility.beat,
    visibility,
    revealAtLeast,
    revealExperiment: () => revealAtLeast(STORY_BEAT.EXPERIMENT),
    revealResult: () => revealAtLeast(STORY_BEAT.RESULT),
    revealDiscovery: () => revealAtLeast(STORY_BEAT.DISCOVERY),
    revealContinue: () => revealAtLeast(STORY_BEAT.CONTINUE),
    resetStory,
  };

  const handlePredictionSelect = (id: T) => {
    if (!prediction) return;
    prediction.onSelect(id);
    if (prediction.advanceOnSelect ?? true) {
      revealAtLeast(STORY_BEAT.EXPERIMENT);
    }
  };

  const renderedExperiment =
    typeof experiment === 'function' ? experiment(controls) : experiment;
  const renderedResult = typeof result === 'function' ? result(controls) : result;
  const predictionLabel = prediction?.heading ?? 'حدس تو چیست؟';

  return (
    <div
      data-testid={testId}
      data-story-step={visibility.currentStep}
      className="space-y-7"
    >
      {/* 1. Simple opening question */}
      <NarrativePrompt eyebrow={eyebrow} title={question} lead={lead} />

      {/* 2. Optional prediction before running the experiment */}
      {prediction && visibility.predict && (
        <section aria-label={predictionLabel} className="space-y-3">
          <div className="space-y-1">
            <ScenePrompt>{predictionLabel}</ScenePrompt>
            {prediction.hint && <InstructionHint>{prediction.hint}</InstructionHint>}
          </div>
          <ChoiceGroup
            label={predictionLabel}
            options={prediction.options}
            selectedId={prediction.selectedId}
            onSelect={handlePredictionSelect}
            columns={prediction.columns}
          />
        </section>
      )}

      {/* 3. Short hands-on experiment */}
      <ProgressiveReveal show={visibility.experiment} reducedMotion={reducedMotion}>
        <section aria-label={experimentHeading ?? 'آزمایش'} className="space-y-3">
          {experimentHeading && <ScenePrompt>{experimentHeading}</ScenePrompt>}
          {renderedExperiment}
        </section>
      </ProgressiveReveal>

      {/* 4. Immediate visual result */}
      {renderedResult !== undefined && renderedResult !== null && (
        <ProgressiveReveal show={visibility.result} reducedMotion={reducedMotion}>
          <section aria-label={resultHeading ?? 'نتیجه'} className="space-y-3">
            {resultHeading && <ScenePrompt>{resultHeading}</ScenePrompt>}
            {renderedResult}
          </section>
        </ProgressiveReveal>
      )}

      {/* 5. Short everyday takeaway + optional collapsed deep dive */}
      {discovery !== undefined && discovery !== null && (
        <ProgressiveReveal show={visibility.discovery} reducedMotion={reducedMotion}>
          <DiscoveryHighlight tone={discoveryTone} title={discoveryTitle}>
            {discovery}
          </DiscoveryHighlight>
        </ProgressiveReveal>
      )}

      {deepDive !== undefined && deepDive !== null && (
        <ProgressiveReveal show={visibility.deepDive} reducedMotion={reducedMotion}>
          <OptionalDeepDive label={deepDiveLabel}>{deepDive}</OptionalDeepDive>
        </ProgressiveReveal>
      )}

      {/* 6. Calm continuation and optional back / replay controls */}
      {(visibility.continueAction && onContinue) || onBack || (onReset && visibility.beat > initialBeat) ? (
        <div className="space-y-3">
          {visibility.continueAction && onContinue ? (
            <SceneContinue
              label={continueLabel}
              promptText={continuePrompt}
              variant={continueVariant}
              onContinue={onContinue}
            />
          ) : null}

          {(onBack || (onReset && visibility.beat > initialBeat)) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-[#C7CDD8] hover:text-[#F4F1EA] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>{backLabel}</span>
                </button>
              ) : (
                <div />
              )}

              {onReset && visibility.beat > initialBeat && (
                <RepeatActionButton label={resetLabel} onClick={resetStory} />
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
