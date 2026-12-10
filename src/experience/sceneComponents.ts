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
  'ch1-coin-main': () => import('../components/scenes/Ch1CoinScene'),
  'ch2-digits-main': () => import('../components/scenes/Ch2DigitsScene'),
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
