/**
 * Reproducible URL State Serializer & Parser (GitHub Pages subpath-safe)
 *
 * Restores seed, step, and probability lab configuration from query parameters.
 * Never embeds personal inputs (birthdays, phone numbers, student IDs) in URLs.
 */

import { DEFAULT_SEED, normalizeSeed } from './prng';

export const TOTAL_STEPS = 8;
export const MIN_PATTERN_LENGTH = 1;
export const MAX_PATTERN_LENGTH = 6;
export const MIN_SEQUENCE_LENGTH = 10;
export const MAX_SEQUENCE_LENGTH = 10000;
export const MIN_SIMULATIONS = 10;
export const MAX_SIMULATIONS = 500;

export const ALLOWED_INFINITY_EVENTS = [
  'one-in-10',
  'one-in-32',
  'one-in-100',
] as const;

export const ALLOWED_PI_SCOPES = [10000, 25000, 50000, 100000] as const;

/** Preset-only digit patterns allowed in shareable URLs (never custom/personal input). */
export const ALLOWED_DIGIT_PRESETS = ['123', '777', '42', '2026', '111'] as const;

/** Preset-only stream patterns allowed in shareable URLs (never custom/personal input). */
export const ALLOWED_STREAM_PRESETS = [
  '777',
  '123',
  '42',
  '007',
  '2026',
  '00000',
  '725',
  '72519',
  '12345',
  '111',
  '987',
  '0000',
] as const;

export type ShareableInfinityEventId = (typeof ALLOWED_INFINITY_EVENTS)[number];
export type ShareablePiScope = (typeof ALLOWED_PI_SCOPES)[number];
export type ShareableDigitPreset = (typeof ALLOWED_DIGIT_PRESETS)[number];
export type ShareableStreamPreset = (typeof ALLOWED_STREAM_PRESETS)[number];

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
  /** Optional Chapter 3 rare-event preset identifier */
  infinityEventId?: ShareableInfinityEventId;
  /** Optional Chapter 5 local Pi search scope preset */
  piSearchScope?: ShareablePiScope;
  /** Optional Chapter 2 preset-only digit pattern (custom input is never emitted) */
  digitPatternPreset?: ShareableDigitPreset;
  /** Optional Chapter 4 preset-only stream pattern (custom input is never emitted) */
  streamPatternPreset?: ShareableStreamPreset;
}

export function clampStep(rawStep: number): number {
  if (!Number.isFinite(rawStep)) return 1;
  return Math.max(1, Math.min(TOTAL_STEPS, Math.floor(rawStep)));
}

export function clampPatternLength(rawK: number): number {
  if (!Number.isFinite(rawK)) return 3;
  return Math.max(MIN_PATTERN_LENGTH, Math.min(MAX_PATTERN_LENGTH, Math.floor(rawK)));
}

export function clampSequenceLength(rawN: number): number {
  if (!Number.isFinite(rawN)) return 1000;
  return Math.max(MIN_SEQUENCE_LENGTH, Math.min(MAX_SEQUENCE_LENGTH, Math.floor(rawN)));
}

export function clampSimulations(rawM: number): number {
  if (!Number.isFinite(rawM)) return 100;
  return Math.max(MIN_SIMULATIONS, Math.min(MAX_SIMULATIONS, Math.floor(rawM)));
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

export function sanitizeInfinityEventParam(
  raw: string | null | undefined
): ShareableInfinityEventId | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return (ALLOWED_INFINITY_EVENTS as readonly string[]).includes(trimmed)
    ? (trimmed as ShareableInfinityEventId)
    : undefined;
}

export function sanitizePiScopeParam(
  raw: string | number | null | undefined
): ShareablePiScope | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === 'string' && raw.trim() === '') return undefined;
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(num)) return undefined;
  return (ALLOWED_PI_SCOPES as readonly number[]).includes(num)
    ? (num as ShareablePiScope)
    : undefined;
}

export function sanitizeDigitPresetParam(
  raw: string | null | undefined
): ShareableDigitPreset | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return (ALLOWED_DIGIT_PRESETS as readonly string[]).includes(trimmed)
    ? (trimmed as ShareableDigitPreset)
    : undefined;
}

export function sanitizeStreamPresetParam(
  raw: string | null | undefined
): ShareableStreamPreset | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return (ALLOWED_STREAM_PRESETS as readonly string[]).includes(trimmed)
    ? (trimmed as ShareableStreamPreset)
    : undefined;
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
      state.sequenceLength = clampSequenceLength(rawN);
    }
  }

  const mParam = params.get('m');
  if (mParam !== null && mParam.trim() !== '') {
    const rawM = Number(mParam);
    if (Number.isFinite(rawM)) {
      state.simulations = clampSimulations(rawM);
    }
  }

  const runParam = params.get('run');
  if (runParam !== null && runParam.trim() !== '') {
    const rawRun = Number(runParam);
    if (Number.isFinite(rawRun)) {
      state.runNumber = clampRunNumber(rawRun);
    }
  }

  const eventParam = sanitizeInfinityEventParam(params.get('event'));
  if (eventParam) {
    state.infinityEventId = eventParam;
  }

  const scopeParam = sanitizePiScopeParam(params.get('scope'));
  if (scopeParam !== undefined) {
    state.piSearchScope = scopeParam;
  }

  const digitPreset = sanitizeDigitPresetParam(params.get('dp'));
  if (digitPreset) {
    state.digitPatternPreset = digitPreset;
  }

  const streamPreset = sanitizeStreamPresetParam(params.get('sp'));
  if (streamPreset) {
    state.streamPatternPreset = streamPreset;
  }

  return state;
}

/**
 * Builds a relative or full shareable URL preserving the current origin and pathname
 * (including GitHub Pages project subpaths like /repo-name/).
 * Only non-personal numeric parameters and allow-listed preset tokens are emitted.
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
    params.set('n', String(clampSequenceLength(state.sequenceLength)));
  }
  if (state.simulations !== undefined) {
    params.set('m', String(clampSimulations(state.simulations)));
  }
  if (state.runNumber !== undefined) {
    params.set('run', String(clampRunNumber(state.runNumber)));
  }

  const cleanEvent = sanitizeInfinityEventParam(state.infinityEventId);
  if (cleanEvent) {
    params.set('event', cleanEvent);
  }
  const cleanScope = sanitizePiScopeParam(state.piSearchScope);
  if (cleanScope !== undefined) {
    params.set('scope', String(cleanScope));
  }
  const cleanDigitPreset = sanitizeDigitPresetParam(state.digitPatternPreset);
  if (cleanDigitPreset) {
    params.set('dp', cleanDigitPreset);
  }
  const cleanStreamPreset = sanitizeStreamPresetParam(state.streamPatternPreset);
  if (cleanStreamPreset) {
    params.set('sp', cleanStreamPreset);
  }

  if (baseHref) {
    const url = new URL(baseHref);
    url.search = params.toString();
    url.hash = '';
    return url.toString();
  }

  return `?${params.toString()}`;
}
