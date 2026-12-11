/**
 * Pure step-visibility logic for the standardized 6-step guided story scene:
 * 1. Question -> 2. Predict (optional) -> 3. Experiment -> 4. Visual Result
 * -> 5. Short Discovery (+ optional collapsed "Learn more") -> 6. Continue / Back
 *
 * Kept decoupled from React so progressive disclosure behavior is small,
 * predictable, and directly unit-tested with node:test.
 */

export type StoryStepId =
  | 'question'
  | 'predict'
  | 'experiment'
  | 'result'
  | 'discovery'
  | 'continue';

export const STORY_BEAT = {
  /** Simple opening question and optional prediction choice */
  PREDICT: 0,
  /** Short hands-on experiment */
  EXPERIMENT: 1,
  /** Immediate visual outcome of the experiment */
  RESULT: 2,
  /** Short everyday takeaway (+ optional collapsed deep dive) */
  DISCOVERY: 3,
  /** Explicit final step when separating the continue CTA from discovery */
  CONTINUE: 4,
} as const;

export const MAX_STORY_BEAT = STORY_BEAT.CONTINUE;

export interface StoryStepOptions {
  /** Whether this scene asks the learner to make a prediction before experimenting */
  hasPrediction: boolean;
  /** Whether a separate visual result slot is provided (default: true) */
  hasResult?: boolean;
  /** Whether a short discovery takeaway slot is provided (default: true) */
  hasDiscovery?: boolean;
  /** Whether an optional collapsed deep-dive note is provided (default: false) */
  hasDeepDive?: boolean;
  /**
   * Show the continue CTA as soon as the final narrative step (discovery/result)
   * is revealed, avoiding an extra blank click (default: true).
   */
  revealContinueWithDiscovery?: boolean;
  /** Always show the continue CTA from the initial beat (default: false) */
  alwaysAllowContinue?: boolean;
}

export interface StoryStepVisibility {
  readonly beat: number;
  readonly question: boolean;
  readonly predict: boolean;
  readonly experiment: boolean;
  readonly result: boolean;
  readonly discovery: boolean;
  readonly deepDive: boolean;
  readonly continueAction: boolean;
  readonly currentStep: StoryStepId;
}

/**
 * Scenes without a prediction start straight on the experiment step so the
 * learner never stares at a locked screen with no interaction.
 */
export function getInitialStoryBeat(hasPrediction: boolean): number {
  return hasPrediction ? STORY_BEAT.PREDICT : STORY_BEAT.EXPERIMENT;
}

/**
 * Maps a numeric beat index and scene slot presence into explicit boolean
 * visibility flags for each part of the 6-step story template.
 */
export function computeStoryStepVisibility(
  beat: number,
  options: StoryStepOptions
): StoryStepVisibility {
  const {
    hasPrediction,
    hasResult = true,
    hasDiscovery = true,
    hasDeepDive = false,
    revealContinueWithDiscovery = true,
    alwaysAllowContinue = false,
  } = options;

  const minBeat = getInitialStoryBeat(hasPrediction);
  const finiteBeat = Number.isFinite(beat) ? Math.floor(beat) : minBeat;
  const safeBeat = Math.max(minBeat, Math.min(MAX_STORY_BEAT, finiteBeat));

  const experiment = safeBeat >= STORY_BEAT.EXPERIMENT;
  const result = hasResult && safeBeat >= STORY_BEAT.RESULT;

  const discoveryBeat = hasResult ? STORY_BEAT.DISCOVERY : STORY_BEAT.RESULT;
  const discovery = hasDiscovery && safeBeat >= discoveryBeat;

  const lastContentBeat = hasDiscovery
    ? discoveryBeat
    : hasResult
    ? STORY_BEAT.RESULT
    : STORY_BEAT.EXPERIMENT;

  const deepDive = hasDeepDive && safeBeat >= lastContentBeat;

  const continueBeat = revealContinueWithDiscovery
    ? lastContentBeat
    : Math.min(MAX_STORY_BEAT, lastContentBeat + 1);
  const continueAction = alwaysAllowContinue || safeBeat >= continueBeat;

  let currentStep: StoryStepId = hasPrediction ? 'predict' : 'experiment';
  if (safeBeat >= STORY_BEAT.CONTINUE && !revealContinueWithDiscovery) {
    currentStep = 'continue';
  } else if (discovery) {
    currentStep = 'discovery';
  } else if (result) {
    currentStep = 'result';
  } else if (experiment) {
    currentStep = 'experiment';
  }

  return {
    beat: safeBeat,
    question: true,
    predict: hasPrediction,
    experiment,
    result,
    discovery,
    deepDive,
    continueAction,
    currentStep,
  };
}
