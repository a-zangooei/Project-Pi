import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRandomSeedCode, normalizeSeed } from '../lib/prng';
import { buildShareableUrl, parseLabUrlParams } from '../lib/urlState';
import { defaultSceneRegistry, type SceneRegistry } from './registry';
import {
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
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const reducedMotion = usePrefersReducedMotion();

  const skipNextReplaceRef = useRef(false);
  const prevSceneIdRef = useRef<SceneId>(initialHydrated.state.navigation.currentSceneId);

  // Persist ONLY durable user progress and seed (never temporary scene/animation state)
  useEffect(() => {
    savePersistedSeed(state.experiment.seed, storage);
    savePersistedProgress(state.progress, storage, registry);
  }, [state.experiment.seed, state.progress, storage, registry]);

  // Initialize URL on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { step, scene } = resolveUrlSceneParam(
      initialHydrated.state.navigation.currentSceneId,
      registry
    );
    const initialUrl = buildShareableUrl({
      seed: initialHydrated.state.experiment.seed,
      step,
      scene,
      patternLength: initialHydrated.state.experiment.probConfig.patternLength,
      sequenceLength: initialHydrated.state.experiment.probConfig.sequenceLength,
      simulations: initialHydrated.state.experiment.probConfig.simulations,
      runNumber: initialHydrated.state.experiment.probConfig.runNumber,
    });
    window.history.replaceState(
      { step, sceneId: initialHydrated.state.navigation.currentSceneId },
      '',
      initialUrl
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize URL on navigation or experiment config changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (skipNextReplaceRef.current) {
      skipNextReplaceRef.current = false;
      prevSceneIdRef.current = state.navigation.currentSceneId;
      return;
    }

    const { step, scene } = resolveUrlSceneParam(
      state.navigation.currentSceneId,
      registry
    );
    const nextUrl = buildShareableUrl({
      seed: state.experiment.seed,
      step,
      scene,
      patternLength: state.experiment.probConfig.patternLength,
      sequenceLength: state.experiment.probConfig.sequenceLength,
      simulations: state.experiment.probConfig.simulations,
      runNumber: state.experiment.probConfig.runNumber,
    });

    const sceneChanged = prevSceneIdRef.current !== state.navigation.currentSceneId;
    prevSceneIdRef.current = state.navigation.currentSceneId;

    if (sceneChanged) {
      window.history.pushState(
        { step, sceneId: state.navigation.currentSceneId },
        '',
        nextUrl
      );
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    } else {
      window.history.replaceState(
        { step, sceneId: state.navigation.currentSceneId },
        '',
        nextUrl
      );
    }
  }, [
    state.navigation.currentSceneId,
    state.experiment.seed,
    state.experiment.probConfig,
    registry,
    reducedMotion,
  ]);

  // Handle browser Back / Forward buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = parseLabUrlParams(window.location.search);
      skipNextReplaceRef.current = true;
      setState((prev) => {
        let next = prev;
        if (parsed.scene && registry.isValidSceneId(parsed.scene)) {
          next = transitionToScene(next, parsed.scene, registry);
        } else {
          next = transitionToStep(next, parsed.step, registry);
        }
        return {
          ...next,
          experiment: {
            ...next.experiment,
            seed: parsed.seed,
            probConfig: {
              patternLength: parsed.patternLength ?? next.experiment.probConfig.patternLength,
              sequenceLength: parsed.sequenceLength ?? next.experiment.probConfig.sequenceLength,
              simulations: parsed.simulations ?? next.experiment.probConfig.simulations,
              runNumber: parsed.runNumber ?? next.experiment.probConfig.runNumber,
            },
          },
        };
      });
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [registry, reducedMotion]);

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
    const cleaned = pattern.replace(/[^0-9]/g, '').slice(0, 6);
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
    const cleaned = pattern
      .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
      .replace(/[^0-9]/g, '')
      .slice(0, 6);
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
    const { step, scene } = resolveUrlSceneParam(
      state.navigation.currentSceneId,
      registry
    );
    const shareUrl = buildShareableUrl(
      {
        seed: state.experiment.seed,
        step,
        scene,
        patternLength: state.experiment.probConfig.patternLength,
        sequenceLength: state.experiment.probConfig.sequenceLength,
        simulations: state.experiment.probConfig.simulations,
        runNumber: state.experiment.probConfig.runNumber,
      },
      typeof window !== 'undefined' ? window.location.href : undefined
    );
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Ignore clipboard failure in headless/restricted context
    }
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2200);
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
      copiedShare,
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
      copiedShare,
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
