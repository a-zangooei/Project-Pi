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
  'ch3-inf-challenge': () => import('../components/scenes/ch3/Ch3InfChallengeScene'),
  'ch3-inf-opportunities': () => import('../components/scenes/ch3/Ch3InfOpportunitiesScene'),
  'ch3-inf-result': () => import('../components/scenes/ch3/Ch3InfResultScene'),
  'ch3-inf-boundary': () => import('../components/scenes/ch3/Ch3InfBoundaryScene'),
  'ch3-inf-doorway': () => import('../components/scenes/ch3/Ch3InfDoorwayScene'),
  'ch4-stream-intro': () => import('../components/scenes/ch4/Ch4StreamIntroScene'),
  'ch4-stream-search': () => import('../components/scenes/ch4/Ch4StreamSearchScene'),
  'ch4-stream-rare': () => import('../components/scenes/ch4/Ch4StreamRareScene'),
  'ch4-stream-meaning': () => import('../components/scenes/ch4/Ch4StreamMeaningScene'),
  'ch4-stream-discovery': () => import('../components/scenes/ch4/Ch4StreamDiscoveryScene'),
  'ch5-pi-choose': () => import('../components/scenes/ch5/Ch5PiChooseScene'),
  'ch5-pi-scan': () => import('../components/scenes/ch5/Ch5PiScanScene'),
  'ch5-pi-found': () => import('../components/scenes/ch5/Ch5PiFoundScene'),
  'ch5-pi-missing': () => import('../components/scenes/ch5/Ch5PiMissingScene'),
  'ch5-pi-limits': () => import('../components/scenes/ch5/Ch5PiLimitsScene'),
  'ch6-meaning-familiar': () => import('../components/scenes/ch6/Ch6MeaningFamiliarScene'),
  'ch6-meaning-multiple': () => import('../components/scenes/ch6/Ch6MeaningMultipleScene'),
  'ch6-meaning-factory': () => import('../components/scenes/ch6/Ch6MeaningFactoryScene'),
  'ch6-meaning-message': () => import('../components/scenes/ch6/Ch6MeaningMessageScene'),
  'ch6-meaning-finale': () => import('../components/scenes/ch6/Ch6MeaningFinaleScene'),
};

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
