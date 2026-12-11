/**
 * Pure Mathematics & Reproducible Simulation Engine for Chapters 1 & 2
 * ("Understanding Infinity": deterministic periodic sequences, fair dice,
 * and fair independent binary sequences with exact KMP Markov probabilities).
 *
 * Scientific commitments:
 * - Zero Math.random(); every stochastic trial binds deterministically to (seed, stream).
 * - Periodic sequence checks prove inclusion/exclusion across the ENTIRE infinite rule,
 *   distinct from checking only the visible prefix.
 * - Binary occurrence probabilities are computed exactly via the (k+1)×(k+1) KMP
 *   prefix-automaton Markov transition matrix (handling self-overlaps faithfully).
 * - Finite non-zero miss probabilities are tracked in log10 space so huge finite
 *   lengths never falsely collapse to 0% miss / 100% certainty.
 */

import { formatFaNumber } from './persianFormat';
import { findAllMatchIndices, validateDigitQuery } from './piSearch';
import { createPrng } from './prng';

export type PeriodicSequenceKind = 'all-ones' | 'alternating-10';

export const MIN_DIE_ROLLS = 1;
export const MAX_CUSTOM_DIE_ROLLS = 500;
export const MAX_STORED_DIE_HISTORY = 120;

export interface PeriodicPatternInspection {
  readonly kind: PeriodicSequenceKind;
  readonly query: string;
  readonly isValid: boolean;
  readonly validationError?: string;
  readonly visibleSlice: string;
  readonly matchIndicesInVisible: readonly number[];
  readonly foundInVisible: boolean;
  /** True iff the deterministic infinite periodic sequence contains this pattern at all */
  readonly existsInInfiniteRule: boolean;
  /** Plain-language Persian reason explaining why it appears or can never appear */
  readonly ruleReasonFa: string;
}

export interface DieRollBatchResult {
  readonly rolls: readonly number[];
  readonly counts: readonly [number, number, number, number, number, number];
  readonly sixCount: number;
  readonly firstSixRoll1Based: number | null;
  readonly exactProbAtLeastOneSix: number;
}

export interface BinaryLengthPoint {
  readonly length: number;
  readonly probability: number;
}

export interface BinaryTrialBatchResult {
  readonly pattern: string;
  readonly sequenceLength: number;
  readonly numTrials: number;
  readonly hits: number;
  readonly empiricalRate: number;
  readonly exactProbability: number;
}

export interface DisjointBlockMissSummary {
  readonly patternLength: number;
  readonly sequenceLength: number;
  readonly independentBlocks: number;
  readonly singlePositionProb: number;
  readonly singlePositionDenominator: number;
  /** Standard floating value (may underflow near 0 for gigantic lengths; use log10Miss for bounds) */
  readonly missProbabilityApprox: number;
  /** Exact base-10 logarithm of (1 - 2^-k)^blocks (<= 0, finite for all finite inputs) */
  readonly log10MissProbability: number;
  /** Always true when sequenceLength is finite and patternLength >= 1 */
  readonly strictlyPositive: boolean;
}

/* -------------------------------------------------------------------------- */
/* 1. Chapter 1 — Deterministic Periodic Infinite Sequences                   */
/* -------------------------------------------------------------------------- */

export function buildConstantOnes(length: number): string {
  const safe = Math.max(0, Math.min(2000, Math.floor(length)));
  return '1'.repeat(safe);
}

export function buildAlternatingOneZero(length: number, startWith: '1' | '0' = '1'): string {
  const safe = Math.max(0, Math.min(2000, Math.floor(length)));
  const chars = new Array<string>(safe);
  const first = startWith;
  const second = startWith === '1' ? '0' : '1';
  for (let i = 0; i < safe; i += 1) {
    chars[i] = i % 2 === 0 ? first : second;
  }
  return chars.join('');
}

export function buildPeriodicSequence(kind: PeriodicSequenceKind, length: number): string {
  return kind === 'all-ones'
    ? buildConstantOnes(length)
    : buildAlternatingOneZero(length, '1');
}

/**
 * Checks strictly whether a digit string `pattern` ever appears anywhere inside
 * the infinite periodic sequence defined by `kind`.
 */
export function patternExistsInPeriodicInfinite(
  kind: PeriodicSequenceKind,
  pattern: string
): boolean {
  if (!pattern || !/^[0-9]+$/.test(pattern)) {
    return false;
  }
  if (kind === 'all-ones') {
    return /^1+$/.test(pattern);
  }
  // Infinite sequence 10101010... contains only '0' and '1' with strictly alternating neighbors
  if (!/^[01]+$/.test(pattern)) {
    return false;
  }
  return !pattern.includes('00') && !pattern.includes('11');
}

export function describePeriodicRuleReason(
  kind: PeriodicSequenceKind,
  pattern: string,
  exists: boolean
): string {
  if (kind === 'all-ones') {
    if (exists) {
      return 'چون این الگو فقط از رقم «1» ساخته شده، در سراسر دنبالهٔ تکرارشونده دیده می‌شود.';
    }
    const intruder = pattern.split('').find((ch) => ch !== '1') ?? 'دیگر';
    return `این دنباله فقط رقم «1» تولید می‌کند و تا بی‌نهایت هم هرگز رقم «${intruder}» در آن ساخته نمی‌شود.`;
  }

  if (exists) {
    return 'چون در این الگو «1» و «0» یکی‌درمیان آمده‌اند، بارها درون دنبالهٔ متناوب ظاهر می‌شود.';
  }
  const nonBinary = pattern.split('').find((ch) => ch !== '0' && ch !== '1');
  if (nonBinary) {
    return `این دنباله فقط با «1» و «0» ساخته شده است؛ پس رقم «${nonBinary}» هیچ‌وقت در آن دیده نمی‌شود.`;
  }
  if (pattern.includes('11') && pattern.includes('00')) {
    return 'اینجا هم «11» و هم «00» کنار هم آمده‌اند، اما در دنبالهٔ متناوب هیچ دو رقمِ یکسانی کنار هم قرار نمی‌گیرند.';
  }
  const pair = pattern.includes('11') ? '11' : '00';
  return `در دنبالهٔ متناوب هر رقم بلافاصله عوض می‌شود؛ پس «${pair}» تا بی‌نهایت هم هرگز کنار هم قرار نمی‌گیرد.`;
}

export function inspectPeriodicInfinitePattern(
  kind: PeriodicSequenceKind,
  rawQuery: string,
  visibleLength = 32,
  maxQueryLength = 10
): PeriodicPatternInspection {
  const visibleSlice = buildPeriodicSequence(kind, visibleLength);
  const validation = validateDigitQuery(rawQuery, maxQueryLength);
  if (!validation.isValid) {
    return {
      kind,
      query: validation.query,
      isValid: false,
      validationError: validation.error,
      visibleSlice,
      matchIndicesInVisible: [],
      foundInVisible: false,
      existsInInfiniteRule: false,
      ruleReasonFa: validation.error ?? '',
    };
  }

  const query = validation.query;
  const matchIndicesInVisible = findAllMatchIndices(visibleSlice, query);
  const existsInInfiniteRule = patternExistsInPeriodicInfinite(kind, query);

  return {
    kind,
    query,
    isValid: true,
    visibleSlice,
    matchIndicesInVisible,
    foundInVisible: matchIndicesInVisible.length > 0,
    existsInInfiniteRule,
    ruleReasonFa: describePeriodicRuleReason(kind, query, existsInInfiniteRule),
  };
}

/**
 * Returns a boolean mask highlighting every character covered by at least one match
 * (including overlapping occurrences).
 */
export function buildMatchMask(
  sequence: string,
  matchIndices: readonly number[],
  patternLength: number
): boolean[] {
  const mask = new Array<boolean>(sequence.length).fill(false);
  if (patternLength <= 0 || matchIndices.length === 0) return mask;
  for (const start of matchIndices) {
    const end = Math.min(sequence.length, start + patternLength);
    for (let i = Math.max(0, start); i < end; i += 1) {
      mask[i] = true;
    }
  }
  return mask;
}

/* -------------------------------------------------------------------------- */
/* 2. Chapter 2 — Fair Independent Six-Sided Die                              */
/* -------------------------------------------------------------------------- */

export function clampDieRollCount(raw: number): number {
  if (!Number.isFinite(raw)) return MIN_DIE_ROLLS;
  return Math.max(MIN_DIE_ROLLS, Math.min(MAX_CUSTOM_DIE_ROLLS, Math.floor(raw)));
}

/**
 * Exact probability P(at least one 6 in n independent fair die rolls) = 1 - (5/6)^n.
 */
export function exactAtLeastOneSixProbability(totalRolls: number): number {
  const n = Math.max(0, Math.floor(totalRolls));
  if (n === 0) return 0;
  return 1 - Math.exp(n * Math.log(5 / 6));
}

export function rollFairDieSequence(params: {
  seed: string;
  count: number;
  runNumber: number;
  streamPrefix?: string;
}): DieRollBatchResult {
  const { seed, count, runNumber, streamPrefix = 'ch2-fair-die' } = params;
  const safeCount = clampDieRollCount(count);
  const safeRun = Math.max(0, Math.floor(runNumber));
  const rng = createPrng(seed, `${streamPrefix}:run-${safeRun}:n-${safeCount}`);

  const rolls = new Array<number>(safeCount);
  const counts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  let firstSixRoll1Based: number | null = null;

  for (let i = 0; i < safeCount; i += 1) {
    const face = rng.nextInt(6) + 1;
    rolls[i] = face;
    counts[face - 1] += 1;
    if (face === 6 && firstSixRoll1Based === null) {
      firstSixRoll1Based = i + 1;
    }
  }

  return {
    rolls,
    counts,
    sixCount: counts[5],
    firstSixRoll1Based,
    exactProbAtLeastOneSix: exactAtLeastOneSixProbability(safeCount),
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Chapter 2 — Fair Independent Binary Sequence & Exact KMP Automaton      */
/* -------------------------------------------------------------------------- */

export function isValidBinaryPattern(pattern: string, maxLength = 16): boolean {
  return pattern.length >= 1 && pattern.length <= maxLength && /^[01]+$/.test(pattern);
}

export function generateFairBinarySequence(params: {
  seed: string;
  length: number;
  runNumber: number;
  streamPrefix?: string;
}): string {
  const { seed, length, runNumber, streamPrefix = 'ch2-fair-binary' } = params;
  const safeLen = Math.max(0, Math.min(2000, Math.floor(length)));
  const safeRun = Math.max(0, Math.floor(runNumber));
  const rng = createPrng(seed, `${streamPrefix}:run-${safeRun}`);
  const chars = new Array<string>(safeLen);
  for (let i = 0; i < safeLen; i += 1) {
    chars[i] = rng.nextInt(2) === 1 ? '1' : '0';
  }
  return chars.join('');
}

function buildBinaryTransitionMatrix(pattern: string): number[][] {
  const k = pattern.length;
  const size = k + 1;
  const matrix: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const alphabet = ['0', '1'] as const;

  for (let state = 0; state < k; state += 1) {
    const prefix = pattern.slice(0, state);
    for (const bit of alphabet) {
      const candidate = prefix + bit;
      let nextState = Math.min(k, state + 1);
      while (nextState > 0 && !candidate.endsWith(pattern.slice(0, nextState))) {
        nextState -= 1;
      }
      matrix[state][nextState] += 0.5;
    }
  }

  // Absorbing state: pattern has already appeared at least once
  matrix[k][k] = 1;
  return matrix;
}

function multiplyMatrices(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    const rowA = a[i];
    const rowOut = out[i];
    for (let m = 0; m < n; m += 1) {
      const val = rowA[m];
      if (val === 0) continue;
      const rowB = b[m];
      for (let j = 0; j < n; j += 1) {
        rowOut[j] += val * rowB[j];
      }
    }
  }
  return out;
}

function matrixPower(base: number[][], exponent: number): number[][] {
  const n = base.length;
  let result: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n).fill(0);
    row[i] = 1;
    return row;
  });
  let factor = base;
  let exp = exponent;
  while (exp > 0) {
    if ((exp & 1) === 1) {
      result = multiplyMatrices(result, factor);
    }
    exp = Math.floor(exp / 2);
    if (exp > 0) {
      factor = multiplyMatrices(factor, factor);
    }
  }
  return result;
}

/**
 * Exact probability that `pattern` (over {'0','1'}) occurs at least once inside a
 * length-`sequenceLength` sequence of independent fair bits (P(0) = P(1) = 1/2).
 */
export function exactBinaryPatternProbability(pattern: string, sequenceLength: number): number {
  if (!isValidBinaryPattern(pattern)) {
    throw new Error(`Invalid binary pattern: "${pattern}"`);
  }
  const n = Math.floor(sequenceLength);
  const k = pattern.length;
  if (n < k) return 0;

  const transition = buildBinaryTransitionMatrix(pattern);
  const powered = matrixPower(transition, n);
  return Math.max(0, Math.min(1, powered[0][k]));
}

export function buildBinaryLengthCurve(
  pattern: string,
  lengths: readonly number[]
): BinaryLengthPoint[] {
  return lengths.map((length) => ({
    length,
    probability: exactBinaryPatternProbability(pattern, length),
  }));
}

export function runBinaryPatternTrials(params: {
  seed: string;
  pattern: string;
  sequenceLength: number;
  numTrials: number;
  runNumber: number;
  streamPrefix?: string;
}): BinaryTrialBatchResult {
  const {
    seed,
    pattern,
    sequenceLength,
    numTrials,
    runNumber,
    streamPrefix = 'ch2-binary-trials',
  } = params;
  if (!isValidBinaryPattern(pattern)) {
    throw new Error(`Invalid binary pattern: "${pattern}"`);
  }
  const safeLen = Math.max(1, Math.min(500, Math.floor(sequenceLength)));
  const safeTrials = Math.max(1, Math.min(200, Math.floor(numTrials)));
  const safeRun = Math.max(0, Math.floor(runNumber));
  const rng = createPrng(seed, `${streamPrefix}:${pattern}:n-${safeLen}:run-${safeRun}`);

  let hits = 0;
  for (let t = 0; t < safeTrials; t += 1) {
    const chars = new Array<string>(safeLen);
    for (let i = 0; i < safeLen; i += 1) {
      chars[i] = rng.nextInt(2) === 1 ? '1' : '0';
    }
    if (chars.join('').includes(pattern)) {
      hits += 1;
    }
  }

  return {
    pattern,
    sequenceLength: safeLen,
    numTrials: safeTrials,
    hits,
    empiricalRate: hits / safeTrials,
    exactProbability: exactBinaryPatternProbability(pattern, safeLen),
  };
}

/**
 * Computes the simple non-overlapping block upper bound (1 - 2^-k)^floor(n / k)
 * for missing a k-bit pattern across a finite fair binary sequence of length n.
 * Safe in log10 space for arbitrarily large finite lengths.
 */
export function disjointBlockMissProbability(
  patternLength: number,
  sequenceLength: number
): DisjointBlockMissSummary {
  const k = Math.max(1, Math.min(20, Math.floor(patternLength)));
  const n = Math.max(0, Math.floor(sequenceLength));
  const independentBlocks = Math.floor(n / k);
  const singlePositionDenominator = Math.pow(2, k);
  const singlePositionProb = 1 / singlePositionDenominator;

  const logMiss = independentBlocks === 0 ? 0 : independentBlocks * Math.log1p(-singlePositionProb);
  const log10MissProbability = logMiss / Math.LN10;
  const missProbabilityApprox = independentBlocks === 0 ? 1 : Math.exp(logMiss);

  return {
    patternLength: k,
    sequenceLength: n,
    independentBlocks,
    singlePositionProb,
    singlePositionDenominator,
    missProbabilityApprox,
    log10MissProbability,
    strictlyPositive: true,
  };
}

/**
 * Formats a finite binary hit probability honestly so values strictly between 0 and 1
 * never falsely display as 0% (impossible) or 100% (guaranteed).
 */
export function formatHonestFiniteHitPercentFa(probability: number, decimals = 1): string {
  if (probability <= 0) return '۰٪';
  if (probability >= 1) return '۱۰۰٪';
  const pct = probability * 100;
  if (pct > 99.9) {
    return 'بیش از ۹۹٫۹٪ (کمتر از ۱۰۰٪)';
  }
  if (pct < 0.1) {
    return 'کمتر از ۰٫۱٪ (بیشتر از ۰٪)';
  }
  const formatted = new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(pct);
  return `${formatted}٪`;
}

/**
 * Formats a strictly positive finite miss probability using its log10 exponent
 * when IEEE-754 floating point gets tiny, never pretending the chance is zero.
 */
export function formatFiniteMissChanceFa(log10MissProbability: number): string {
  if (log10MissProbability >= 0) return '۱۰۰٪';
  const pctLog10 = log10MissProbability + 2; // log10(prob * 100)
  if (pctLog10 >= -1) {
    const pct = Math.pow(10, pctLog10);
    return `${formatFaNumber(pct, pct >= 10 ? 1 : 2)}٪`;
  }
  if (pctLog10 >= -4) {
    const pct = Math.pow(10, pctLog10);
    const small = new Intl.NumberFormat('fa-IR', {
      maximumSignificantDigits: 2,
    }).format(pct);
    return `${small}٪`;
  }
  const powerOfTen = Math.floor(-log10MissProbability);
  return `کمتر از ۱ در ۱۰ به توان ${formatFaNumber(powerOfTen)} (ولی هنوز صفر نیست)`;
}
