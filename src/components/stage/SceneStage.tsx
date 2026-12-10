import React from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  ChapterDefinition,
  SceneMetadata,
  ScenePresentationMode,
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

function getPresentationLayoutClasses(presentation: ScenePresentationMode): string {
  switch (presentation) {
    case 'immersive':
      return 'max-w-5xl justify-between';
    case 'split':
      return 'max-w-5xl justify-start';
    case 'centered':
      return 'max-w-3xl justify-center py-2 sm:py-4';
    case 'focused':
      return 'max-w-3xl justify-start';
    case 'stage':
    default:
      return 'max-w-4xl justify-between';
  }
}

/**
 * Unified Scene Stage Container
 *
 * Provides focused viewport presence, layout modes (centered, split, immersive,
 * focused, stage), directional reduced-motion-aware transitions, and
 * screen-reader scene announcements without dashboard card bloat.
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
  const layoutClass = getPresentationLayoutClasses(presentation);

  return (
    <section
      key={`${scene.id}-${transitionKey}`}
      aria-label={scene.title}
      data-presentation={presentation}
      className={`mx-auto w-full min-h-[calc(100dvh-13.5rem)] flex flex-col gap-6 ${layoutClass} ${animClass}`}
    >
      {/* Screen-reader live announcement on scene change (never exposes internal IDs) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        بخش {chapter.stepNumber}: {scene.title}
      </div>

      <div className="w-full space-y-7">
        {showRestartAction && scene.supportsReset && onRestartScene && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onRestartScene}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#111726] px-3 py-1.5 text-xs text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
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
