import React from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  ChapterDefinition,
  SceneMetadata,
  SceneTransitionDirection,
} from '../../experience/types';

interface SceneStageProps {
  scene: SceneMetadata;
  chapter: ChapterDefinition;
  transitionDirection: SceneTransitionDirection;
  transitionKey: number;
  reducedMotion: boolean;
  onRestartScene?: () => void;
  showRestartAction?: boolean;
  children: React.ReactNode;
}

function getTransitionClass(
  effect: 'fade' | 'slide' | 'none' | undefined,
  direction: SceneTransitionDirection,
  reducedMotion: boolean
): string {
  if (reducedMotion || effect === 'none') return '';
  if (effect === 'slide') {
    if (direction === 'forward') return 'animate-scene-forward';
    if (direction === 'backward') return 'animate-scene-backward';
  }
  return 'animate-scene-fade';
}

/**
 * Unified Scene Stage Container
 *
 * Provides focused viewport presence, directional reduced-motion-aware transitions,
 * screen-reader scene announcements, and consistent RTL layout boundaries without
 * SaaS dashboard chrome.
 */
export const SceneStage: React.FC<SceneStageProps> = ({
  scene,
  chapter,
  transitionDirection,
  transitionKey,
  reducedMotion,
  onRestartScene,
  showRestartAction = false,
  children,
}) => {
  const presentation = scene.presentation ?? 'stage';
  const animClass = getTransitionClass(
    scene.transition?.effect,
    transitionDirection,
    reducedMotion
  );

  const widthClass =
    presentation === 'immersive'
      ? 'max-w-5xl'
      : presentation === 'focused'
      ? 'max-w-3xl'
      : 'max-w-4xl';

  return (
    <section
      key={`${scene.id}-${transitionKey}`}
      aria-label={scene.title}
      className={`mx-auto w-full ${widthClass} min-h-[calc(100dvh-13rem)] flex flex-col justify-between gap-6 ${animClass}`}
    >
      {/* Screen-reader live announcement on scene change (never exposes internal IDs) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        بخش {chapter.stepNumber}: {scene.title}
      </div>

      <div className="space-y-6">
        {showRestartAction && scene.supportsReset && onRestartScene && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onRestartScene}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#10182B] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>شروع دوباره این صحنه</span>
            </button>
          </div>
        )}

        {children}
      </div>
    </section>
  );
};
