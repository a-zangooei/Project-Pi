import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { PI_DECIMAL_DIGITS } from '../data/piDigits';
import {
  PI_TEASER_END_INDEX,
  PI_TEASER_SLICE_28158,
  PI_TEASER_START_INDEX,
} from '../data/piTeaser';
import { sanitizeStreamPattern } from '../lib/infinityLab';
import {
  buildShareableUrl,
  clampSequenceLength,
  clampSimulations,
  parseLabUrlParams,
  sanitizeSceneParam,
} from '../lib/urlState';
import {
  CHAPTER_DEFINITIONS,
  createSceneRegistry,
  defaultSceneRegistry,
  SCENE_METADATA_LIST,
} from './registry';
import {
  getRegisteredLoaderSceneIds,
  getSceneComponentRegistration,
} from './sceneComponents';
import {
  createInitialEngineState,
  markSceneCompleted,
  resetEntireExperience,
  restartChapter,
  restartScene,
  setIsolatedSceneState,
  transitionToNextScene,
  transitionToPrevScene,
  transitionToScene,
  validateSceneTransition,
} from './flowEngine';
import {
  hydrateInitialExperienceState,
  LEGACY_STORAGE_COMPLETED_KEY,
  LEGACY_STORAGE_STEP_KEY,
  loadPersistedProgress,
  resolveSceneId,
  savePersistedProgress,
  savePersistedSeed,
  type StorageAdapter,
} from './persistence';
import {
  computeStoryStepVisibility,
  getInitialStoryBeat,
  STORY_BEAT,
} from './storyFlow';
import type { ChapterDefinition, SceneMetadata } from './types';

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function createMultiSceneFixtureRegistry() {
  const chapters: ChapterDefinition[] = [
    {
      id: 'ch0-opening',
      stepNumber: 1,
      lessonNumber: 0,
      shortTitle: 'بخش ۱',
      questionTitle: 'سوال ۱',
      sceneIds: ['c0-s1', 'c0-s2'],
    },
    {
      id: 'ch1-coin',
      stepNumber: 2,
      lessonNumber: 1,
      shortTitle: 'بخش ۲',
      questionTitle: 'سوال ۲',
      sceneIds: ['c1-s1', 'c1-s2'],
    },
  ];
  const scenes: SceneMetadata[] = [
    {
      id: 'c0-s1',
      chapterId: 'ch0-opening',
      orderInChapter: 1,
      title: 'صحنه اول',
      canRevisit: false,
    },
    {
      id: 'c0-s2',
      chapterId: 'ch0-opening',
      orderInChapter: 2,
      title: 'صحنه دوم',
      canRevisit: true,
    },
    {
      id: 'c1-s1',
      chapterId: 'ch1-coin',
      orderInChapter: 1,
      title: 'صحنه سوم',
      canRevisit: true,
    },
    {
      id: 'c1-s2',
      chapterId: 'ch1-coin',
      orderInChapter: 2,
      title: 'صحنه چهارم',
      canRevisit: true,
    },
  ];
  return createSceneRegistry(chapters, scenes);
}

test('Scene registration, lookup, and validation errors', () => {
  assert.equal(defaultSceneRegistry.chapters.length, 8);
  assert.equal(defaultSceneRegistry.scenes.length, 41);
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch1-coin').map((s) => s.id).join(','),
    'ch1-endless-sequence,ch1-compare-patterns,ch1-discover-difference,ch1-chapter-wrap'
  );
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch2-digits').map((s) => s.id).join(','),
    'ch2-dice-rolls,ch2-binary-search,ch2-longer-sequence,ch2-always-appear,ch2-chapter-wrap'
  );
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch3-infinity').map((s) => s.id).join(','),
    'ch3-wait-single-digit,ch3-wait-multi-digit,ch3-wait-rare-ladder,ch3-wait-finite-limits'
  );
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch4-infinite-random').map((s) => s.id).join(','),
    'ch4-hidden-message,ch4-hidden-all-patterns,ch4-hidden-infinite-secret,ch4-hidden-prob-one'
  );
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch5-pi').map((s) => s.id).join(','),
    'ch5-pi-revisit,ch5-pi-vs-random,ch5-pi-choose,ch5-pi-scan,ch5-pi-found,ch5-pi-missing,ch5-pi-limits,ch5-pi-all-numbers,ch5-pi-normality-question,ch5-pi-visual-compare,ch5-pi-unknown-wrap'
  );
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch6-meaning').map((s) => s.id).join(','),
    'ch6-hidden-number,ch6-hidden-encoding,ch6-hidden-word,ch6-hidden-sentence,ch6-hidden-conversation,ch6-hidden-book,ch6-hidden-meaning,ch6-hidden-wrap'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(2)?.id,
    'ch1-endless-sequence'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(3)?.id,
    'ch2-dice-rolls'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(4)?.id,
    'ch3-wait-single-digit'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(5)?.id,
    'ch4-hidden-message'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(6)?.id,
    'ch5-pi-revisit'
  );
  assert.equal(
    defaultSceneRegistry.getFirstSceneOfStep(7)?.id,
    'ch6-hidden-number'
  );
  assert.equal(defaultSceneRegistry.isValidSceneId('ch3-wait-rare-ladder'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('ch4-hidden-prob-one'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('ch5-pi-revisit'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('ch5-pi-unknown-wrap'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('ch6-hidden-number'), true);
  assert.equal(
    defaultSceneRegistry.getScenesForChapter('ch7-final-lab').map((s) => s.id).join(','),
    'lab-hub,lab-compare,lab-challenge,lab-conclusion'
  );
  assert.equal(defaultSceneRegistry.getFirstSceneOfStep(8)?.id, 'lab-hub');
  assert.equal(defaultSceneRegistry.isValidSceneId('ch6-hidden-wrap'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('lab-hub'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('lab-conclusion'), true);
  assert.equal(defaultSceneRegistry.isValidSceneId('does-not-exist'), false);

  assert.throws(() =>
    createSceneRegistry(CHAPTER_DEFINITIONS, [
      {
        id: 'dup',
        chapterId: 'ch0-opening',
        orderInChapter: 1,
        title: 'A',
      },
      {
        id: 'dup',
        chapterId: 'ch0-opening',
        orderInChapter: 2,
        title: 'B',
      },
    ])
  );

  assert.throws(() =>
    createSceneRegistry(CHAPTER_DEFINITIONS, [
      {
        id: 'orphan',
        chapterId: 'non-existent' as ChapterDefinition['id'],
        orderInChapter: 1,
        title: 'Orphan',
      },
    ])
  );
});

test('Multi-scene chapter navigation, adjacency, and valid/invalid transitions', () => {
  const reg = createMultiSceneFixtureRegistry();
  let state = createInitialEngineState(undefined, reg);

  assert.equal(state.navigation.currentSceneId, 'c0-s1');
  assert.deepEqual(reg.getScenePositionInChapter('c0-s2'), { index: 2, total: 2 });

  // Invalid transitions
  assert.equal(validateSceneTransition(state, 'unknown', reg).valid, false);
  assert.equal(validateSceneTransition(state, 'c0-s1', reg).valid, false);

  // Move forward across scenes and chapter boundary
  state = transitionToNextScene(state, reg);
  assert.equal(state.navigation.currentSceneId, 'c0-s2');
  assert.equal(state.navigation.transitionDirection, 'forward');

  // c0-s1 has canRevisit: false and was NOT completed -> backward transition blocked
  const blockedCheck = validateSceneTransition(state, 'c0-s1', reg);
  assert.equal(blockedCheck.valid, false);

  // Once marked completed, revisiting c0-s1 becomes valid
  state = markSceneCompleted(state, 'c0-s1', reg);
  const allowedCheck = validateSceneTransition(state, 'c0-s1', reg);
  assert.equal(allowedCheck.valid, true);
  assert.equal(allowedCheck.direction, 'backward');

  // Advance across chapter boundary to ch1-coin
  state = transitionToNextScene(state, reg);
  assert.equal(state.navigation.currentChapterId, 'ch1-coin');
  assert.equal(state.navigation.currentSceneId, 'c1-s1');

  state = transitionToNextScene(state, reg);
  assert.equal(state.navigation.currentSceneId, 'c1-s2');

  // Clamped at end
  const atEnd = transitionToNextScene(state, reg);
  assert.equal(atEnd.navigation.currentSceneId, 'c1-s2');

  // Previous navigation
  state = transitionToPrevScene(state, reg);
  assert.equal(state.navigation.currentSceneId, 'c1-s1');
  assert.equal(state.navigation.transitionDirection, 'backward');
});

test('Chapter completion requires all scenes in chapter to be completed', () => {
  const reg = createMultiSceneFixtureRegistry();
  let state = createInitialEngineState(undefined, reg);

  state = markSceneCompleted(state, 'c0-s1', reg);
  assert.deepEqual(state.progress.completedSceneIds, ['c0-s1']);
  assert.deepEqual(state.progress.completedChapterIds, []);

  state = markSceneCompleted(state, 'c0-s2', reg);
  assert.deepEqual(state.progress.completedSceneIds, ['c0-s1', 'c0-s2']);
  assert.deepEqual(state.progress.completedChapterIds, ['ch0-opening']);
});

test('Scene state isolation and restart behavior', () => {
  const reg = createMultiSceneFixtureRegistry();
  let state = createInitialEngineState(undefined, reg);

  state = setIsolatedSceneState(state, 'c0-s1', { guess: 'yes', flips: 3 }, reg);
  state = setIsolatedSceneState(state, 'c0-s2', { slider: 42 }, reg);
  state = setIsolatedSceneState(state, 'c1-s1', { query: '1415' }, reg);

  // Unknown scene state update is ignored
  const unchanged = setIsolatedSceneState(state, 'missing-scene', { x: 1 }, reg);
  assert.equal(unchanged, state);

  // Restarting a single scene clears only that scene's temporary state
  state = restartScene(state, 'c0-s1', reg);
  assert.equal(state.sceneStates['c0-s1'], undefined);
  assert.deepEqual(state.sceneStates['c0-s2'], { slider: 42 });
  assert.deepEqual(state.sceneStates['c1-s1'], { query: '1415' });
  assert.equal(state.navigation.transitionDirection, 'reset');

  // Restarting a chapter clears all scenes in that chapter, preserves other chapters
  state = transitionToScene(state, 'c0-s2', reg);
  state = restartChapter(state, 'ch0-opening', reg);
  assert.equal(state.navigation.currentSceneId, 'c0-s1');
  assert.equal(state.sceneStates['c0-s2'], undefined);
  assert.deepEqual(state.sceneStates['c1-s1'], { query: '1415' });

  // Resetting entire experience clears all progress, scene states, and increments resetNonce
  state = markSceneCompleted(state, 'c1-s1', reg);
  const prevNonce = state.experiment.resetNonce;
  state = resetEntireExperience(state, reg);
  assert.equal(state.navigation.currentSceneId, 'c0-s1');
  assert.deepEqual(state.progress.completedSceneIds, []);
  assert.deepEqual(state.progress.completedChapterIds, []);
  assert.deepEqual(state.sceneStates, {});
  assert.equal(state.experiment.resetNonce, prevNonce + 1);
});

test('Progress persistence, legacy migration, and URL hydration precedence', () => {
  const storage = createMemoryStorage();

  // Save and restore v3 progress with multi-scene Chapter 1 & 2 IDs
  savePersistedSeed('SEED-99', storage);
  savePersistedProgress(
    {
      completedSceneIds: [
        'ch0-opening-main',
        'ch1-endless-sequence',
        'ch1-compare-patterns',
        'ch1-discover-difference',
        'ch1-chapter-wrap',
      ],
      completedChapterIds: ['ch0-opening', 'ch1-coin'],
      lastVisitedSceneId: 'ch2-longer-sequence',
      lastUpdatedAt: 123456,
    },
    storage
  );

  const loaded = loadPersistedProgress(storage);
  assert.ok(loaded);
  assert.equal(loaded.lastVisitedSceneId, 'ch2-longer-sequence');
  assert.deepEqual(loaded.completedSceneIds, [
    'ch0-opening-main',
    'ch1-endless-sequence',
    'ch1-compare-patterns',
    'ch1-discover-difference',
    'ch1-chapter-wrap',
  ]);

  // Without URL params, hydrates from saved session and flags resumedFromSavedProgress
  const resumed = hydrateInitialExperienceState('', storage);
  assert.equal(resumed.resumedFromSavedProgress, true);
  assert.equal(resumed.state.navigation.currentSceneId, 'ch2-longer-sequence');
  assert.equal(resumed.state.experiment.seed, 'SEED-99');

  // Legacy single-scene v3 IDs map cleanly to current entry scenes
  const legacySceneStorage = createMemoryStorage({
    pi_lab_progress_v3: JSON.stringify({
      completedSceneIds: ['ch0-opening-main', 'ch1-coin-main'],
      completedChapterIds: ['ch0-opening', 'ch1-coin'],
      lastVisitedSceneId: 'ch2-digits-main',
      lastUpdatedAt: 555,
    }),
  });
  const migratedScene = loadPersistedProgress(legacySceneStorage);
  assert.ok(migratedScene);
  assert.equal(migratedScene.lastVisitedSceneId, 'ch2-dice-rolls');
  assert.deepEqual(migratedScene.completedSceneIds, [
    'ch0-opening-main',
    'ch1-endless-sequence',
  ]);

  // With explicit URL params, URL takes precedence over saved location/seed while keeping completed progress
  const fromUrl = hydrateInitialExperienceState('?seed=SHARE1&step=6&n=2000', storage);
  assert.equal(fromUrl.resumedFromSavedProgress, false);
  assert.equal(fromUrl.state.navigation.currentSceneId, 'ch5-pi-revisit');
  assert.equal(fromUrl.state.experiment.seed, 'SHARE1');
  assert.equal(fromUrl.state.experiment.probConfig.sequenceLength, 2000);
  assert.deepEqual(fromUrl.state.progress.completedChapterIds, ['ch0-opening', 'ch1-coin']);

  // Legacy v2 localStorage migration
  const legacyStorage = createMemoryStorage({
    [LEGACY_STORAGE_STEP_KEY]: '4',
    [LEGACY_STORAGE_COMPLETED_KEY]: JSON.stringify([1, 2]),
  });
  const migrated = loadPersistedProgress(legacyStorage);
  assert.ok(migrated);
  assert.equal(migrated.lastVisitedSceneId, 'ch3-wait-single-digit');
  assert.deepEqual(migrated.completedChapterIds, ['ch0-opening', 'ch1-coin']);

  // Legacy single-scene & previous Phase 1/2 v3 IDs for Chapters 3 & 4 map cleanly to Phase 3 scenes
  const legacyCh34Storage = createMemoryStorage({
    pi_lab_progress_v3: JSON.stringify({
      completedSceneIds: ['ch3-infinity-main', 'ch3-inf-boundary'],
      completedChapterIds: ['ch3-infinity'],
      lastVisitedSceneId: 'ch4-infinite-random-main',
      lastUpdatedAt: 777,
    }),
  });
  const migratedCh34 = loadPersistedProgress(legacyCh34Storage);
  assert.ok(migratedCh34);
  assert.equal(migratedCh34.lastVisitedSceneId, 'ch4-hidden-message');
  assert.deepEqual(migratedCh34.completedSceneIds, [
    'ch3-wait-single-digit',
    'ch3-wait-finite-limits',
  ]);

  // Legacy single-scene & archived v3 IDs for Chapters 5 & 6 resolve cleanly
  const legacyCh56Storage = createMemoryStorage({
    pi_lab_progress_v3: JSON.stringify({
      completedSceneIds: ['ch5-pi-main', 'ch5-pi-choose', 'ch5-pi-limits', 'ch6-meaning-finale'],
      completedChapterIds: ['ch5-pi'],
      lastVisitedSceneId: 'ch6-meaning-main',
      lastUpdatedAt: 999,
    }),
  });
  const migratedCh56 = loadPersistedProgress(legacyCh56Storage);
  assert.ok(migratedCh56);
  assert.equal(migratedCh56.lastVisitedSceneId, 'ch6-hidden-number');
  assert.deepEqual(migratedCh56.completedSceneIds, [
    'ch5-pi-revisit',
    'ch5-pi-choose',
    'ch5-pi-limits',
    'ch6-hidden-wrap',
  ]);
});

test('URL state supports optional scene param safely and preserves backward compatibility', () => {
  const parsed = parseLabUrlParams('?seed=PI2026&step=2&scene=c1-s2&k=4');
  assert.equal(parsed.step, 2);
  assert.equal(parsed.scene, 'c1-s2');
  assert.equal(parsed.patternLength, 4);

  assert.equal(sanitizeSceneParam('ch1-coin_2'), 'ch1-coin_2');
  assert.equal(sanitizeSceneParam('bad/scene?x=1'), undefined);

  const urlWithScene = buildShareableUrl(
    { seed: 'PI2026', step: 2, scene: 'c1-s2' },
    'https://a-zangooei.github.io/Project-Pi/'
  );
  assert.equal(
    urlWithScene,
    'https://a-zangooei.github.io/Project-Pi/?seed=PI2026&step=2&scene=c1-s2'
  );
});

test('Pi teaser slice matches verified 100k dataset exactly', () => {
  assert.equal(
    PI_TEASER_SLICE_28158,
    PI_DECIMAL_DIGITS.slice(PI_TEASER_START_INDEX, PI_TEASER_END_INDEX)
  );
  assert.ok(PI_TEASER_SLICE_28158.includes('800102'));
});

test('Scene metadata supports Phase 2 presentation modes and contextual labels', () => {
  const ch0 = defaultSceneRegistry.getSceneById('ch0-opening-main');
  assert.ok(ch0);
  assert.equal(ch0.presentation, 'centered');
  assert.equal(ch0.hideDefaultFooterNext, true);
  assert.ok(ch0.continueLabel && ch0.continueLabel.length > 0);

  const customReg = createSceneRegistry(
    [
      {
        id: 'ch0-opening',
        stepNumber: 1,
        lessonNumber: 0,
        shortTitle: 'آغاز',
        questionTitle: 'سوال',
        sceneIds: ['split-demo'],
      },
    ],
    [
      {
        id: 'split-demo',
        chapterId: 'ch0-opening',
        orderInChapter: 1,
        title: 'صحنه دوتایی',
        presentation: 'split',
        continueLabel: 'ادامه آزمایش',
        backLabel: 'بازگشت',
      },
    ]
  );
  const splitScene = customReg.getSceneById('split-demo');
  assert.equal(splitScene?.presentation, 'split');
  assert.equal(splitScene?.continueLabel, 'ادامه آزمایش');
  assert.equal(splitScene?.backLabel, 'بازگشت');
});

test('Phase 2: Chapters 1 (4 scenes) and 2 (5 scenes) flow, completion, state isolation, and reset', () => {
  let state = createInitialEngineState(undefined, defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch0-opening-main');

  // Ch0 -> Ch1 (4 scenes) -> Ch2 (5 scenes) -> Ch3 entry
  const expectedSequence = [
    'ch1-endless-sequence',
    'ch1-compare-patterns',
    'ch1-discover-difference',
    'ch1-chapter-wrap',
    'ch2-dice-rolls',
    'ch2-binary-search',
    'ch2-longer-sequence',
    'ch2-always-appear',
    'ch2-chapter-wrap',
    'ch3-wait-single-digit',
  ];

  for (const expectedId of expectedSequence) {
    state = transitionToNextScene(state, defaultSceneRegistry);
    assert.equal(state.navigation.currentSceneId, expectedId);
  }

  // Backward transition from Ch3 lands on Ch2 final scene
  state = transitionToPrevScene(state, defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch2-chapter-wrap');

  // Completing partial Chapter 1 scenes does NOT complete ch1-coin until all 4 are done
  state = markSceneCompleted(state, 'ch1-endless-sequence', defaultSceneRegistry);
  state = markSceneCompleted(state, 'ch1-compare-patterns', defaultSceneRegistry);
  state = markSceneCompleted(state, 'ch1-discover-difference', defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch1-coin'), false);

  state = markSceneCompleted(state, 'ch1-chapter-wrap', defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch1-coin'), true);

  // Restarting a Chapter 2 scene preserves Chapter 1 completion and other scene states
  state = setIsolatedSceneState(
    state,
    'ch2-dice-rolls',
    { totalRolls: 11, runNumber: 2 },
    defaultSceneRegistry
  );
  state = setIsolatedSceneState(
    state,
    'ch2-chapter-wrap',
    { selected: 'random' },
    defaultSceneRegistry
  );
  state = restartScene(state, 'ch2-chapter-wrap', defaultSceneRegistry);
  assert.equal(state.sceneStates['ch2-chapter-wrap'], undefined);
  assert.deepEqual(state.sceneStates['ch2-dice-rolls'], {
    totalRolls: 11,
    runNumber: 2,
  });
  assert.equal(state.progress.completedChapterIds.includes('ch1-coin'), true);
});

test('Chapters 3 and 4: full 4+4 scene progression, backward traversal, completion, and isolated reset', () => {
  let state = createInitialEngineState(
    { initialSceneId: 'ch2-chapter-wrap' },
    defaultSceneRegistry
  );

  const forwardPath = [
    'ch3-wait-single-digit',
    'ch3-wait-multi-digit',
    'ch3-wait-rare-ladder',
    'ch3-wait-finite-limits',
    'ch4-hidden-message',
    'ch4-hidden-all-patterns',
    'ch4-hidden-infinite-secret',
    'ch4-hidden-prob-one',
    'ch5-pi-revisit',
  ];

  for (const id of forwardPath) {
    state = transitionToNextScene(state, defaultSceneRegistry);
    assert.equal(state.navigation.currentSceneId, id);
  }

  // Backward transition across Ch5 -> Ch4 -> Ch3 boundary
  for (const id of [...forwardPath.slice(0, -1).reverse(), 'ch2-chapter-wrap']) {
    state = transitionToPrevScene(state, defaultSceneRegistry);
    assert.equal(state.navigation.currentSceneId, id);
  }

  // Partial vs full completion for ch3-infinity (4 scenes)
  const ch3Ids = [
    'ch3-wait-single-digit',
    'ch3-wait-multi-digit',
    'ch3-wait-rare-ladder',
    'ch3-wait-finite-limits',
  ];
  for (const id of ch3Ids.slice(0, 3)) {
    state = markSceneCompleted(state, id, defaultSceneRegistry);
    assert.equal(state.progress.completedChapterIds.includes('ch3-infinity'), false);
  }
  state = markSceneCompleted(state, ch3Ids[3], defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch3-infinity'), true);

  // Partial vs full completion for ch4-infinite-random (4 scenes)
  const ch4Ids = [
    'ch4-hidden-message',
    'ch4-hidden-all-patterns',
    'ch4-hidden-infinite-secret',
    'ch4-hidden-prob-one',
  ];
  for (const id of ch4Ids.slice(0, 3)) {
    state = markSceneCompleted(state, id, defaultSceneRegistry);
    assert.equal(state.progress.completedChapterIds.includes('ch4-infinite-random'), false);
  }
  state = markSceneCompleted(state, ch4Ids[3], defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch4-infinite-random'), true);

  // Restarting a Chapter 4 scene clears only its state and preserves chapter completions
  state = setIsolatedSceneState(state, 'ch3-wait-multi-digit', { runNumber: 3 }, defaultSceneRegistry);
  state = setIsolatedSceneState(state, 'ch4-hidden-all-patterns', { length: 1200 }, defaultSceneRegistry);
  state = restartScene(state, 'ch4-hidden-all-patterns', defaultSceneRegistry);
  assert.equal(state.sceneStates['ch4-hidden-all-patterns'], undefined);
  assert.deepEqual(state.sceneStates['ch3-wait-multi-digit'], { runNumber: 3 });
  assert.equal(state.progress.completedChapterIds.includes('ch3-infinity'), true);
  assert.equal(state.progress.completedChapterIds.includes('ch4-infinite-random'), true);
});

test('Chapters 5 and 6: full 11+8 scene progression, backward traversal, completion, and isolated reset', () => {
  let state = createInitialEngineState(
    { initialSceneId: 'ch4-hidden-prob-one' },
    defaultSceneRegistry
  );
  assert.equal(state.experiment.piSearchScope, 100_000);

  const forwardPath = [
    'ch5-pi-revisit',
    'ch5-pi-vs-random',
    'ch5-pi-choose',
    'ch5-pi-scan',
    'ch5-pi-found',
    'ch5-pi-missing',
    'ch5-pi-limits',
    'ch5-pi-all-numbers',
    'ch5-pi-normality-question',
    'ch5-pi-visual-compare',
    'ch5-pi-unknown-wrap',
    'ch6-hidden-number',
    'ch6-hidden-encoding',
    'ch6-hidden-word',
    'ch6-hidden-sentence',
    'ch6-hidden-conversation',
    'ch6-hidden-book',
    'ch6-hidden-meaning',
    'ch6-hidden-wrap',
  ];

  for (const id of forwardPath) {
    state = transitionToNextScene(state, defaultSceneRegistry);
    assert.equal(state.navigation.currentSceneId, id);
  }

  // Advances cleanly from Chapter 6 wrap into Phase 6 Final Lab chapter
  const enterLab = transitionToNextScene(state, defaultSceneRegistry);
  assert.equal(enterLab.navigation.currentSceneId, 'lab-hub');

  // Traverse all 4 Final Lab scenes and clamp safely at lab-conclusion
  const labPath = ['lab-compare', 'lab-challenge', 'lab-conclusion'];
  let labState = enterLab;
  for (const id of labPath) {
    labState = transitionToNextScene(labState, defaultSceneRegistry);
    assert.equal(labState.navigation.currentSceneId, id);
  }
  const pastEnd = transitionToNextScene(labState, defaultSceneRegistry);
  assert.equal(pastEnd.navigation.currentSceneId, 'lab-conclusion');

  // Backward traversal back across Ch6 -> Ch5 -> Ch4 boundary
  for (const id of [...forwardPath.slice(0, -1).reverse(), 'ch4-hidden-prob-one']) {
    state = transitionToPrevScene(state, defaultSceneRegistry);
    assert.equal(state.navigation.currentSceneId, id);
  }

  // Partial vs full completion for ch5-pi (11 scenes)
  const ch5Ids = forwardPath.slice(0, 11);
  for (const id of ch5Ids.slice(0, 10)) {
    state = markSceneCompleted(state, id, defaultSceneRegistry);
    assert.equal(state.progress.completedChapterIds.includes('ch5-pi'), false);
  }
  state = markSceneCompleted(state, ch5Ids[10], defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch5-pi'), true);

  // Partial vs full completion for ch6-meaning (8 scenes)
  const ch6Ids = forwardPath.slice(11);
  for (const id of ch6Ids.slice(0, 7)) {
    state = markSceneCompleted(state, id, defaultSceneRegistry);
    assert.equal(state.progress.completedChapterIds.includes('ch6-meaning'), false);
  }
  state = markSceneCompleted(state, ch6Ids[7], defaultSceneRegistry);
  assert.equal(state.progress.completedChapterIds.includes('ch6-meaning'), true);

  // Restarting a Chapter 6 scene clears only its temporary state and preserves completion
  state = setIsolatedSceneState(state, 'ch5-pi-all-numbers', { expectation: 'surprised' }, defaultSceneRegistry);
  state = setIsolatedSceneState(state, 'ch6-hidden-book', { wordCount: 10_000 }, defaultSceneRegistry);
  state = restartScene(state, 'ch6-hidden-book', defaultSceneRegistry);
  assert.equal(state.sceneStates['ch6-hidden-book'], undefined);
  assert.deepEqual(state.sceneStates['ch5-pi-all-numbers'], { expectation: 'surprised' });
  assert.equal(state.progress.completedChapterIds.includes('ch5-pi'), true);
  assert.equal(state.progress.completedChapterIds.includes('ch6-meaning'), true);
});

test('Privacy-safe URL presets, numeric clamping, and rejection of custom personal queries', () => {
  assert.equal(clampSequenceLength(1), 10);
  assert.equal(clampSequenceLength(999_999), 10_000);
  assert.equal(clampSimulations(2), 10);
  assert.equal(clampSimulations(9_999), 500);

  const builtPreset = buildShareableUrl(
    {
      seed: 'SAFE26',
      step: 6,
      scene: 'ch5-pi-all-numbers',
      sequenceLength: 50_000,
      simulations: 5,
      infinityEventId: 'one-in-100',
      piSearchScope: 25_000,
      digitPatternPreset: '777',
      streamPatternPreset: '00000',
    },
    'https://example.org/Project-Pi/'
  );
  assert.ok(builtPreset.includes('event=one-in-100'));
  assert.ok(builtPreset.includes('scope=25000'));
  assert.ok(builtPreset.includes('dp=777'));
  assert.ok(builtPreset.includes('sp=00000'));
  assert.ok(builtPreset.includes('n=10000'));
  assert.ok(builtPreset.includes('m=10'));

  // Non-preset personal digit strings must never be serialized into shared links
  const builtCustom = buildShareableUrl(
    {
      seed: 'SAFE26',
      step: 6,
      scene: 'ch5-pi-all-numbers',
      digitPatternPreset: '137504' as never,
      streamPatternPreset: '987654' as never,
      infinityEventId: 'one-in-999' as never,
      piSearchScope: 12_345 as never,
    },
    'https://example.org/Project-Pi/'
  );
  assert.equal(builtCustom.includes('137504'), false);
  assert.equal(builtCustom.includes('987654'), false);
  assert.equal(builtCustom.includes('event='), false);
  assert.equal(builtCustom.includes('scope='), false);
  assert.equal(builtCustom.includes('dp='), false);
  assert.equal(builtCustom.includes('sp='), false);

  // Parsing arbitrary query parameters ignores unknown personal fields and rejects non-presets
  const parsed = parseLabUrlParams(
    '?seed=SAFE26&step=6&scene=ch5-pi-all-numbers&n=99999&m=3&event=one-in-100&scope=50000&dp=137504&sp=007&q=800102&piQuery=13750412'
  );
  assert.equal(parsed.sequenceLength, 10_000);
  assert.equal(parsed.simulations, 10);
  assert.equal(parsed.infinityEventId, 'one-in-100');
  assert.equal(parsed.piSearchScope, 50_000);
  assert.equal(parsed.digitPatternPreset, undefined);
  assert.equal(parsed.streamPatternPreset, '007');
  assert.equal('q' in parsed, false);
  assert.equal('piQuery' in parsed, false);
});

test('Legacy bookmarked scene URLs resolve cleanly and hydrate allow-listed presets', () => {
  assert.equal(resolveSceneId('ch5-pi-main'), 'ch5-pi-revisit');
  assert.equal(resolveSceneId('ch5-pi-choose'), 'ch5-pi-choose');
  assert.equal(resolveSceneId('ch5-pi-scan'), 'ch5-pi-scan');
  assert.equal(resolveSceneId('ch5-pi-found'), 'ch5-pi-found');
  assert.equal(resolveSceneId('ch5-pi-missing'), 'ch5-pi-missing');
  assert.equal(resolveSceneId('ch5-pi-limits'), 'ch5-pi-limits');
  assert.equal(resolveSceneId('ch3-inf-challenge'), 'ch3-wait-single-digit');
  assert.equal(resolveSceneId('ch4-stream-search'), 'ch4-hidden-all-patterns');
  assert.equal(resolveSceneId('ch6-meaning-main'), 'ch6-hidden-number');
  assert.equal(resolveSceneId('ch6-meaning-familiar'), 'ch6-hidden-number');
  assert.equal(resolveSceneId('ch6-meaning-message'), 'ch6-hidden-meaning');
  assert.equal(resolveSceneId('ch6-meaning-finale'), 'ch6-hidden-wrap');
  assert.equal(resolveSceneId('non-existent'), undefined);

  const storage = createMemoryStorage();
  const hydrated = hydrateInitialExperienceState(
    '?seed=TEST1&step=6&scene=ch5-pi-main&scope=25000&event=one-in-100&dp=2026&sp=007',
    storage
  );
  assert.equal(hydrated.resumedFromSavedProgress, false);
  assert.equal(hydrated.state.navigation.currentSceneId, 'ch5-pi-revisit');
  assert.equal(hydrated.state.experiment.seed, 'TEST1');
  assert.equal(hydrated.state.experiment.piSearchScope, 25_000);
  assert.equal(hydrated.state.experiment.infinityEventId, 'one-in-100');
  assert.equal(hydrated.state.experiment.activeDigitPattern, '2026');
  assert.equal(hydrated.state.experiment.probConfig.patternLength, 4);
  assert.equal(hydrated.state.experiment.streamTargetPattern, '007');
});

test('Persisted progress deduplicates repeated chapter IDs across v3 and v2 storage', () => {
  const v3Storage = createMemoryStorage({
    pi_lab_progress_v3: JSON.stringify({
      completedSceneIds: ['ch0-opening-main', 'ch0-opening-main'],
      completedChapterIds: ['ch0-opening', 'ch0-opening', 'ch1-coin'],
      lastVisitedSceneId: 'ch1-endless-sequence',
      lastUpdatedAt: 1000,
    }),
  });
  const loadedV3 = loadPersistedProgress(v3Storage);
  assert.ok(loadedV3);
  assert.deepEqual(loadedV3.completedSceneIds, ['ch0-opening-main']);
  assert.deepEqual(loadedV3.completedChapterIds, ['ch0-opening', 'ch1-coin']);

  const v2Storage = createMemoryStorage({
    [LEGACY_STORAGE_STEP_KEY]: '3',
    [LEGACY_STORAGE_COMPLETED_KEY]: JSON.stringify([1, 1, 2, 2]),
  });
  const loadedV2 = loadPersistedProgress(v2Storage);
  assert.ok(loadedV2);
  assert.deepEqual(loadedV2.completedChapterIds, ['ch0-opening', 'ch1-coin']);
});

test('sanitizeStreamPattern normalizes Persian and Arabic-Indic numerals and enforces max length', () => {
  assert.equal(sanitizeStreamPattern('۱۲۳۴۵۶۷۸', 6), '123456');
  assert.equal(sanitizeStreamPattern('٠١٢-٣٤٥', 6), '012345');
  assert.equal(sanitizeStreamPattern('abc777xyz', 6), '777');
});

test('Phase 1 storyFlow computes progressive step visibility with and without predictions', () => {
  assert.equal(getInitialStoryBeat(true), STORY_BEAT.PREDICT);
  assert.equal(getInitialStoryBeat(false), STORY_BEAT.EXPERIMENT);

  // With prediction: starts on predict, hiding experiment/result/discovery/continue
  const b0 = computeStoryStepVisibility(0, { hasPrediction: true, hasDeepDive: true });
  assert.equal(b0.question, true);
  assert.equal(b0.predict, true);
  assert.equal(b0.experiment, false);
  assert.equal(b0.result, false);
  assert.equal(b0.discovery, false);
  assert.equal(b0.deepDive, false);
  assert.equal(b0.continueAction, false);
  assert.equal(b0.currentStep, 'predict');

  // After predicting -> experiment opens while result/discovery remain gated
  const b1 = computeStoryStepVisibility(STORY_BEAT.EXPERIMENT, {
    hasPrediction: true,
    hasDeepDive: true,
  });
  assert.equal(b1.experiment, true);
  assert.equal(b1.result, false);
  assert.equal(b1.discovery, false);
  assert.equal(b1.continueAction, false);
  assert.equal(b1.currentStep, 'experiment');

  // Result revealed -> discovery still hidden until triggered
  const b2 = computeStoryStepVisibility(STORY_BEAT.RESULT, {
    hasPrediction: true,
    hasDeepDive: true,
  });
  assert.equal(b2.result, true);
  assert.equal(b2.discovery, false);
  assert.equal(b2.continueAction, false);
  assert.equal(b2.currentStep, 'result');

  // Discovery revealed -> deepDive and continue open together by default
  const b3 = computeStoryStepVisibility(STORY_BEAT.DISCOVERY, {
    hasPrediction: true,
    hasDeepDive: true,
  });
  assert.equal(b3.discovery, true);
  assert.equal(b3.deepDive, true);
  assert.equal(b3.continueAction, true);
  assert.equal(b3.currentStep, 'discovery');

  // Without prediction: negative or zero beats clamp safely straight to experiment
  const noPred = computeStoryStepVisibility(-3, {
    hasPrediction: false,
    hasResult: false,
    hasDiscovery: true,
  });
  assert.equal(noPred.beat, STORY_BEAT.EXPERIMENT);
  assert.equal(noPred.predict, false);
  assert.equal(noPred.experiment, true);
  assert.equal(noPred.discovery, false);

  // Without a separate result slot, discovery advances right after the experiment beat
  const noResultDiscovery = computeStoryStepVisibility(STORY_BEAT.RESULT, {
    hasPrediction: false,
    hasResult: false,
    hasDiscovery: true,
  });
  assert.equal(noResultDiscovery.result, false);
  assert.equal(noResultDiscovery.discovery, true);
  assert.equal(noResultDiscovery.continueAction, true);

  // Explicit separate continue beat waits until STORY_BEAT.CONTINUE
  const gatedContinue = computeStoryStepVisibility(STORY_BEAT.DISCOVERY, {
    hasPrediction: true,
    revealContinueWithDiscovery: false,
  });
  assert.equal(gatedContinue.discovery, true);
  assert.equal(gatedContinue.continueAction, false);

  const unlockedContinue = computeStoryStepVisibility(99, {
    hasPrediction: true,
    revealContinueWithDiscovery: false,
  });
  assert.equal(unlockedContinue.beat, STORY_BEAT.CONTINUE);
  assert.equal(unlockedContinue.continueAction, true);
  assert.equal(unlockedContinue.currentStep, 'continue');
});

test('Scene registry, loaders, active scene modules, chapter invariants, and cross-scene links are consistent', () => {
  const registryIds = defaultSceneRegistry.scenes.map((s) => s.id);
  const metadataIds = SCENE_METADATA_LIST.map((s) => s.id);
  const loaderIds = getRegisteredLoaderSceneIds();

  // 1-to-1 correspondence across CHAPTER_DEFINITIONS, SCENE_METADATA_LIST, and sceneComponents loaders
  assert.equal(new Set(registryIds).size, registryIds.length, 'Duplicate scene IDs in registry');
  assert.deepEqual(
    [...registryIds].sort(),
    [...metadataIds].sort(),
    'Registry scenes and SCENE_METADATA_LIST must match 1-to-1'
  );
  assert.deepEqual(
    [...registryIds].sort(),
    [...loaderIds].sort(),
    'Registry scenes and sceneComponents loaders must match 1-to-1'
  );

  // Every chapter's sceneIds must have sequential orderInChapter, valid chapterId, and zero cross-chapter duplicates
  const seenInChapters = new Set<string>();
  const sortedChapters = [...defaultSceneRegistry.chapters].sort(
    (a, b) => a.stepNumber - b.stepNumber
  );
  for (let i = 0; i < sortedChapters.length; i += 1) {
    const ch = sortedChapters[i];
    assert.equal(ch.stepNumber, i + 1, `Chapter ${ch.id} stepNumber must be sequential`);
    assert.ok(ch.sceneIds.length > 0, `Chapter ${ch.id} must have at least one scene`);
    ch.sceneIds.forEach((sId, idx) => {
      assert.equal(seenInChapters.has(sId), false, `Scene ${sId} appears in multiple chapters`);
      seenInChapters.add(sId);
      const sc = defaultSceneRegistry.getSceneById(sId);
      assert.ok(sc, `Missing metadata for ${sId}`);
      assert.equal(sc.chapterId, ch.id);
      assert.equal(sc.orderInChapter, idx + 1, `Scene ${sId} orderInChapter mismatch`);
    });
  }

  // Forward/backward traversal covers every scene in exact order
  for (let i = 0; i < defaultSceneRegistry.scenes.length; i += 1) {
    const sc = defaultSceneRegistry.scenes[i];
    assert.ok(getSceneComponentRegistration(sc.id), `Missing scene component loader for ${sc.id}`);
    const next = defaultSceneRegistry.getNextScene(sc.id);
    const prev = defaultSceneRegistry.getPrevScene(sc.id);
    assert.equal(next?.id, defaultSceneRegistry.scenes[i + 1]?.id);
    assert.equal(prev?.id, defaultSceneRegistry.scenes[i - 1]?.id);
  }

  // Validate every loader module path in sceneComponents.ts exists on disk and no active *Scene.tsx is orphaned
  const experienceDir = path.resolve(process.cwd(), 'src/experience');
  const sceneComponentsSrc = fs.readFileSync(path.join(experienceDir, 'sceneComponents.ts'), 'utf8');
  const loadedModuleFiles = new Set<string>();
  for (const match of sceneComponentsSrc.matchAll(
    /['"]([a-z0-9-]+)['"]\s*:\s*\(\)\s*=>\s*import\(\s*['"]([^'"]+)['"]\s*\)/g
  )) {
    const [, sceneId, relImport] = match;
    assert.ok(defaultSceneRegistry.isValidSceneId(sceneId), `Loader registered unknown scene ${sceneId}`);
    const resolvedTsx = path.resolve(experienceDir, `${relImport}.tsx`);
    assert.ok(fs.existsSync(resolvedTsx), `Missing scene module file for ${sceneId}: ${resolvedTsx}`);
    loadedModuleFiles.add(resolvedTsx);
  }
  assert.equal(loadedModuleFiles.size, registryIds.length, 'Every registered scene must map to a unique module file');

  const scenesDir = path.resolve(process.cwd(), 'src/components/scenes');
  const legacyDir = path.join(scenesDir, 'legacy');
  const collectActiveTsxFiles = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (fullPath === legacyDir) continue;
      if (entry.isDirectory()) {
        out.push(...collectActiveTsxFiles(fullPath));
      } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
        out.push(fullPath);
      }
    }
    return out;
  };

  const activeTsxFiles = collectActiveTsxFiles(scenesDir);
  const activeSceneFiles = activeTsxFiles.filter((f) => path.basename(f).endsWith('Scene.tsx'));
  for (const sceneFile of activeSceneFiles) {
    assert.ok(
      loadedModuleFiles.has(sceneFile),
      `Orphaned active scene component not registered in sceneComponents.ts: ${sceneFile}`
    );
  }

  // Validate every goToScene(...) and sceneId reference across active scene files, App.tsx, and finalLab.ts
  const filesToAudit = [
    ...activeTsxFiles,
    path.resolve(process.cwd(), 'src/App.tsx'),
    path.resolve(process.cwd(), 'src/lib/finalLab.ts'),
  ];
  for (const filePath of filesToAudit) {
    const source = fs.readFileSync(filePath, 'utf8');
    for (const match of source.matchAll(/goToScene\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const targetId = match[1];
      assert.ok(
        defaultSceneRegistry.isValidSceneId(targetId),
        `Invalid goToScene target "${targetId}" in ${filePath}`
      );
    }
    for (const match of source.matchAll(/sceneId:\s*['"]([^'"]+)['"]/g)) {
      const targetId = match[1];
      assert.ok(
        defaultSceneRegistry.isValidSceneId(targetId),
        `Invalid sceneId reference "${targetId}" in ${filePath}`
      );
    }
  }
});

test('Regression: Chapter 5 scan flow navigation, URL hydration, state isolation, and chapter completion', () => {
  const storage = createMemoryStorage();
  const hydrated = hydrateInitialExperienceState(
    '?seed=PI2026&step=6&scene=ch5-pi-scan&scope=25000',
    storage
  );
  let state = hydrated.state;
  assert.equal(state.navigation.currentChapterId, 'ch5-pi');
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-scan');
  assert.equal(state.experiment.piSearchScope, 25_000);

  // Branch: choose -> scan -> found -> missing -> limits -> all-numbers
  state = transitionToScene(state, 'ch5-pi-choose', defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-choose');
  state = setIsolatedSceneState(state, 'ch5-pi-choose', { draft: '800102' }, defaultSceneRegistry);

  state = transitionToScene(state, 'ch5-pi-scan', defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-scan');
  state = setIsolatedSceneState(state, 'ch5-pi-scan', { completedForKey: '800102@25000' }, defaultSceneRegistry);

  state = transitionToScene(state, 'ch5-pi-found', defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-found');
  state = transitionToScene(state, 'ch5-pi-missing', defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-missing');
  state = transitionToScene(state, 'ch5-pi-limits', defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-limits');
  state = transitionToNextScene(state, defaultSceneRegistry);
  assert.equal(state.navigation.currentSceneId, 'ch5-pi-all-numbers');

  // Resetting ch5-pi-scan must not wipe ch5-pi-choose state
  state = restartScene(state, 'ch5-pi-scan', defaultSceneRegistry);
  assert.equal(state.sceneStates['ch5-pi-scan'], undefined);
  assert.deepEqual(state.sceneStates['ch5-pi-choose'], { draft: '800102' });

  // Completing every scene in ch5-pi marks ch5-pi completed
  const ch5Scenes = defaultSceneRegistry.getScenesForChapter('ch5-pi');
  for (const sc of ch5Scenes) {
    state = markSceneCompleted(state, sc.id, defaultSceneRegistry);
  }
  assert.equal(state.progress.completedChapterIds.includes('ch5-pi'), true);
});
