import React, { lazy } from 'react';
import type { SceneComponentProps, SceneId } from './types';

export type LazySceneComponent = React.LazyExoticComponent<
  React.ComponentType<SceneComponentProps<any>>
>;

export interface SceneComponentRegistration {
  component: LazySceneComponent;
  preload: () => Promise<unknown>;
}

const loaders: Record<SceneId, () => Promise<{ default: React.ComponentType<SceneComponentProps<any>> }>> = {
  'ch0-opening-main': () => import('../components/scenes/Ch0OpeningScene'),
  'ch1-endless-sequence': () => import('../components/scenes/ch1/Ch1EndlessSequenceScene'),
  'ch1-compare-patterns': () => import('../components/scenes/ch1/Ch1ComparePatternsScene'),
  'ch1-discover-difference': () => import('../components/scenes/ch1/Ch1DiscoverDifferenceScene'),
  'ch1-chapter-wrap': () => import('../components/scenes/ch1/Ch1ChapterWrapScene'),
  'ch2-dice-rolls': () => import('../components/scenes/ch2/Ch2DiceRollsScene'),
  'ch2-binary-search': () => import('../components/scenes/ch2/Ch2BinarySearchScene'),
  'ch2-longer-sequence': () => import('../components/scenes/ch2/Ch2LongerSequenceScene'),
  'ch2-always-appear': () => import('../components/scenes/ch2/Ch2AlwaysAppearScene'),
  'ch2-chapter-wrap': () => import('../components/scenes/ch2/Ch2ChapterWrapScene'),
  'ch3-wait-single-digit': () => import('../components/scenes/ch3/Ch3WaitSingleDigitScene'),
  'ch3-wait-multi-digit': () => import('../components/scenes/ch3/Ch3WaitMultiDigitScene'),
  'ch3-wait-rare-ladder': () => import('../components/scenes/ch3/Ch3WaitRareLadderScene'),
  'ch3-wait-finite-limits': () => import('../components/scenes/ch3/Ch3WaitFiniteLimitsScene'),
  'ch4-hidden-message': () => import('../components/scenes/ch4/Ch4HiddenMessageScene'),
  'ch4-hidden-all-patterns': () => import('../components/scenes/ch4/Ch4HiddenAllPatternsScene'),
  'ch4-hidden-infinite-secret': () => import('../components/scenes/ch4/Ch4HiddenInfiniteSecretScene'),
  'ch4-hidden-prob-one': () => import('../components/scenes/ch4/Ch4HiddenProbOneScene'),
  'ch5-pi-revisit': () => import('../components/scenes/ch5/Ch5PiRevisitScene'),
  'ch5-pi-vs-random': () => import('../components/scenes/ch5/Ch5PiVsRandomScene'),
  'ch5-pi-choose': () => import('../components/scenes/ch5/Ch5PiChooseScene'),
  'ch5-pi-scan': () => import('../components/scenes/ch5/Ch5PiScanScene'),
  'ch5-pi-found': () => import('../components/scenes/ch5/Ch5PiFoundScene'),
  'ch5-pi-missing': () => import('../components/scenes/ch5/Ch5PiMissingScene'),
  'ch5-pi-limits': () => import('../components/scenes/ch5/Ch5PiLimitsScene'),
  'ch5-pi-all-numbers': () => import('../components/scenes/ch5/Ch5PiAllNumbersScene'),
  'ch5-pi-normality-question': () => import('../components/scenes/ch5/Ch5PiNormalityQuestionScene'),
  'ch5-pi-visual-compare': () => import('../components/scenes/ch5/Ch5PiVisualCompareScene'),
  'ch5-pi-unknown-wrap': () => import('../components/scenes/ch5/Ch5PiUnknownWrapScene'),
  'ch6-hidden-number': () => import('../components/scenes/ch6/Ch6HiddenNumberScene'),
  'ch6-hidden-encoding': () => import('../components/scenes/ch6/Ch6HiddenEncodingScene'),
  'ch6-hidden-word': () => import('../components/scenes/ch6/Ch6HiddenWordScene'),
  'ch6-hidden-sentence': () => import('../components/scenes/ch6/Ch6HiddenSentenceScene'),
  'ch6-hidden-conversation': () => import('../components/scenes/ch6/Ch6HiddenConversationScene'),
  'ch6-hidden-book': () => import('../components/scenes/ch6/Ch6HiddenBookScene'),
  'ch6-hidden-meaning': () => import('../components/scenes/ch6/Ch6HiddenMeaningScene'),
  'ch6-hidden-wrap': () => import('../components/scenes/ch6/Ch6HiddenWrapScene'),
  'lab-hub': () => import('../components/scenes/lab/LabHubScene'),
  'lab-compare': () => import('../components/scenes/lab/LabCompareScene'),
  'lab-challenge': () => import('../components/scenes/lab/LabChallengeScene'),
  'lab-conclusion': () => import('../components/scenes/lab/LabConclusionScene'),
};

export function getRegisteredLoaderSceneIds(): SceneId[] {
  return Object.keys(loaders);
}

const lazyCache = new Map<SceneId, SceneComponentRegistration>();

export function getSceneComponentRegistration(
  sceneId: SceneId
): SceneComponentRegistration | undefined {
  const cached = lazyCache.get(sceneId);
  if (cached) return cached;

  const loader = loaders[sceneId];
  if (!loader) return undefined;

  const registration: SceneComponentRegistration = {
    component: lazy(loader),
    preload: loader,
  };
  lazyCache.set(sceneId, registration);
  return registration;
}

export function resetSceneComponentRegistration(sceneId: SceneId): void {
  lazyCache.delete(sceneId);
}

export function preloadSceneComponent(sceneId: SceneId): void {
  const reg = getSceneComponentRegistration(sceneId);
  if (!reg) return;
  void reg.preload().catch(() => {
    // Ignore speculative preload failures
  });
}
