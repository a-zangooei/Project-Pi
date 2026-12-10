/**
 * Local Pattern Generators & Multi-Pattern Multiple-Comparison Experiment
 */

import { createPrng } from './prng';
import { findAllMatchIndices, normalizeDigitInput } from './piSearch';

export interface DateFormats {
  ddmmyyyy: string;
  yyyymmdd: string;
  ddmmyy: string;
  yymmdd: string;
}

/**
 * Builds multiple numerical representations from a day, month, year tuple.
 * Processed strictly locally in memory.
 */
export function buildDatePatternFormats(
  day: number,
  month: number,
  year: number
): DateFormats {
  const dd = String(Math.max(1, Math.min(31, Math.floor(day)))).padStart(2, '0');
  const mm = String(Math.max(1, Math.min(12, Math.floor(month)))).padStart(2, '0');
  const yyyy = String(Math.max(1000, Math.min(9999, Math.floor(year)))).padStart(4, '0');
  const yy = yyyy.slice(-2);
  return {
    ddmmyyyy: `${dd}${mm}${yyyy}`,
    yyyymmdd: `${yyyy}${mm}${dd}`,
    ddmmyy: `${dd}${mm}${yy}`,
    yymmdd: `${yy}${mm}${dd}`,
  };
}

/**
 * Generates a deterministic example 6-digit number from the active seed.
 */
export function generateSeededSixDigitPattern(seed: string, stream = 'pattern-builder'): string {
  const rng = createPrng(seed, stream);
  return rng.nextDigits(6);
}

export interface MultiPatternHit {
  label: string;
  pattern: string;
  matchIndices: number[];
  count: number;
}

export interface MultiPatternTrialSummary {
  sequenceLength: number;
  sequence: string;
  hits: MultiPatternHit[];
  matchedPatternCount: number;
  anyPatternMatched: boolean;
  /** Single-pattern baseline (just the first pattern) across N simulations */
  singlePatternHitRate: number;
  /** Multiple-pattern rate (at least one of the selected patterns matched) across N simulations */
  anyPatternHitRate: number;
  simulationTrials: number;
}

export interface NamedPattern {
  id: string;
  label: string;
  pattern: string;
}

/**
 * Runs a deterministic seeded experiment comparing searching for 1 pattern
 * versus searching for multiple patterns simultaneously (multiple comparisons).
 */
export function runMultiPatternExperiment(options: {
  seed: string;
  patterns: readonly NamedPattern[];
  sequenceLength: number;
  simulationTrials?: number;
}): MultiPatternTrialSummary {
  const { seed, patterns, sequenceLength, simulationTrials = 100 } = options;
  const cleanPatterns = patterns
    .map((p) => ({ ...p, pattern: normalizeDigitInput(p.pattern) }))
    .filter((p) => /^[0-9]+$/.test(p.pattern));

  const safeSeqLen = Math.max(10, Math.min(10000, Math.floor(sequenceLength)));
  const safeTrials = Math.max(10, Math.min(500, Math.floor(simulationTrials)));

  const displayRng = createPrng(seed, `multi-pattern-display:n=${safeSeqLen}`);
  const sequence = displayRng.nextDigits(safeSeqLen);

  const hits: MultiPatternHit[] = cleanPatterns.map((p) => {
    const matchIndices = findAllMatchIndices(sequence, p.pattern);
    return {
      label: p.label,
      pattern: p.pattern,
      matchIndices,
      count: matchIndices.length,
    };
  });

  const matchedPatternCount = hits.filter((h) => h.count > 0).length;

  // Run Monte Carlo trials with deterministic stream to compare 1-pattern vs K-pattern hit rates
  const mcRng = createPrng(
    seed,
    `multi-pattern-mc:n=${safeSeqLen}:p=${cleanPatterns.map((p) => p.pattern).join(',')}`
  );
  let singleHits = 0;
  let anyHits = 0;
  const primary = cleanPatterns[0]?.pattern ?? '';

  for (let t = 0; t < safeTrials; t++) {
    const seq = mcRng.nextDigits(safeSeqLen);
    if (primary && seq.includes(primary)) {
      singleHits += 1;
    }
    if (cleanPatterns.some((p) => seq.includes(p.pattern))) {
      anyHits += 1;
    }
  }

  return {
    sequenceLength: safeSeqLen,
    sequence,
    hits,
    matchedPatternCount,
    anyPatternMatched: matchedPatternCount > 0,
    singlePatternHitRate: singleHits / safeTrials,
    anyPatternHitRate: anyHits / safeTrials,
    simulationTrials: safeTrials,
  };
}
