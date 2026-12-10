/**
 * Reproducible URL State Serializer & Parser (GitHub Pages subpath-safe)
 *
 * Restores seed, step, and probability lab configuration from query parameters.
 * Never embeds personal inputs (birthdays, phone numbers, student IDs) in URLs.
 */

import { DEFAULT_SEED, normalizeSeed } from './prng';

export const TOTAL_STEPS = 7;
export const MIN_PATTERN_LENGTH = 1;
export const MAX_PATTERN_LENGTH = 6;

export interface LabUrlState {
  seed: string;
  step: number;
  /** Optional scene identifier within the experience */
  scene?: string;
  /** Optional probability lab configuration */
  patternLength?: number;
  sequenceLength?: number;
  simulations?: number;
  runNumber?: number;
}

export function clampStep(rawStep: number): number {
  if (!Number.isFinite(rawStep)) return 1;
  return Math.max(1, Math.min(TOTAL_STEPS, Math.floor(rawStep)));
}

export function clampPatternLength(rawK: number): number {
  if (!Number.isFinite(rawK)) return 3;
  return Math.max(MIN_PATTERN_LENGTH, Math.min(MAX_PATTERN_LENGTH, Math.floor(rawK)));
}

export function clampRunNumber(rawRun: number): number {
  if (!Number.isFinite(rawRun)) return 1;
  return Math.max(1, Math.min(9999, Math.floor(rawRun)));
}

export function sanitizeSceneParam(rawScene: string | null | undefined): string | undefined {
  if (!rawScene) return undefined;
  const trimmed = rawScene.trim();
  if (!trimmed || trimmed.length > 64) return undefined;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return undefined;
  return trimmed;
}

export function parseLabUrlParams(search: string): LabUrlState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawSeed = params.get('seed');
  const seed = rawSeed ? normalizeSeed(rawSeed) : DEFAULT_SEED;

  const rawStep = params.get('step');
  const rawLesson = params.get('lesson');
  let step = 1;
  if (rawStep !== null && rawStep.trim() !== '') {
    step = clampStep(Number(rawStep));
  } else if (rawLesson !== null && rawLesson.trim() !== '') {
    const lessonIdx = Number(rawLesson);
    step = Number.isFinite(lessonIdx) ? clampStep(Math.floor(lessonIdx) + 1) : 1;
  }

  const state: LabUrlState = { seed, step };

  const sceneParam = sanitizeSceneParam(params.get('scene'));
  if (sceneParam) {
    state.scene = sceneParam;
  }

  const kParam = params.get('k');
  if (kParam !== null && kParam.trim() !== '') {
    const rawK = Number(kParam);
    if (Number.isFinite(rawK)) {
      state.patternLength = clampPatternLength(rawK);
    }
  }

  const nParam = params.get('n');
  if (nParam !== null && nParam.trim() !== '') {
    const rawN = Number(nParam);
    if (Number.isFinite(rawN)) {
      state.sequenceLength = Math.max(10, Math.min(10000, Math.floor(rawN)));
    }
  }

  const mParam = params.get('m');
  if (mParam !== null && mParam.trim() !== '') {
    const rawM = Number(mParam);
    if (Number.isFinite(rawM)) {
      state.simulations = Math.max(10, Math.min(500, Math.floor(rawM)));
    }
  }

  const runParam = params.get('run');
  if (runParam !== null && runParam.trim() !== '') {
    const rawRun = Number(runParam);
    if (Number.isFinite(rawRun)) {
      state.runNumber = clampRunNumber(rawRun);
    }
  }

  return state;
}

/**
 * Builds a relative or full shareable URL preserving the current origin and pathname
 * (including GitHub Pages project subpaths like /repo-name/).
 */
export function buildShareableUrl(
  state: LabUrlState,
  baseHref?: string
): string {
  const params = new URLSearchParams();
  params.set('seed', normalizeSeed(state.seed));
  params.set('step', String(clampStep(state.step)));

  const cleanScene = sanitizeSceneParam(state.scene);
  if (cleanScene) {
    params.set('scene', cleanScene);
  }

  if (state.patternLength !== undefined) {
    params.set('k', String(clampPatternLength(state.patternLength)));
  }
  if (state.sequenceLength !== undefined) {
    params.set('n', String(state.sequenceLength));
  }
  if (state.simulations !== undefined) {
    params.set('m', String(state.simulations));
  }
  if (state.runNumber !== undefined) {
    params.set('run', String(clampRunNumber(state.runNumber)));
  }

  if (baseHref) {
    const url = new URL(baseHref);
    url.search = params.toString();
    url.hash = '';
    return url.toString();
  }

  return `?${params.toString()}`;
}
