/**
 * Fair Coin Toss & Binary Streak Probability Engine
 *
 * Models independent fair coin flips ('H' = شیر / Heads, 'T' = خط / Tails)
 * using deterministic seeded PRNG streams and an exact (k+1)x(k+1) Markov chain
 * for consecutive head streaks of length k.
 */

import { createPrng } from './prng';
import { findAllMatchIndices } from './piSearch';

export interface CoinTossSummary {
  streakLength: number;
  tossCount: number;
  possibleWindows: number;
  /** Exact probability of k heads in k exact flips: (1/2)^k */
  exactWindowProbability: number;
  /** Exact Markov probability of at least one streak of k heads in n flips */
  exactSequenceProbability: number;
  /** Independent-window approximation: 1 - (1 - 2^-k)^(n - k + 1) */
  approxSequenceProbability: number;
}

export interface CoinTossSample {
  trialIndex: number;
  /** Sequence string of 'H' and 'T' */
  sequence: string;
  found: boolean;
  matchIndices: number[];
}

export interface CoinTossExperimentResult {
  seed: string;
  runNumber: number;
  tossCount: number;
  streakLength: number;
  numTrials: number;
  successCount: number;
  observedFrequency: number;
  primarySequence: string;
  primaryMatchIndices: number[];
  samples: CoinTossSample[];
  trialOutcomes?: boolean[];
  summary: CoinTossSummary;
}

export function singleCoinStreakProbability(streakLength: number): number {
  if (streakLength <= 0) return 0;
  return 1 / Math.pow(2, streakLength);
}

export function approxBinaryStreakProbability(
  streakLength: number,
  tossCount: number
): number {
  if (streakLength <= 0 || tossCount < streakLength) return 0;
  const windows = tossCount - streakLength + 1;
  const p = singleCoinStreakProbability(streakLength);
  if (p >= 1) return 1;
  const probNone = Math.exp(windows * Math.log1p(-p));
  return Math.min(1, Math.max(0, 1 - probNone));
}

function multiplySquareMatrices(a: number[][], b: number[][]): number[][] {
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
 * Exact Markov probability that at least `streakLength` consecutive heads ('H')
 * appear anywhere within `tossCount` fair independent coin tosses.
 */
export function exactBinaryStreakProbability(
  streakLength: number,
  tossCount: number
): number {
  const k = Math.floor(streakLength);
  const n = Math.floor(tossCount);
  if (k <= 0 || n < k) return 0;
  if (k > 20) {
    return approxBinaryStreakProbability(k, n);
  }

  const size = k + 1;
  let base: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));

  for (let state = 0; state < k; state++) {
    // Flip 'H' advances streak by 1; flip 'T' resets consecutive heads streak to 0
    base[state][state + 1] += 0.5;
    base[state][0] += 0.5;
  }
  base[k][k] = 1;

  let vec = new Array(size).fill(0);
  vec[0] = 1;

  let exp = n;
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
      base = multiplySquareMatrices(base, base);
    }
  }

  return Math.min(1, Math.max(0, vec[k]));
}

export function getCoinTossSummary(
  streakLength: number,
  tossCount: number
): CoinTossSummary {
  const k = Math.max(1, Math.floor(streakLength));
  const n = Math.max(1, Math.floor(tossCount));
  return {
    streakLength: k,
    tossCount: n,
    possibleWindows: Math.max(0, n - k + 1),
    exactWindowProbability: singleCoinStreakProbability(k),
    exactSequenceProbability: exactBinaryStreakProbability(k, n),
    approxSequenceProbability: approxBinaryStreakProbability(k, n),
  };
}

/**
 * Generates deterministic seeded coin toss trials and inspects streaks of 'H'.
 */
export function runCoinTossExperiment(options: {
  seed: string;
  streakLength: number;
  tossCount: number;
  numTrials?: number;
  runNumber?: number;
}): CoinTossExperimentResult {
  const {
    seed,
    streakLength,
    tossCount,
    numTrials = 50,
    runNumber = 1,
  } = options;

  const safeK = Math.max(1, Math.min(10, Math.floor(streakLength)));
  const safeN = Math.max(safeK, Math.min(1000, Math.floor(tossCount)));
  const safeTrials = Math.max(1, Math.min(500, Math.floor(numTrials)));
  const safeRun = Math.max(1, Math.floor(runNumber));

  const target = 'H'.repeat(safeK);
  const rng = createPrng(
    seed,
    `coin-toss-v1:k=${safeK}:n=${safeN}:m=${safeTrials}:run=${safeRun}`
  );

  let successCount = 0;
  const samples: CoinTossSample[] = [];
  const trialOutcomes: boolean[] = [];

  for (let i = 0; i < safeTrials; i++) {
    let seq = '';
    for (let t = 0; t < safeN; t++) {
      seq += rng.nextInt(2) === 0 ? 'H' : 'T';
    }
    const matchIndices = findAllMatchIndices(seq, target);
    const found = matchIndices.length > 0;
    trialOutcomes.push(found);
    if (found) successCount += 1;
    if (i < 6) {
      samples.push({
        trialIndex: i + 1,
        sequence: seq,
        found,
        matchIndices,
      });
    }
  }

  return {
    seed: rng.seed,
    runNumber: safeRun,
    tossCount: safeN,
    streakLength: safeK,
    numTrials: safeTrials,
    successCount,
    observedFrequency: successCount / safeTrials,
    primarySequence: samples[0]?.sequence ?? '',
    primaryMatchIndices: samples[0]?.matchIndices ?? [],
    samples,
    trialOutcomes,
    summary: getCoinTossSummary(safeK, safeN),
  };
}

export interface IndependentTrialsCurvePoint {
  trials: number;
  probability: number;
}

/**
 * Generates smooth curve for P(at least once in n independent trials) = 1 - (1 - p)^n.
 */
export function buildIndependentTrialsCurve(
  singleTrialProbability: number,
  maxTrials: number,
  steps = 40
): IndependentTrialsCurvePoint[] {
  const p = Math.max(0, Math.min(1, singleTrialProbability));
  const safeMax = Math.max(1, Math.floor(maxTrials));
  const points: IndependentTrialsCurvePoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const n = i === 0 ? 1 : Math.max(1, Math.round((i / steps) * safeMax));
    const prob = p >= 1 ? 1 : 1 - Math.exp(n * Math.log1p(-p));
    if (points.length === 0 || points[points.length - 1].trials !== n) {
      points.push({
        trials: n,
        probability: Math.min(1, Math.max(0, prob)),
      });
    }
  }
  return points;
}
