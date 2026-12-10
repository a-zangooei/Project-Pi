import React, { Component, Suspense, useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useExperience } from '../../experience/ExperienceContext';
import {
  getSceneComponentRegistration,
  preloadSceneComponent,
} from '../../experience/sceneComponents';
import type { SceneComponentProps, SceneId } from '../../experience/types';
import { SceneStage } from '../stage/SceneStage';

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { sceneId: SceneId; onRetry: () => void; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { sceneId: SceneId }): void {
    if (prevProps.sceneId !== this.props.sceneId && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/40 bg-[#10182B] p-6 text-center space-y-3"
        >
          <p className="text-sm text-amber-200">
            در بارگذاری این صحنه مشکلی پیش آمد.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRetry();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 min-h-[40px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تلاش دوباره</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const SceneLoadingFallback: React.FC = () => (
  <div
    role="status"
    aria-label="در حال آماده‌سازی صحنه"
    className="rounded-2xl border border-slate-800/80 bg-[#0E1629]/60 p-8 min-h-[260px] flex items-center justify-center text-sm text-slate-300"
  >
    در حال آماده‌سازی صحنه...
  </div>
);

export const SceneRenderer: React.FC = () => {
  const {
    state,
    currentChapter,
    currentScene,
    nextScene,
    prevScene,
    reducedMotion,
    goNext,
    goPrev,
    goToScene,
    completeScene,
    restartCurrentScene,
    experimentActions,
    setSceneStateForId,
  } = useExperience();

  const [retryTick, setRetryTick] = useState(0);
  const registration = getSceneComponentRegistration(currentScene.id);

  // Speculatively preload the next scene when idle so transitions feel instant
  useEffect(() => {
    if (!nextScene) return;
    const timer = window.setTimeout(() => {
      preloadSceneComponent(nextScene.id);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [nextScene]);

  const setSceneState = useCallback(
    (updater: unknown) => {
      setSceneStateForId(currentScene.id, updater);
    },
    [setSceneStateForId, currentScene.id]
  );

  const markCompleted = useCallback(() => {
    completeScene(currentScene.id);
  }, [completeScene, currentScene.id]);

  if (!registration) {
    return null;
  }

  const ActiveSceneComponent = registration.component;
  const sceneState = state.sceneStates[currentScene.id];
  const hasLocalSceneState = sceneState !== undefined;

  const sceneProps: SceneComponentProps = {
    sceneMeta: currentScene,
    chapter: currentChapter,
    experiment: state.experiment,
    experimentActions,
    sceneState,
    setSceneState,
    resetSceneState: restartCurrentScene,
    isCompleted: state.progress.completedSceneIds.includes(currentScene.id),
    markCompleted,
    canGoNext: Boolean(nextScene),
    canGoPrev: Boolean(prevScene),
    goNext,
    goPrev,
    goToScene,
    reducedMotion,
  };

  return (
    <SceneStage
      scene={currentScene}
      chapter={currentChapter}
      transitionDirection={state.navigation.transitionDirection}
      transitionKey={state.navigation.transitionKey + retryTick}
      reducedMotion={reducedMotion}
      onRestartScene={restartCurrentScene}
      showRestartAction={hasLocalSceneState}
    >
      <SceneErrorBoundary
        sceneId={currentScene.id}
        onRetry={() => setRetryTick((t) => t + 1)}
      >
        <Suspense fallback={<SceneLoadingFallback />}>
          <ActiveSceneComponent {...sceneProps} />
        </Suspense>
      </SceneErrorBoundary>
    </SceneStage>
  );
};
