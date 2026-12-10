/**
 * Reproducible URL State Serializer & Parser (GitHub Pages subpath-safe)
 *
 * Restores seed, step, and probability lab configuration from query parameters.
 * Never embeds personal inputs (birthdays, phone numbers, student IDs) in URLs.
 */

import { DEFAULT_SEED, normalizeSeed } from './prng';

export const TOTAL_STEPS = 8;

export interface LabUrlState {
  seed: string;
  step: number;
  /** Optional probability lab configuration */
  patternLength?: number;
  sequenceLength?: number;
  simulations?: number;
}

export function clampStep(rawStep: number): number {
  if (!Number.isFinite(rawStep)) return 1;
  return Math.max(1, Math.min(TOTAL_STEPS, Math.floor(rawStep)));
}

export function parseLabUrlParams(search: string): LabUrlState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawSeed = params.get('seed');
  const seed = rawSeed ? normalizeSeed(rawSeed) : DEFAULT_SEED;

  const rawStep = params.get('step');
  const step = rawStep ? clampStep(Number(rawStep)) : 1;

  const state: LabUrlState = { seed, step };

  const rawK = Number(params.get('k'));
  if (Number.isInteger(rawK) && rawK >= 1 && rawK <= 8) {
    state.patternLength = rawK;
  }

  const rawN = Number(params.get('n'));
  if (Number.isInteger(rawN) && rawN >= 10 && rawN <= 20000) {
    state.sequenceLength = rawN;
  }

  const rawM = Number(params.get('m'));
  if (Number.isInteger(rawM) && rawM >= 10 && rawM <= 1000) {
    state.simulations = rawM;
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

  if (state.patternLength !== undefined) {
    params.set('k', String(state.patternLength));
  }
  if (state.sequenceLength !== undefined) {
    params.set('n', String(state.sequenceLength));
  }
  if (state.simulations !== undefined) {
    params.set('m', String(state.simulations));
  }

  if (baseHref) {
    const url = new URL(baseHref);
    url.search = params.toString();
    url.hash = '';
    return url.toString();
  }

  return `?${params.toString()}`;
}
