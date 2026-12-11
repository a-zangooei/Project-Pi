/**
 * Core Scene-Based Experience Types
 *
 * Separates the architecture into four distinct state layers:
 * 1. Navigation state (active chapter, active scene, transition metadata)
 * 2. Persistent user progress (completed scenes/chapters, last visited scene)
 * 3. Temporary scene interaction state (isolated per scene ID)
 * 4. Shared scientific experiment state (seed, probability lab config, Pi search query)
 */

export type ChapterId =
  | 'ch0-opening'
  | 'ch1-coin'
  | 'ch2-digits'
  | 'ch3-infinity'
  | 'ch4-infinite-random'
  | 'ch5-pi'
  | 'ch6-meaning'
  | 'ch7-final-lab';

export type SceneId = string;

export type SceneTransitionDirection = 'forward' | 'backward' | 'jump' | 'reset';

export type ScenePresentationMode =
  | 'stage'
  | 'centered'
  | 'split'
  | 'immersive'
  | 'focused';

export type SceneCompletionMode = 'immediate' | 'interaction' | 'explicit';

export type SceneTransitionEffect = 'fade' | 'slide' | 'none';

export interface SceneTransitionConfig {
  effect?: SceneTransitionEffect;
  durationMs?: number;
}

export interface SceneMetadata {
  readonly id: SceneId;
  readonly chapterId: ChapterId;
  readonly orderInChapter: number;
  /** Human-readable Persian title shown to learners (never expose technical IDs) */
  readonly title: string;
  /** Optional short guiding question for the scene */
  readonly prompt?: string;
  readonly presentation?: ScenePresentationMode;
  readonly completionMode?: SceneCompletionMode;
  readonly canRevisit?: boolean;
  readonly supportsReset?: boolean;
  /** Optional natural Persian label for contextual continuation */
  readonly continueLabel?: string;
  /** Optional natural Persian label for returning to previous scene */
  readonly backLabel?: string;
  /** When true, the scene manages its own primary forward transition CTA inline */
  readonly hideDefaultFooterNext?: boolean;
  readonly transition?: SceneTransitionConfig;
}

export interface ChapterDefinition {
  readonly id: ChapterId;
  /** 1-based step index (1..7) for backward-compatible URL & progress mapping */
  readonly stepNumber: number;
  /** 0-based legacy lesson number (0..6) */
  readonly lessonNumber: number;
  readonly shortTitle: string;
  readonly questionTitle: string;
  readonly sceneIds: readonly SceneId[];
}

export interface ProbConfig {
  patternLength: number;
  sequenceLength: number;
  simulations: number;
  runNumber: number;
}

/**
 * Layer 1: Navigation State (ephemeral UI position & transition)
 */
export interface NavigationState {
  currentChapterId: ChapterId;
  currentSceneId: SceneId;
  transitionDirection: SceneTransitionDirection;
  transitionKey: number;
}

/**
 * Layer 2: Persistent User Progress (stored in localStorage)
 */
export interface ProgressState {
  completedSceneIds: SceneId[];
  completedChapterIds: ChapterId[];
  lastVisitedSceneId: SceneId;
  lastUpdatedAt: number;
}

/**
 * Layer 3: Isolated Per-Scene Temporary Interaction State
 */
export type SceneStateStore = Record<SceneId, unknown>;

/**
 * Layer 4: Shared Scientific Experiment State (seed + reproducible lab parameters)
 */
export interface SharedExperimentState {
  seed: string;
  probConfig: ProbConfig;
  activeDigitPattern?: string;
  infinityEventId?: string;
  streamTargetPattern?: string;
  piSearchQuery: string;
  piSearchScope?: number;
  resetNonce: number;
}

export interface ExperienceEngineState {
  navigation: NavigationState;
  progress: ProgressState;
  sceneStates: SceneStateStore;
  experiment: SharedExperimentState;
}

export interface ExperienceExperimentActions {
  setSeed: (seed: string) => void;
  generateNewSeed: () => void;
  setProbConfig: (cfg: ProbConfig) => void;
  setActiveDigitPattern: (pattern: string) => void;
  setInfinityEventId: (eventId: string) => void;
  setStreamTargetPattern: (pattern: string) => void;
  setPiSearchQuery: (query: string) => void;
  setPiSearchScope: (scope: number) => void;
  investigatePatternInPi: (pattern: string) => void;
}

export interface SceneLifecycleHooks {
  onEnter?: () => void;
  onExit?: () => void;
}

export interface SceneComponentProps<TSceneState = unknown> {
  sceneMeta: SceneMetadata;
  chapter: ChapterDefinition;
  experiment: SharedExperimentState;
  experimentActions: ExperienceExperimentActions;
  sceneState: TSceneState | undefined;
  setSceneState: (
    updater: TSceneState | ((prev: TSceneState | undefined) => TSceneState)
  ) => void;
  resetSceneState: () => void;
  isCompleted: boolean;
  markCompleted: () => void;
  canGoNext: boolean;
  canGoPrev: boolean;
  goNext: () => void;
  goPrev: () => void;
  goToScene: (sceneId: SceneId) => void;
  onOpenSeedDrawer?: () => void;
  reducedMotion: boolean;
}
