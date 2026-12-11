import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { sanitizeStreamPattern } from '../lib/infinityLab';
import { createRandomSeedCode, normalizeSeed } from '../lib/prng';
import {
  buildShareableUrl,
  parseLabUrlParams,
  sanitizeDigitPresetParam,
  sanitizeInfinityEventParam,
  sanitizePiScopeParam,
  sanitizeStreamPresetParam,
  type LabUrlState,
} from '../lib/urlState';
import { defaultSceneRegistry, type SceneRegistry } from './registry';
import {
  DEFAULT_PI_SEARCH_SCOPE,
  markSceneCompleted,
  resetEntireExperience,
  restartChapter,
  restartScene,
  setIsolatedSceneState,
  transitionToChapter,
  transitionToNextScene,
  transitionToPrevScene,
  transitionToScene,
  transitionToStep,
} from './flowEngine';
import {
  getBrowserStorage,
  hydrateInitialExperienceState,
  resolveSceneId,
  savePersistedProgress,
  savePersistedSeed,
} from './persistence';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import type {
  ChapterDefinition,
  ChapterId,
  ExperienceEngineState,
  ExperienceExperimentActions,
  ProbConfig,
  SceneId,
  SceneMetadata,
} from './types';

export const LOCAL_OPT_IN_KEY = 'pi_lab_optin_pattern';

export type ShareStatus = 'idle' | 'copied' | 'failed';

interface ExperienceContextValue {
  registry: SceneRegistry;
  state: ExperienceEngineState;
  currentChapter: ChapterDefinition;
  currentScene: SceneMetadata;
  nextScene: SceneMetadata | undefined;
  prevScene: SceneMetadata | undefined;
  reducedMotion: boolean;
  resumedSessionBanner: boolean;
  dismissResumeBanner: () => void;
  copiedShare: boolean;
  shareStatus: ShareStatus;
  lastShareUrl: string | null;
  clearShareFeedback: () => void;
  shareCurrentState: () => Promise<void>;
  goToScene: (sceneId: SceneId) => void;
  goToChapter: (chapterId: ChapterId) => void;
  goToStep: (stepNumber: number) => void;
  goNext: () => void;
  goPrev: () => void;
  completeScene: (sceneId?: SceneId) => void;
  restartCurrentScene: () => void;
  restartCurrentChapter: () => void;
  resetAll: () => void;
  experimentActions: ExperienceExperimentActions;
  setSceneStateForId: <T>(
    sceneId: SceneId,
    updater: T | ((prev: T | undefined) => T)
  ) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

function resolveUrlSceneParam(
  sceneId: SceneId,
  registry: SceneRegistry
): { step: number; scene?: string } {
  const sc = registry.getSceneById(sceneId);
  const ch = sc ? registry.getChapterById(sc.chapterId) : undefined;
  const step = ch?.stepNumber ?? 1;
  // Emit `scene` when chapter has multiple scenes or active scene isn't chapter's first
  const includeScene = Boolean(
    ch && sc && (ch.sceneIds.length > 1 || ch.sceneIds[0] !== sc.id)
  );
  return {
    step,
    scene: includeScene ? sc?.id : undefined,
  };
}

function buildPrivacySafeUrlPayload(
  engineState: ExperienceEngineState,
  registry: SceneRegistry
): LabUrlState {
  const { step, scene } = resolveUrlSceneParam(
    engineState.navigation.currentSceneId,
    registry
  );
  const chapterId = engineState.navigation.currentChapterId;
  const eventPreset = sanitizeInfinityEventParam(engineState.experiment.infinityEventId);
  const scopePreset = sanitizePiScopeParam(engineState.experiment.piSearchScope);
  const digitPreset = sanitizeDigitPresetParam(engineState.experiment.activeDigitPattern);
  const streamPreset = sanitizeStreamPresetParam(engineState.experiment.streamTargetPattern);

  // Never serialize piSearchQuery or any free-typed custom pattern into URLs.
  return {
    seed: engineState.experiment.seed,
    step,
    scene,
    patternLength: engineState.experiment.probConfig.patternLength,
    sequenceLength: engineState.experiment.probConfig.sequenceLength,
    simulations: engineState.experiment.probConfig.simulations,
    runNumber: engineState.experiment.probConfig.runNumber,
    infinityEventId:
      eventPreset && (chapterId === 'ch3-infinity' || eventPreset !== 'one-in-32')
        ? eventPreset
        : undefined,
    piSearchScope:
      scopePreset !== undefined &&
      (chapterId === 'ch5-pi' || scopePreset !== DEFAULT_PI_SEARCH_SCOPE)
        ? scopePreset
        : undefined,
    digitPatternPreset:
      digitPreset && (chapterId === 'ch2-digits' || digitPreset !== '123')
        ? digitPreset
        : undefined,
    streamPatternPreset:
      streamPreset && (chapterId === 'ch4-infinite-random' || streamPreset !== '777')
        ? streamPreset
        : undefined,
  };
}

export const ExperienceProvider: React.FC<{
  children: React.ReactNode;
  registry?: SceneRegistry;
}> = ({ children, registry = defaultSceneRegistry }) => {
  const storage = useMemo(() => getBrowserStorage(), []);
  const initialHydrated = useMemo(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return hydrateInitialExperienceState(search, storage, registry);
  }, [storage, registry]);

  const [state, setState] = useState<ExperienceEngineState>(initialHydrated.state);
  const [resumedSessionBanner, setResumedSessionBanner] = useState<boolean>(
    initialHydrated.resumedFromSavedProgress
  );
  const [shareStatus, setShareStatus] = useState<ShareStatus>('idle');
  const [lastShareUrl, setLastShareUrl] = useState<string | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const skipNextReplaceRef = useRef(false);
  const prevSceneIdRef = useRef<SceneId>(initialHydrated.state.navigation.currentSceneId);
  const shareTimerRef = useRef<number | null>(null);

  const clearShareFeedback = useCallback(() => {
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    setShareStatus('idle');
    setLastShareUrl(null);
  }, []);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  // Persist ONLY durable user progress and seed (never temporary scene/animation state)
  useEffect(() => {
    savePersistedSeed(state.experiment.seed, storage);
    savePersistedProgress(state.progress, storage, registry);
  }, [state.experiment.seed, state.progress, storage, registry]);

  // Initialize URL on mount (subpath-safe relative query string)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload = buildPrivacySafeUrlPayload(initialHydrated.state, registry);
    const initialUrl = buildShareableUrl(payload);
    window.history.replaceState(
      { step: payload.step, sceneId: initialHydrated.state.navigation.currentSceneId },
      '',
      initialUrl
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize URL on navigation or non-personal simulation setting changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (skipNextReplaceRef.current) {
      skipNextReplaceRef.current = false;
      prevSceneIdRef.current = state.navigation.currentSceneId;
      return;
    }

    const payload = buildPrivacySafeUrlPayload(state, registry);
    const nextUrl = buildShareableUrl(payload);

    const sceneChanged = prevSceneIdRef.current !== state.navigation.currentSceneId;
    prevSceneIdRef.current = state.navigation.currentSceneId;

    if (sceneChanged) {
      window.history.pushState(
        { step: payload.step, sceneId: state.navigation.currentSceneId },
        '',
        nextUrl
      );
      clearShareFeedback();
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    } else {
      window.history.replaceState(
        { step: payload.step, sceneId: state.navigation.currentSceneId },
        '',
        nextUrl
      );
    }
  }, [
    state.navigation.currentSceneId,
    state.navigation.currentChapterId,
    state.experiment.seed,
    state.experiment.probConfig,
    state.experiment.infinityEventId,
    state.experiment.piSearchScope,
    state.experiment.activeDigitPattern,
    state.experiment.streamTargetPattern,
    registry,
    reducedMotion,
    clearShareFeedback,
  ]);

  // Handle browser Back / Forward buttons (including legacy bookmarked scene IDs)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = parseLabUrlParams(window.location.search);
      skipNextReplaceRef.current = true;
      setState((prev) => {
        let next = prev;
        const resolvedScene = resolveSceneId(parsed.scene, registry);
        if (resolvedScene) {
          next = transitionToScene(next, resolvedScene, registry);
        } else {
          next = transitionToStep(next, parsed.step, registry);
        }
        return {
          ...next,
          experiment: {
            ...next.experiment,
            seed: parsed.seed,
            probConfig: {
              patternLength:
                parsed.digitPatternPreset?.length ??
                parsed.patternLength ??
                next.experiment.probConfig.patternLength,
              sequenceLength: parsed.sequenceLength ?? next.experiment.probConfig.sequenceLength,
              simulations: parsed.simulations ?? next.experiment.probConfig.simulations,
              runNumber: parsed.runNumber ?? next.experiment.probConfig.runNumber,
            },
            infinityEventId: parsed.infinityEventId ?? next.experiment.infinityEventId,
            piSearchScope: parsed.piSearchScope ?? next.experiment.piSearchScope,
            activeDigitPattern: parsed.digitPatternPreset ?? next.experiment.activeDigitPattern,
            streamTargetPattern: parsed.streamPatternPreset ?? next.experiment.streamTargetPattern,
          },
        };
      });
      clearShareFeedback();
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [registry, reducedMotion, clearShareFeedback]);

  const goToScene = useCallback(
    (sceneId: SceneId) => {
      setResumedSessionBanner(false);
      setState((prev) => transitionToScene(prev, sceneId, registry));
    },
    [registry]
  );

  const goToChapter = useCallback(
    (chapterId: ChapterId) => {
      setResumedSessionBanner(false);
      setState((prev) => transitionToChapter(prev, chapterId, registry));
    },
    [registry]
  );

  const goToStep = useCallback(
    (stepNumber: number) => {
      setResumedSessionBanner(false);
      setState((prev) => transitionToStep(prev, stepNumber, registry));
    },
    [registry]
  );

  const goNext = useCallback(() => {
    setResumedSessionBanner(false);
    setState((prev) => transitionToNextScene(prev, registry));
  }, [registry]);

  const goPrev = useCallback(() => {
    setResumedSessionBanner(false);
    setState((prev) => transitionToPrevScene(prev, registry));
  }, [registry]);

  const completeScene = useCallback(
    (sceneId?: SceneId) => {
      setState((prev) =>
        markSceneCompleted(prev, sceneId ?? prev.navigation.currentSceneId, registry)
      );
    },
    [registry]
  );

  const restartCurrentScene = useCallback(() => {
    setState((prev) => restartScene(prev, prev.navigation.currentSceneId, registry));
  }, [registry]);

  const restartCurrentChapter = useCallback(() => {
    setState((prev) => restartChapter(prev, prev.navigation.currentChapterId, registry));
  }, [registry]);

  const resetAll = useCallback(() => {
    setResumedSessionBanner(false);
    setState((prev) => resetEntireExperience(prev, registry));
    try {
      storage?.removeItem(LOCAL_OPT_IN_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [registry, storage]);

  const setSeed = useCallback((newSeed: string) => {
    const normalized = normalizeSeed(newSeed);
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, seed: normalized },
    }));
  }, []);

  const generateNewSeed = useCallback(() => {
    const fresh = createRandomSeedCode();
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, seed: fresh },
    }));
  }, []);

  const setProbConfig = useCallback((cfg: ProbConfig) => {
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, probConfig: cfg },
    }));
  }, []);

  const setActiveDigitPattern = useCallback((pattern: string) => {
    const cleaned = sanitizeStreamPattern(pattern, 6);
    setState((prev) => ({
      ...prev,
      experiment: {
        ...prev.experiment,
        activeDigitPattern: cleaned,
        probConfig:
          cleaned.length >= 1
            ? { ...prev.experiment.probConfig, patternLength: cleaned.length }
            : prev.experiment.probConfig,
      },
    }));
  }, []);

  const setInfinityEventId = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, infinityEventId: eventId },
    }));
  }, []);

  const setStreamTargetPattern = useCallback((pattern: string) => {
    const cleaned = sanitizeStreamPattern(pattern, 6);
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, streamTargetPattern: cleaned },
    }));
  }, []);

  const setPiSearchQuery = useCallback((query: string) => {
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, piSearchQuery: query },
    }));
  }, []);

  const setPiSearchScope = useCallback((scope: number) => {
    const safeScope = Number.isFinite(scope)
      ? Math.max(10_000, Math.min(100_000, Math.floor(scope)))
      : 100_000;
    setState((prev) => ({
      ...prev,
      experiment: { ...prev.experiment, piSearchScope: safeScope },
    }));
  }, []);

  const investigatePatternInPi = useCallback(
    (pattern: string) => {
      setResumedSessionBanner(false);
      setState((prev) => {
        const withQuery: ExperienceEngineState = {
          ...prev,
          experiment: { ...prev.experiment, piSearchQuery: pattern },
        };
        const piScene = registry.getFirstSceneOfChapter('ch5-pi');
        return piScene ? transitionToScene(withQuery, piScene.id, registry) : withQuery;
      });
    },
    [registry]
  );

  const shareCurrentState = useCallback(async () => {
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    const payload = buildPrivacySafeUrlPayload(state, registry);
    const shareUrl = buildShareableUrl(
      payload,
      typeof window !== 'undefined' ? window.location.href : undefined
    );
    setLastShareUrl(shareUrl);

    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus('copied');
      shareTimerRef.current = window.setTimeout(() => {
        setShareStatus('idle');
        shareTimerRef.current = null;
      }, 2400);
    } catch {
      setShareStatus('failed');
    }
  }, [state, registry]);

  const setSceneStateForId = useCallback(
    <T,>(sceneId: SceneId, updater: T | ((prev: T | undefined) => T)) => {
      setState((prev) => setIsolatedSceneState(prev, sceneId, updater, registry));
    },
    [registry]
  );

  const currentScene =
    registry.getSceneById(state.navigation.currentSceneId) ?? registry.scenes[0];
  const currentChapter =
    registry.getChapterById(currentScene.chapterId) ?? registry.chapters[0];
  const nextScene = registry.getNextScene(currentScene.id);
  const prevScene = registry.getPrevScene(currentScene.id);

  const experimentActions = useMemo<ExperienceExperimentActions>(
    () => ({
      setSeed,
      generateNewSeed,
      setProbConfig,
      setActiveDigitPattern,
      setInfinityEventId,
      setStreamTargetPattern,
      setPiSearchQuery,
      setPiSearchScope,
      investigatePatternInPi,
    }),
    [
      setSeed,
      generateNewSeed,
      setProbConfig,
      setActiveDigitPattern,
      setInfinityEventId,
      setStreamTargetPattern,
      setPiSearchQuery,
      setPiSearchScope,
      investigatePatternInPi,
    ]
  );

  const value = useMemo<ExperienceContextValue>(
    () => ({
      registry,
      state,
      currentChapter,
      currentScene,
      nextScene,
      prevScene,
      reducedMotion,
      resumedSessionBanner,
      dismissResumeBanner: () => setResumedSessionBanner(false),
      copiedShare: shareStatus === 'copied',
      shareStatus,
      lastShareUrl,
      clearShareFeedback,
      shareCurrentState,
      goToScene,
      goToChapter,
      goToStep,
      goNext,
      goPrev,
      completeScene,
      restartCurrentScene,
      restartCurrentChapter,
      resetAll,
      experimentActions,
      setSceneStateForId,
    }),
    [
      registry,
      state,
      currentChapter,
      currentScene,
      nextScene,
      prevScene,
      reducedMotion,
      resumedSessionBanner,
      shareStatus,
      lastShareUrl,
      clearShareFeedback,
      shareCurrentState,
      goToScene,
      goToChapter,
      goToStep,
      goNext,
      goPrev,
      completeScene,
      restartCurrentScene,
      restartCurrentChapter,
      resetAll,
      experimentActions,
      setSceneStateForId,
    ]
  );

  return (
    <ExperienceContext.Provider value={value}>
      {children}
    </ExperienceContext.Provider>
  );
};

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used inside ExperienceProvider');
  }
  return ctx;
}
