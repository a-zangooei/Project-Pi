/**
 * Persistence & Session Restoration Adapter
 *
 * Strictly persists ONLY:
 * - Persistent user progress (completed scenes/chapters, last visited scene)
 * - Shared experiment seed (not temporary UI/animation state)
 *
 * Includes backward-compatible migration from legacy v2 localStorage keys
 * (pi_lab_step_v2, pi_lab_completed_v2) and safe in-memory fallback.
 */

import { DEFAULT_SEED, normalizeSeed } from '../lib/prng';
import { clampStep, parseLabUrlParams } from '../lib/urlState';
import type { SceneRegistry } from './registry';
import { defaultSceneRegistry } from './registry';
import { createInitialEngineState, createInitialProgressState, DEFAULT_PROB_CONFIG } from './flowEngine';
import type { ChapterId, ExperienceEngineState, ProgressState, SceneId } from './types';

export const STORAGE_SEED_KEY = 'pi_lab_seed_v1';
export const STORAGE_PROGRESS_KEY = 'pi_lab_progress_v3';
export const LEGACY_STORAGE_STEP_KEY = 'pi_lab_step_v2';
export const LEGACY_STORAGE_COMPLETED_KEY = 'pi_lab_completed_v2';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted iframes/contexts
  }
  return null;
}

const LEGACY_SCENE_ID_MAP: Record<string, SceneId> = {
  'ch1-coin-main': 'ch1-endless-sequence',
  'ch2-digits-main': 'ch2-dice-rolls',
  'ch3-infinity-main': 'ch3-wait-single-digit',
  'ch3-inf-challenge': 'ch3-wait-single-digit',
  'ch3-inf-opportunities': 'ch3-wait-multi-digit',
  'ch3-inf-result': 'ch3-wait-rare-ladder',
  'ch3-inf-boundary': 'ch3-wait-finite-limits',
  'ch3-inf-doorway': 'ch3-wait-finite-limits',
  'ch4-infinite-random-main': 'ch4-hidden-message',
  'ch4-stream-intro': 'ch4-hidden-message',
  'ch4-stream-search': 'ch4-hidden-all-patterns',
  'ch4-stream-rare': 'ch4-hidden-message',
  'ch4-stream-meaning': 'ch4-hidden-infinite-secret',
  'ch4-stream-discovery': 'ch4-hidden-prob-one',
  'ch5-pi-main': 'ch5-pi-revisit',
  'ch5-pi-choose': 'ch5-pi-all-numbers',
  'ch5-pi-scan': 'ch5-pi-all-numbers',
  'ch5-pi-found': 'ch5-pi-all-numbers',
  'ch5-pi-missing': 'ch5-pi-all-numbers',
  'ch5-pi-limits': 'ch5-pi-unknown-wrap',
  'ch6-meaning-main': 'ch6-hidden-number',
  'ch6-meaning-familiar': 'ch6-hidden-number',
  'ch6-meaning-multiple': 'ch6-hidden-meaning',
  'ch6-meaning-factory': 'ch6-hidden-meaning',
  'ch6-meaning-message': 'ch6-hidden-meaning',
  'ch6-meaning-finale': 'ch6-hidden-wrap',
};

export function resolveSceneId(
  rawId: string | undefined,
  registry: SceneRegistry = defaultSceneRegistry
): SceneId | undefined {
  if (!rawId) return undefined;
  if (registry.isValidSceneId(rawId)) return rawId;
  const mapped = LEGACY_SCENE_ID_MAP[rawId];
  if (mapped && registry.isValidSceneId(mapped)) return mapped;
  return undefined;
}

export function loadPersistedProgress(
  storage: StorageAdapter | null = getBrowserStorage(),
  registry: SceneRegistry = defaultSceneRegistry
): ProgressState | null {
  if (!storage) return null;

  try {
    const rawV3 = storage.getItem(STORAGE_PROGRESS_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<ProgressState>;
      if (parsed && typeof parsed === 'object') {
        const completedSceneIds = Array.isArray(parsed.completedSceneIds)
          ? parsed.completedSceneIds
              .filter((id): id is string => typeof id === 'string')
              .map((id) => resolveSceneId(id, registry))
              .filter((id): id is SceneId => Boolean(id))
          : [];
        const completedChapterIds = Array.isArray(parsed.completedChapterIds)
          ? Array.from(
              new Set(
                parsed.completedChapterIds.filter(
                  (id): id is ChapterId =>
                    typeof id === 'string' && Boolean(registry.getChapterById(id as ChapterId))
                )
              )
            )
          : [];
        const resolvedLast =
          typeof parsed.lastVisitedSceneId === 'string'
            ? resolveSceneId(parsed.lastVisitedSceneId, registry)
            : undefined;
        const lastVisitedSceneId =
          resolvedLast ?? registry.scenes[0]?.id ?? 'ch0-opening-main';

        return {
          completedSceneIds: Array.from(new Set(completedSceneIds)),
          completedChapterIds,
          lastVisitedSceneId,
          lastUpdatedAt: typeof parsed.lastUpdatedAt === 'number' ? parsed.lastUpdatedAt : 0,
        };
      }
    }

    // Legacy migration from v2 keys
    const legacyStepRaw = storage.getItem(LEGACY_STORAGE_STEP_KEY);
    const legacyCompletedRaw = storage.getItem(LEGACY_STORAGE_COMPLETED_KEY);

    if (legacyStepRaw || legacyCompletedRaw) {
      const base = createInitialProgressState(registry);
      const stepNum = legacyStepRaw ? clampStep(Number(legacyStepRaw)) : 1;
      const lastScene = registry.getFirstSceneOfStep(stepNum)?.id ?? base.lastVisitedSceneId;

      const completedSceneIds: SceneId[] = [];
      const completedChapterIds: ChapterId[] = [];

      if (legacyCompletedRaw) {
        const parsedSteps = JSON.parse(legacyCompletedRaw);
        if (Array.isArray(parsedSteps)) {
          for (const s of parsedSteps) {
            if (Number.isInteger(s)) {
              const ch = registry.getChapterByStep(s);
              if (ch) {
                if (!completedChapterIds.includes(ch.id)) {
                  completedChapterIds.push(ch.id);
                }
                for (const scId of ch.sceneIds) {
                  if (!completedSceneIds.includes(scId)) {
                    completedSceneIds.push(scId);
                  }
                }
              }
            }
          }
        }
      }

      return {
        completedSceneIds,
        completedChapterIds,
        lastVisitedSceneId: lastScene,
        lastUpdatedAt: 0,
      };
    }
  } catch {
    // Ignore malformed JSON or storage errors
  }

  return null;
}

export function savePersistedProgress(
  progress: ProgressState,
  storage: StorageAdapter | null = getBrowserStorage(),
  registry: SceneRegistry = defaultSceneRegistry
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    // Keep legacy v2 keys mirrored for safe rollback/interop
    const lastScene = registry.getSceneById(progress.lastVisitedSceneId);
    const lastChapter = lastScene ? registry.getChapterById(lastScene.chapterId) : undefined;
    if (lastChapter) {
      storage.setItem(LEGACY_STORAGE_STEP_KEY, String(lastChapter.stepNumber));
    }
    const completedSteps = progress.completedChapterIds
      .map((chId) => registry.getChapterById(chId)?.stepNumber)
      .filter((n): n is number => typeof n === 'number');
    storage.setItem(LEGACY_STORAGE_COMPLETED_KEY, JSON.stringify(completedSteps));
  } catch {
    // Ignore quota errors
  }
}

export function loadPersistedSeed(
  storage: StorageAdapter | null = getBrowserStorage()
): string {
  if (!storage) return DEFAULT_SEED;
  try {
    const raw = storage.getItem(STORAGE_SEED_KEY);
    return raw ? normalizeSeed(raw) : DEFAULT_SEED;
  } catch {
    return DEFAULT_SEED;
  }
}

export function savePersistedSeed(
  seed: string,
  storage: StorageAdapter | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_SEED_KEY, normalizeSeed(seed));
  } catch {
    // Ignore quota errors
  }
}

export interface HydratedExperienceResult {
  state: ExperienceEngineState;
  resumedFromSavedProgress: boolean;
}

/**
 * Hydrates initial engine state combining URL parameters (highest priority for shared links)
 * and persisted progress/seed in storage (for resuming unfinished experiences).
 */
export function hydrateInitialExperienceState(
  search: string,
  storage: StorageAdapter | null = getBrowserStorage(),
  registry: SceneRegistry = defaultSceneRegistry
): HydratedExperienceResult {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hasUrlSeed = params.has('seed');
  const hasUrlLocation = params.has('scene') || params.has('step') || params.has('lesson');
  const urlParsed = parseLabUrlParams(search);

  const savedSeed = loadPersistedSeed(storage);
  const savedProgress = loadPersistedProgress(storage, registry);

  const resolvedSeed = hasUrlSeed ? urlParsed.seed : savedSeed;

  let initialSceneId: SceneId | undefined;
  let resumedFromSavedProgress = false;

  if (hasUrlLocation) {
    const resolvedUrlScene = resolveSceneId(urlParsed.scene, registry);
    if (resolvedUrlScene) {
      const targetScene = registry.getSceneById(resolvedUrlScene);
      const targetChapter = targetScene ? registry.getChapterById(targetScene.chapterId) : undefined;
      // Ensure scene matches step if both provided, or prefer valid scene
      if (!params.has('step') || targetChapter?.stepNumber === urlParsed.step) {
        initialSceneId = resolvedUrlScene;
      }
    }
    if (!initialSceneId) {
      initialSceneId = registry.getFirstSceneOfStep(urlParsed.step)?.id;
    }
  } else if (savedProgress) {
    initialSceneId = savedProgress.lastVisitedSceneId;
    const firstSceneId = registry.scenes[0]?.id;
    resumedFromSavedProgress =
      initialSceneId !== firstSceneId || savedProgress.completedSceneIds.length > 0;
  }

  const state = createInitialEngineState(
    {
      initialSceneId,
      initialStep: urlParsed.step,
      progress: savedProgress ?? undefined,
      experiment: {
        seed: resolvedSeed,
        probConfig: {
          patternLength:
            urlParsed.digitPatternPreset?.length ??
            urlParsed.patternLength ??
            DEFAULT_PROB_CONFIG.patternLength,
          sequenceLength: urlParsed.sequenceLength ?? DEFAULT_PROB_CONFIG.sequenceLength,
          simulations: urlParsed.simulations ?? DEFAULT_PROB_CONFIG.simulations,
          runNumber: urlParsed.runNumber ?? DEFAULT_PROB_CONFIG.runNumber,
        },
        ...(urlParsed.infinityEventId ? { infinityEventId: urlParsed.infinityEventId } : {}),
        ...(urlParsed.piSearchScope !== undefined
          ? { piSearchScope: urlParsed.piSearchScope }
          : {}),
        ...(urlParsed.digitPatternPreset
          ? { activeDigitPattern: urlParsed.digitPatternPreset }
          : {}),
        ...(urlParsed.streamPatternPreset
          ? { streamTargetPattern: urlParsed.streamPatternPreset }
          : {}),
      },
    },
    registry
  );

  return {
    state,
    resumedFromSavedProgress,
  };
}
