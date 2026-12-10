/**
 * Probability Engine for Pattern Occurrence in Uniform Independent Decimal Digits
 *
 * Clearly separates three quantities:
 * 1. Single-position probability: 1 / 10^k
 * 2. Sequence occurrence probability P(pattern appears at least once in N digits)
 *    - Exact Markov KMP-automaton transition matrix probability (handles overlaps accurately)
 *    - Independent-window approximation: 1 - (1 - 1/10^k)^(N - k + 1)
 * 3. Observed simulation frequency from a deterministic seeded experiment
 */

import { createPrng } from './prng';
import { findAllMatchIndices } from './piSearch';

export interface ProbabilitySummary {
  pattern: string;
  patternLength: number;
  sequenceLength: number;
  possibleStartPositions: number;
  singlePositionProbability: number;
  /** Exact probability via KMP prefix automaton (accounts for self-overlapping patterns like '111' or '1212') */
  exactSequenceProbability: number;
  /** Independent-window approximation: 1 - (1 - 10^-k)^(N - k + 1) */
  approxSequenceProbability: number;
}

export interface SimulationSample {
  trialIndex: number;
  digits: string;
  found: boolean;
  matchIndices: number[];
}

export interface SimulationResult {
  seed: string;
  pattern: string;
  sequenceLength: number;
  numSimulations: number;
  successCount: number;
  observedFrequency: number;
  totalOccurrencesAcrossTrials: number;
  samples: SimulationSample[];
  probabilitySummary: ProbabilitySummary;
}

export interface LengthCurvePoint {
  sequenceLength: number;
  exactProbability: number;
  approxProbability: number;
  singlePositionProbability: number;
}

/**
 * Computes 1 / 10^k safely.
 */
export function singlePositionProbability(patternLength: number): number {
  if (patternLength <= 0) return 0;
  return 1 / Math.pow(10, patternLength);
}

/**
 * Numerically stable approximation: 1 - (1 - p)^M using exp(M * log1p(-p)).
 */
export function approximateOccurrenceProbability(
  patternLength: number,
  sequenceLength: number
): number {
  if (patternLength <= 0 || sequenceLength < patternLength) return 0;
  const positions = sequenceLength - patternLength + 1;
  const p = singlePositionProbability(patternLength);
  if (p >= 1) return 1;
  const probNone = Math.exp(positions * Math.log1p(-p));
  return Math.min(1, Math.max(0, 1 - probNone));
}

/**
 * Builds the (k+1) x (k+1) Markov transition matrix for finding `pattern`
 * in a stream of i.i.d. uniform decimal digits '0'..'9'.
 * State s in [0..k-1] means longest matched prefix of length s; state k is absorbing ("found").
 */
export function buildPatternAutomatonMatrix(pattern: string): number[][] {
  const k = pattern.length;
  const size = k + 1;
  const mat: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));

  // Precompute KMP prefix transition for each state and each digit '0'..'9'
  for (let state = 0; state < k; state++) {
    const matchedPrefix = pattern.slice(0, state);
    for (let d = 0; d <= 9; d++) {
      const candidate = matchedPrefix + String(d);
      let nextState = 0;
      const maxCheck = Math.min(k, candidate.length);
      for (let len = maxCheck; len >= 1; len--) {
        if (pattern.slice(0, len) === candidate.slice(candidate.length - len)) {
          nextState = len;
          break;
        }
      }
      mat[state][nextState] += 0.1;
    }
  }
  // Absorbing state k stays in k with probability 1
  mat[k][k] = 1;
  return mat;
}

function multiplyMatrices(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const out: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    const rowA = a[i];
    const rowOut = out[i];
    for (let m = 0; m < n; m++) {
      const aim = rowA[m];
      if (aim === 0) continue;
      const rowB = b[m];
      for (let j = 0; j < n; j++) {
        rowOut[j] += aim * rowB[j];
      }
    }
  }
  return out;
}

/**
 * Exact mathematical probability that `pattern` appears at least once
 * in `sequenceLength` independent uniformly random decimal digits.
 * Handles self-overlapping patterns (like "999" or "1212") cleanly.
 */
export function exactPatternProbability(
  pattern: string,
  sequenceLength: number
): number {
  const k = pattern.length;
  if (k === 0 || sequenceLength < k) return 0;
  if (!/^[0-9]+$/.test(pattern)) {
    throw new Error('Pattern must contain only ASCII digits 0-9');
  }
  if (k > 12) {
    // For very long patterns (k > 12), exact 13x13 matrix is fine, cap at 16; beyond that use approximation
    return approximateOccurrenceProbability(k, sequenceLength);
  }

  let base = buildPatternAutomatonMatrix(pattern);
  const size = k + 1;
  // Start vector e_0 = [1, 0, ..., 0]
  let vec = new Array(size).fill(0);
  vec[0] = 1;

  let exp = sequenceLength;
  while (exp > 0) {
    if ((exp & 1) === 1) {
      const nextVec = new Array(size).fill(0);
      for (let i = 0; i < size; i++) {
        if (vec[i] === 0) continue;
        for (let j = 0; j < size; j++) {
          nextVec[j] += vec[i] * base[i][j];
        }
      }
      vec = nextVec;
    }
    exp >>= 1;
    if (exp > 0) {
      base = multiplyMatrices(base, base);
    }
  }

  return Math.min(1, Math.max(0, vec[k]));
}

export function getProbabilitySummary(
  pattern: string,
  sequenceLength: number
): ProbabilitySummary {
  const k = pattern.length;
  const possibleStartPositions = Math.max(0, sequenceLength - k + 1);
  return {
    pattern,
    patternLength: k,
    sequenceLength,
    possibleStartPositions,
    singlePositionProbability: singlePositionProbability(k),
    exactSequenceProbability: exactPatternProbability(pattern, sequenceLength),
    approxSequenceProbability: approximateOccurrenceProbability(k, sequenceLength),
  };
}

/**
 * Runs deterministic seeded Monte Carlo simulations.
 * Generates `numSimulations` random digit strings of length `sequenceLength`
 * and checks whether `pattern` appears.
 */
export function runSeededSimulations(options: {
  seed: string;
  pattern: string;
  sequenceLength: number;
  numSimulations: number;
  runNumber?: number;
  streamName?: string;
  maxInspectableSamples?: number;
}): SimulationResult {
  const {
    seed,
    pattern,
    sequenceLength,
    numSimulations,
    runNumber = 1,
    streamName = 'probability-lab',
    maxInspectableSamples = 8,
  } = options;

  const safeSeqLen = Math.max(1, Math.min(20000, Math.floor(sequenceLength)));
  const safeSims = Math.max(1, Math.min(2000, Math.floor(numSimulations)));
  const safeRun = Math.max(1, Math.floor(runNumber));
  const rng = createPrng(
    seed,
    `${streamName}:p=${pattern}:n=${safeSeqLen}:m=${safeSims}:run=${safeRun}`
  );

  let successCount = 0;
  let totalOccurrencesAcrossTrials = 0;
  const samples: SimulationSample[] = [];

  for (let i = 0; i < safeSims; i++) {
    const digits = rng.nextDigits(safeSeqLen);
    const matchIndices = findAllMatchIndices(digits, pattern);
    const found = matchIndices.length > 0;
    if (found) {
      successCount += 1;
      totalOccurrencesAcrossTrials += matchIndices.length;
    }
    if (i < maxInspectableSamples) {
      samples.push({
        trialIndex: i + 1,
        digits,
        found,
        matchIndices,
      });
    }
  }

  return {
    seed: rng.seed,
    pattern,
    sequenceLength: safeSeqLen,
    numSimulations: safeSims,
    successCount,
    observedFrequency: successCount / safeSims,
    totalOccurrencesAcrossTrials,
    samples,
    probabilitySummary: getProbabilitySummary(pattern, safeSeqLen),
  };
}

/**
 * Generates curve points across sequence lengths for charting.
 */
export function buildLengthProbabilityCurve(
  pattern: string,
  lengths: readonly number[]
): LengthCurvePoint[] {
  return lengths.map((len) => ({
    sequenceLength: len,
    exactProbability: exactPatternProbability(pattern, len),
    approxProbability: approximateOccurrenceProbability(pattern.length, len),
    singlePositionProbability: singlePositionProbability(pattern.length),
  }));
}

/**
 * Generates a smooth logarithmically-spaced probability curve between minLen and maxLen,
 * always including any optional `extraLengths` (like the active slider length).
 */
export function buildSmoothLogProbabilityCurve(
  pattern: string,
  minLen = 10,
  maxLen = 10000,
  steps = 48,
  extraLengths: readonly number[] = []
): LengthCurvePoint[] {
  const logMin = Math.log10(Math.max(1, minLen));
  const logMax = Math.log10(Math.max(minLen, maxLen));
  const lengthSet = new Set<number>();

  for (let i = 0; i <= steps; i++) {
    const val = Math.round(Math.pow(10, logMin + (i / steps) * (logMax - logMin)));
    lengthSet.add(Math.max(minLen, Math.min(maxLen, val)));
  }
  for (const extra of extraLengths) {
    if (Number.isFinite(extra) && extra >= minLen && extra <= maxLen) {
      lengthSet.add(Math.round(extra));
    }
  }

  const sorted = Array.from(lengthSet).sort((a, b) => a - b);
  return buildLengthProbabilityCurve(pattern, sorted);
}
