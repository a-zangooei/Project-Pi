/**
 * Deterministic Seed & Pseudo-Random Number Generator (PRNG)
 *
 * Uses cyrb128 string hashing to map arbitrary seed strings (e.g. "PI2026")
 * deterministically into 32-bit state, combined with Mulberry32 PRNG.
 *
 * Notice:
 * - Two users on any browser/device with the same seed & stream name always get
 *   the exact same sequence of numbers and digits.
 * - Never uses Math.random() for seeded experiments.
 */

export const DEFAULT_SEED = 'PI2026';

/**
 * Canonical isolated stream identifiers so independent experiments never
 * interfere with one another's PRNG consumption under a shared master seed.
 */
export const PRNG_STREAMS = {
  OPENING_DIGIT_STREAM: 'ch0-opening-digit-stream-v1',
  OPENING_TARGET_PATTERN: 'ch0-opening-target-pattern-v1',
  OPENING_SAMPLE_LENGTH: 'ch0-opening-sample-length-v1',
  OPENING_PLANT_POSITION: 'ch0-opening-plant-position-v1',
  ENGLISH_WORD_TRIAL: 'ch6-english-word-trial-v1',
  CH2_FAIR_DIE: 'ch2-fair-die',
  CH2_FAIR_BINARY: 'ch2-fair-binary',
  CH3_ATTEMPTS: 'ch3-attempts-v1',
  CH4_STREAM_HUNT: 'ch4-stream-hunt-v1',
  CH5_RANDOM_VS_PI: 'ch5-random-vs-pi-v1',
  CH6_MULTI_PATTERN: 'ch6-posthoc-paired-v1',
  CH6_SURPRISE_FACTORY: 'ch6-surprise-factory-v1',
  FINAL_LAB_BUILDER: 'final-lab-builder-v1',
  FINAL_LAB_RARE: 'final-lab-rare-v1',
  FINAL_LAB_COMPARE: 'final-lab-compare-v1',
} as const;

export type PrngStreamId = (typeof PRNG_STREAMS)[keyof typeof PRNG_STREAMS];

export interface DeterministicRng {
  readonly seed: string;
  readonly stream: string;
  /** Returns a deterministic uint32 in [0, 2^32 - 1] */
  nextUint32(): number;
  /** Returns a deterministic float in [0, 1) */
  nextFloat(): number;
  /** Returns a uniform integer in [0, maxExclusive - 1] using rejection sampling */
  nextInt(maxExclusive: number): number;
  /** Returns a uniform decimal digit character '0'..'9' */
  nextDigit(): string;
  /** Generates a string of `length` uniform decimal digits */
  nextDigits(length: number): string;
}

/**
 * Normalizes a user-entered seed string. Trims outer whitespace and falls back
 * to DEFAULT_SEED if empty.
 */
export function normalizeSeed(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_SEED;
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_SEED;
  return trimmed.slice(0, 48);
}

/**
 * Generates a fresh human-readable seed code (e.g. "PI-7492").
 * Note: This is only called when the user explicitly clicks "Generate Seed"
 * to pick a new starting seed; all experiments downstream are 100% deterministic.
 */
export function createRandomSeedCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    const t = Date.now() >>> 0;
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[((t >>> (i * 5)) ^ (i * 7 + 3)) % alphabet.length];
    }
  }
  return `PI-${suffix}`;
}

/**
 * cyrb128 hash: converts an arbitrary string into four 32-bit unsigned integers.
 * Reference: public-domain cyrb128 hash by bryc.
 */
export function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/**
 * Mulberry32 core generator returning 32-bit unsigned integer per step.
 */
export function mulberry32Next(stateObj: { a: number }): number {
  stateObj.a = (stateObj.a + 0x6d2b79f5) | 0;
  let t = Math.imul(stateObj.a ^ (stateObj.a >>> 15), 1 | stateObj.a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/**
 * Creates a deterministic PRNG stream bound to (seed, streamName).
 * Different stream names yield independent deterministic sequences for the same master seed.
 */
export function createPrng(seed: string, streamName = 'default'): DeterministicRng {
  const cleanSeed = normalizeSeed(seed);
  const [h1, h2] = cyrb128(`${cleanSeed}::${streamName}`);
  const state = { a: (h1 ^ h2) >>> 0 };
  // Warm up 4 rounds for avalanche dispersion
  for (let i = 0; i < 4; i++) {
    mulberry32Next(state);
  }

  const nextUint32 = (): number => mulberry32Next(state);

  const nextFloat = (): number => nextUint32() / 4294967296;

  const nextInt = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new Error(`maxExclusive must be a positive integer, got ${maxExclusive}`);
    }
    if (maxExclusive === 1) return 0;
    // Rejection sampling eliminates modulo bias on 2^32 range
    const limit = Math.floor(4294967296 / maxExclusive) * maxExclusive;
    let r = nextUint32();
    while (r >= limit) {
      r = nextUint32();
    }
    return r % maxExclusive;
  };

  const nextDigit = (): string => String(nextInt(10));

  const nextDigits = (length: number): string => {
    const safeLen = Math.max(0, Math.floor(length));
    const chars: string[] = new Array(safeLen);
    for (let i = 0; i < safeLen; i++) {
      chars[i] = String(nextInt(10));
    }
    return chars.join('');
  };

  return {
    seed: cleanSeed,
    stream: streamName,
    nextUint32,
    nextFloat,
    nextInt,
    nextDigit,
    nextDigits,
  };
}

/**
 * Creates an isolated deterministic PRNG bound to (seed, streamId, optional sub-scope).
 */
export function createIsolatedStreamRng(
  seed: string,
  streamId: string,
  scopeTag?: string
): DeterministicRng {
  const qualifiedStream = scopeTag ? `${streamId}:${scopeTag}` : streamId;
  return createPrng(seed, qualifiedStream);
}

/**
 * Deterministic Fisher-Yates shuffle using a provided DeterministicRng.
 */
export function shuffleDeterministic<T>(items: readonly T[], rng: DeterministicRng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
