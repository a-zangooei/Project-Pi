/**
 * Pure Experience Flow Controller Engine
 *
 * Manages deterministic transitions, progression, scene state isolation,
 * and reset semantics across all 4 experience state layers.
 */

import { DEFAULT_SEED, normalizeSeed } from '../lib/prng';
import type { SceneRegistry } from './registry';
import { defaultSceneRegistry } from './registry';
import type {
  ChapterId,
  ExperienceEngineState,
  ProbConfig,
  ProgressState,
  SceneId,
  SceneTransitionDirection,
  SharedExperimentState,
} from './types';

export const DEFAULT_PROB_CONFIG: ProbConfig = {
  patternLength: 3,
  sequenceLength: 1000,
  simulations: 100,
  runNumber: 1,
};

export const DEFAULT_PI_QUERY = '800102';
export const DEFAULT_PI_SEARCH_SCOPE = 100_000;

export interface TransitionValidationResult {
  valid: boolean;
  reason?: string;
  targetSceneId?: SceneId;
  targetChapterId?: ChapterId;
  direction?: SceneTransitionDirection;
}

export function createInitialProgressState(
  registry: SceneRegistry = defaultSceneRegistry
): ProgressState {
  const firstScene = registry.scenes[0]?.id ?? 'ch0-opening-main';
  return {
    completedSceneIds: [],
    completedChapterIds: [],
    lastVisitedSceneId: firstScene,
    lastUpdatedAt: 0,
  };
}

export function createInitialExperimentState(
  overrides?: Partial<SharedExperimentState>
): SharedExperimentState {
  return {
    seed: normalizeSeed(overrides?.seed ?? DEFAULT_SEED),
    probConfig: overrides?.probConfig
      ? { ...overrides.probConfig }
      : { ...DEFAULT_PROB_CONFIG },
    activeDigitPattern: overrides?.activeDigitPattern ?? '123',
    infinityEventId: overrides?.infinityEventId ?? 'one-in-32',
    streamTargetPattern: overrides?.streamTargetPattern ?? '777',
    piSearchQuery: overrides?.piSearchQuery ?? DEFAULT_PI_QUERY,
    piSearchScope: overrides?.piSearchScope ?? DEFAULT_PI_SEARCH_SCOPE,
    resetNonce: overrides?.resetNonce ?? 0,
  };
}

export function createInitialEngineState(
  options?: {
    initialSceneId?: SceneId;
    initialStep?: number;
    progress?: Partial<ProgressState>;
    experiment?: Partial<SharedExperimentState>;
  },
  registry: SceneRegistry = defaultSceneRegistry
): ExperienceEngineState {
  const fallbackScene = registry.scenes[0];
  if (!fallbackScene) {
    throw new Error('SceneRegistry must contain at least one scene');
  }

  let resolvedScene = fallbackScene;
  if (options?.initialSceneId) {
    const byId = registry.getSceneById(options.initialSceneId);
    if (byId) resolvedScene = byId;
  } else if (options?.initialStep !== undefined) {
    const byStep = registry.getFirstSceneOfStep(options.initialStep);
    if (byStep) resolvedScene = byStep;
  }

  const baseProgress = createInitialProgressState(registry);
  const completedSceneIds = Array.isArray(options?.progress?.completedSceneIds)
    ? Array.from(new Set(options.progress.completedSceneIds.filter((id) => registry.isValidSceneId(id))))
    : baseProgress.completedSceneIds;
  const completedChapterIds = Array.isArray(options?.progress?.completedChapterIds)
    ? Array.from(
        new Set(
          options.progress.completedChapterIds.filter((id) => Boolean(registry.getChapterById(id)))
        )
      )
    : baseProgress.completedChapterIds;

  return {
    navigation: {
      currentChapterId: resolvedScene.chapterId,
      currentSceneId: resolvedScene.id,
      transitionDirection: 'jump',
      transitionKey: 0,
    },
    progress: {
      completedSceneIds,
      completedChapterIds,
      lastVisitedSceneId: resolvedScene.id,
      lastUpdatedAt: options?.progress?.lastUpdatedAt ?? 0,
    },
    sceneStates: {},
    experiment: createInitialExperimentState(options?.experiment),
  };
}

export function validateSceneTransition(
  state: ExperienceEngineState,
  targetSceneId: SceneId,
  registry: SceneRegistry = defaultSceneRegistry
): TransitionValidationResult {
  const target = registry.getSceneById(targetSceneId);
  if (!target) {
    return { valid: false, reason: `Unknown scene: ${targetSceneId}` };
  }

  const currentIdx = registry.getSceneGlobalIndex(state.navigation.currentSceneId);
  const targetIdx = registry.getSceneGlobalIndex(targetSceneId);

  if (targetSceneId === state.navigation.currentSceneId) {
    return {
      valid: false,
      reason: 'Already on target scene',
      targetSceneId,
      targetChapterId: target.chapterId,
    };
  }

  const isCompleted = state.progress.completedSceneIds.includes(targetSceneId);
  if (!isCompleted && target.canRevisit === false && targetIdx < currentIdx) {
    return { valid: false, reason: 'Target scene cannot be revisited' };
  }

  const direction: SceneTransitionDirection =
    targetIdx === currentIdx + 1
      ? 'forward'
      : targetIdx === currentIdx - 1
      ? 'backward'
      : 'jump';

  return {
    valid: true,
    targetSceneId: target.id,
    targetChapterId: target.chapterId,
    direction,
  };
}

export function transitionToScene(
  state: ExperienceEngineState,
  targetSceneId: SceneId,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const check = validateSceneTransition(state, targetSceneId, registry);
  if (!check.valid || !check.targetSceneId || !check.targetChapterId) {
    return state;
  }

  return {
    ...state,
    navigation: {
      currentChapterId: check.targetChapterId,
      currentSceneId: check.targetSceneId,
      transitionDirection: check.direction ?? 'jump',
      transitionKey: state.navigation.transitionKey + 1,
    },
    progress: {
      ...state.progress,
      lastVisitedSceneId: check.targetSceneId,
      lastUpdatedAt: now,
    },
  };
}

export function transitionToNextScene(
  state: ExperienceEngineState,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const next = registry.getNextScene(state.navigation.currentSceneId);
  if (!next) return state;
  return transitionToScene(state, next.id, registry, now);
}

export function transitionToPrevScene(
  state: ExperienceEngineState,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const prev = registry.getPrevScene(state.navigation.currentSceneId);
  if (!prev) return state;
  return transitionToScene(state, prev.id, registry, now);
}

export function transitionToChapter(
  state: ExperienceEngineState,
  chapterId: ChapterId,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const firstScene = registry.getFirstSceneOfChapter(chapterId);
  if (!firstScene) return state;
  return transitionToScene(state, firstScene.id, registry, now);
}

export function transitionToStep(
  state: ExperienceEngineState,
  stepNumber: number,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const firstScene = registry.getFirstSceneOfStep(stepNumber);
  if (!firstScene) return state;
  return transitionToScene(state, firstScene.id, registry, now);
}

export function markSceneCompleted(
  state: ExperienceEngineState,
  sceneId: SceneId,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const sc = registry.getSceneById(sceneId);
  if (!sc) return state;

  const nextCompletedScenes = state.progress.completedSceneIds.includes(sceneId)
    ? state.progress.completedSceneIds
    : [...state.progress.completedSceneIds, sceneId];

  const chapter = registry.getChapterById(sc.chapterId);
  let nextCompletedChapters = state.progress.completedChapterIds;

  if (chapter) {
    const allChapterScenesDone = chapter.sceneIds.every((id) =>
      nextCompletedScenes.includes(id)
    );
    if (allChapterScenesDone && !nextCompletedChapters.includes(chapter.id)) {
      nextCompletedChapters = [...nextCompletedChapters, chapter.id];
    }
  }

  if (
    nextCompletedScenes === state.progress.completedSceneIds &&
    nextCompletedChapters === state.progress.completedChapterIds
  ) {
    return state;
  }

  return {
    ...state,
    progress: {
      ...state.progress,
      completedSceneIds: nextCompletedScenes,
      completedChapterIds: nextCompletedChapters,
      lastUpdatedAt: now,
    },
  };
}

export function setIsolatedSceneState<T>(
  state: ExperienceEngineState,
  sceneId: SceneId,
  updater: T | ((prev: T | undefined) => T),
  registry: SceneRegistry = defaultSceneRegistry
): ExperienceEngineState {
  if (!registry.isValidSceneId(sceneId)) return state;
  const prev = state.sceneStates[sceneId] as T | undefined;
  const nextValue =
    typeof updater === 'function'
      ? (updater as (p: T | undefined) => T)(prev)
      : updater;

  if (Object.is(prev, nextValue)) return state;

  return {
    ...state,
    sceneStates: {
      ...state.sceneStates,
      [sceneId]: nextValue,
    },
  };
}

export function restartScene(
  state: ExperienceEngineState,
  sceneId: SceneId,
  registry: SceneRegistry = defaultSceneRegistry
): ExperienceEngineState {
  const sc = registry.getSceneById(sceneId);
  if (!sc) return state;
  const { [sceneId]: _removed, ...restSceneStates } = state.sceneStates;
  return {
    ...state,
    navigation: {
      ...state.navigation,
      currentChapterId: sc.chapterId,
      currentSceneId: sc.id,
      transitionDirection: 'reset',
      transitionKey: state.navigation.transitionKey + 1,
    },
    sceneStates: restSceneStates,
  };
}

export function restartChapter(
  state: ExperienceEngineState,
  chapterId: ChapterId,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const ch = registry.getChapterById(chapterId);
  if (!ch || ch.sceneIds.length === 0) return state;
  const firstSceneId = ch.sceneIds[0];

  const nextSceneStates = { ...state.sceneStates };
  for (const sId of ch.sceneIds) {
    delete nextSceneStates[sId];
  }

  return {
    ...state,
    navigation: {
      currentChapterId: ch.id,
      currentSceneId: firstSceneId,
      transitionDirection: 'reset',
      transitionKey: state.navigation.transitionKey + 1,
    },
    progress: {
      ...state.progress,
      lastVisitedSceneId: firstSceneId,
      lastUpdatedAt: now,
    },
    sceneStates: nextSceneStates,
  };
}

export function resetEntireExperience(
  state: ExperienceEngineState,
  registry: SceneRegistry = defaultSceneRegistry,
  now = Date.now()
): ExperienceEngineState {
  const firstScene = registry.scenes[0];
  if (!firstScene) return state;
  return {
    navigation: {
      currentChapterId: firstScene.chapterId,
      currentSceneId: firstScene.id,
      transitionDirection: 'reset',
      transitionKey: state.navigation.transitionKey + 1,
    },
    progress: {
      completedSceneIds: [],
      completedChapterIds: [],
      lastVisitedSceneId: firstScene.id,
      lastUpdatedAt: now,
    },
    sceneStates: {},
    experiment: createInitialExperimentState({
      resetNonce: state.experiment.resetNonce + 1,
    }),
  };
}
