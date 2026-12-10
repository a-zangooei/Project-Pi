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
  'ch1-coin-prediction': () => import('../components/scenes/ch1/Ch1CoinPredictionScene'),
  'ch1-coin-experiment': () => import('../components/scenes/ch1/Ch1CoinExperimentScene'),
  'ch1-coin-scale': () => import('../components/scenes/ch1/Ch1CoinScaleScene'),
  'ch2-digits-windows': () => import('../components/scenes/ch2/Ch2DigitsWindowsScene'),
  'ch2-digits-scale': () => import('../components/scenes/ch2/Ch2DigitsScaleScene'),
  'ch2-digits-overlap': () => import('../components/scenes/ch2/Ch2DigitsOverlapScene'),
  'ch3-infinity-main': () => import('../components/scenes/Ch3InfinityScene'),
  'ch4-infinite-random-main': () => import('../components/scenes/Ch4InfiniteRandomScene'),
  'ch5-pi-main': () => import('../components/scenes/Ch5PiScene'),
  'ch6-meaning-main': () => import('../components/scenes/Ch6MeaningScene'),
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

export function preloadSceneComponent(sceneId: SceneId): void {
  const reg = getSceneComponentRegistration(sceneId);
  if (!reg) return;
  void reg.preload().catch(() => {
    // Ignore speculative preload failures
  });
}
