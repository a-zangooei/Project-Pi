/**
 * Pure Domain Engine for Chapter 3 (What Infinity Changes) &
 * Chapter 4 (Infinite Random Digits).
 *
 * Design guarantees:
 * - Strictly deterministic using cyrb128 + Mulberry32 PRNG (never Math.random()).
 * - Prefix-stable block generation: extending attempt counts or digit streams
 *   always preserves every earlier element regardless of batch increment size.
 * - Log-space probability math via Math.log1p(-p) so extremely large finite
 *   attempt counts (e.g. 10^9) never falsely collapse to "0% miss" or "100% hit".
 */

import { createIsolatedStreamRng, createPrng, normalizeSeed, PRNG_STREAMS } from './prng';
import { findAllMatchIndices } from './piSearch';
import { formatFaNumber } from './persianFormat';

export type InfinityEventId = 'one-in-10' | 'one-in-32' | 'one-in-100';

export interface InfinityEventPreset {
  readonly id: InfinityEventId;
  readonly denominator: number;
  readonly probability: number;
  readonly ratioLabelFa: string;
  readonly ratioLabelLtr: string;
  readonly shortLabel: string;
  readonly promptDescription: string;
  readonly tileTargetLabel: string;
  readonly comparisonCounts: readonly number[];
  readonly boundaryCounts: readonly number[];
}

export const DEFAULT_INFINITY_EVENT_ID: InfinityEventId = 'one-in-32';
export const DEFAULT_STREAM_TARGET_PATTERN = '777';
export const DEFAULT_RARE_STREAM_PATTERN = '2026';

export const INFINITY_EVENTS: readonly InfinityEventPreset[] = [
  {
    id: 'one-in-10',
    denominator: 10,
    probability: 0.1,
    ratioLabelFa: '۱ در ۱۰',
    ratioLabelLtr: '1 / 10',
    shortLabel: 'حدس یک رقم',
    promptDescription: 'انتخاب شدنِ عدد ۷ از میان رقم‌های ۰ تا ۹ در یک قرعه‌کشیِ منصفانه',
    tileTargetLabel: '۷',
    comparisonCounts: [1, 5, 10, 22, 45],
    boundaryCounts: [1, 10, 50, 100, 1_000, 10_000, 1_000_000, 1_000_000_000],
  },
  {
    id: 'one-in-32',
    denominator: 32,
    probability: 1 / 32,
    ratioLabelFa: '۱ در ۳۲',
    ratioLabelLtr: '1 / 32',
    shortLabel: '۵ شیرِ پیاپی',
    promptDescription: 'آمدنِ ۵ شیر پشت‌سرهم در یک دستِ مستقلِ پنج‌پرتابی با سکه منصفانه',
    tileTargetLabel: '۵ش',
    comparisonCounts: [1, 10, 32, 73, 145],
    boundaryCounts: [1, 32, 100, 500, 1_000, 10_000, 1_000_000, 1_000_000_000],
  },
  {
    id: 'one-in-100',
    denominator: 100,
    probability: 0.01,
    ratioLabelFa: '۱ در ۱۰۰',
    ratioLabelLtr: '1 / 100',
    shortLabel: 'مهره طلایی',
    promptDescription: 'درآوردنِ تنها مهره طلایی از کیسه ۱۰۰ مهره‌ای (با برگرداندنِ مهره بعد از هر بار)',
    tileTargetLabel: '★',
    comparisonCounts: [1, 25, 100, 230, 460],
    boundaryCounts: [1, 100, 500, 1_000, 10_000, 100_000, 1_000_000, 1_000_000_000],
  },
];

export function getInfinityEventPreset(id: string | undefined): InfinityEventPreset {
  return INFINITY_EVENTS.find((ev) => ev.id === id) ?? INFINITY_EVENTS[1];
}

export interface IndependentTrialMetrics {
  readonly probability: number;
  readonly trials: number;
  readonly expectedOccurrences: number;
  readonly probFailAll: number;
  readonly probAtLeastOnce: number;
  /** Exact log10 of (1 - p)^n when 0 < p < 1; -Infinity if p >= 1; 0 if n = 0 or p = 0 */
  readonly log10FailAll: number;
  /** True when floating-point exp underflows to 0 even though mathematically (1 - p)^n > 0 */
  readonly underflowedToZero: boolean;
  /** Approximate number of consecutive 9s in 1 - (1 - p)^n (e.g. 0.999 -> 3) */
  readonly leadingNinesCount: number;
  readonly trialsFor50Percent: number;
  readonly trialsFor90Percent: number;
  readonly trialsFor99Percent: number;
}

/**
 * Computes exact metrics for `trials` independent Bernoulli attempts with
 * single-attempt success probability `probability`.
 */
export function computeIndependentTrialMetrics(
  probability: number,
  trials: number
): IndependentTrialMetrics {
  const p = Number.isFinite(probability) ? Math.min(1, Math.max(0, probability)) : 0;
  const n = Number.isFinite(trials) ? Math.max(0, Math.floor(trials)) : 0;

  if (n === 0 || p === 0) {
    return {
      probability: p,
      trials: n,
      expectedOccurrences: 0,
      probFailAll: 1,
      probAtLeastOnce: 0,
      log10FailAll: 0,
      underflowedToZero: false,
      leadingNinesCount: 0,
      trialsFor50Percent: p === 0 ? Infinity : 1,
      trialsFor90Percent: p === 0 ? Infinity : 1,
      trialsFor99Percent: p === 0 ? Infinity : 1,
    };
  }

  if (p >= 1) {
    return {
      probability: 1,
      trials: n,
      expectedOccurrences: n,
      probFailAll: 0,
      probAtLeastOnce: 1,
      log10FailAll: -Infinity,
      underflowedToZero: false,
      leadingNinesCount: Infinity,
      trialsFor50Percent: 1,
      trialsFor90Percent: 1,
      trialsFor99Percent: 1,
    };
  }

  const lnFailOne = Math.log1p(-p);
  const lnFailAll = n * lnFailOne;
  const log10FailAll = lnFailAll / Math.LN10;
  const probFailAll = lnFailAll < -745 ? 0 : Math.exp(lnFailAll);
  const underflowedToZero = probFailAll === 0;
  const probAtLeastOnce = underflowedToZero
    ? 1
    : lnFailAll > -1e-6
    ? Math.min(1, Math.max(0, -Math.expm1(lnFailAll)))
    : Math.min(1, Math.max(0, 1 - probFailAll));

  const leadingNinesCount =
    log10FailAll < 0 ? Math.max(0, Math.floor(-log10FailAll)) : 0;

  return {
    probability: p,
    trials: n,
    expectedOccurrences: n * p,
    probFailAll,
    probAtLeastOnce,
    log10FailAll,
    underflowedToZero,
    leadingNinesCount,
    trialsFor50Percent: Math.max(1, Math.ceil(Math.log(0.5) / lnFailOne)),
    trialsFor90Percent: Math.max(1, Math.ceil(Math.log(0.1) / lnFailOne)),
    trialsFor99Percent: Math.max(1, Math.ceil(Math.log(0.01) / lnFailOne)),
  };
}

export interface FormattedStrictMiss {
  /** Human-readable Persian label guaranteed nonzero for finite n with 0 < p < 1 */
  readonly faLabel: string;
  /** Compact scientific LTR notation for tiny values (null for ordinary percentages) */
  readonly scientificLtr: string | null;
  readonly exponent: number | null;
  readonly isTiny: boolean;
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
  ',': '٬',
};

function toSuperscript(raw: string): string {
  return raw
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('');
}

function formatTruncatedPercentFa(probability: number, decimals: number): string {
  const factor = Math.pow(10, decimals);
  const truncatedPct = Math.floor(probability * 100 * factor) / factor;
  const maxAllowed = (100 * factor - 1) / factor;
  const safePct = Math.min(maxAllowed, Math.max(0, truncatedPct));
  return `${new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safePct)}٪`;
}

/**
 * Formats P(at least once) for finite n and 0 < p < 1 without ever rounding up
 * to "100%" — avoiding the misconception that finite repetition gives certainty.
 */
export function formatStrictSubCertainHitFa(
  metrics: IndependentTrialMetrics,
  decimals = 1
): string {
  if (metrics.trials === 0 || metrics.probability <= 0) {
    return `${formatFaNumber(0)}٪`;
  }
  if (metrics.probability >= 1) {
    return `${formatFaNumber(100)}٪`;
  }
  const pct = metrics.probAtLeastOnce * 100;
  if (!metrics.underflowedToZero && pct < 99.9) {
    if (pct > 0 && pct < 0.1) {
      return `${new Intl.NumberFormat('fa-IR', {
        maximumSignificantDigits: 2,
      }).format(pct)}٪`;
    }
    const factor = Math.pow(10, decimals);
    if (Math.round(pct * factor) < 100 * factor) {
      return `${new Intl.NumberFormat('fa-IR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(pct)}٪`;
    }
  }
  if (!metrics.underflowedToZero && metrics.log10FailAll > -4) {
    return formatTruncatedPercentFa(metrics.probAtLeastOnce, 2);
  }
  if (!metrics.underflowedToZero && metrics.log10FailAll > -6) {
    return formatTruncatedPercentFa(metrics.probAtLeastOnce, 4);
  }
  return 'بیش از ۹۹٫۹۹۹۹٪ (هنوز کمتر از ۱۰۰٪)';
}

/**
 * Formats P(never happens) for finite n and 0 < p < 1 so it is strictly shown
 * as positive (> 0), seamlessly switching into log10 scientific exponent form
 * long before floating-point underflow hits.
 */
export function formatStrictNonZeroMissFa(
  metrics: IndependentTrialMetrics
): FormattedStrictMiss {
  if (metrics.trials === 0 || metrics.probability <= 0) {
    return {
      faLabel: `${formatFaNumber(100)}٪`,
      scientificLtr: null,
      exponent: null,
      isTiny: false,
    };
  }
  if (metrics.probability >= 1) {
    return {
      faLabel: `${formatFaNumber(0)}٪`,
      scientificLtr: null,
      exponent: null,
      isTiny: false,
    };
  }

  if (!metrics.underflowedToZero && metrics.probFailAll >= 0.001) {
    return {
      faLabel: `${new Intl.NumberFormat('fa-IR', {
        minimumFractionDigits: metrics.probFailAll >= 0.1 ? 1 : 2,
        maximumFractionDigits: metrics.probFailAll >= 0.1 ? 1 : 2,
      }).format(metrics.probFailAll * 100)}٪`,
      scientificLtr: null,
      exponent: null,
      isTiny: false,
    };
  }

  if (!metrics.underflowedToZero && metrics.probFailAll >= 0.00001) {
    return {
      faLabel: `${new Intl.NumberFormat('fa-IR', {
        minimumFractionDigits: 4,
        maximumFractionDigits: 4,
      }).format(metrics.probFailAll * 100)}٪`,
      scientificLtr: null,
      exponent: null,
      isTiny: true,
    };
  }

  const exponent = Math.floor(metrics.log10FailAll);
  const absExp = Math.abs(exponent);
  const mantissa = Math.pow(10, metrics.log10FailAll - exponent);
  const roundedMantissa = mantissa >= 9.95 ? '1.0' : mantissa.toFixed(1);
  const displayAbsExp = mantissa >= 9.95 ? Math.max(1, absExp - 1) : absExp;

  if (displayAbsExp >= 1000) {
    const isolatedExp = `\u2066−${formatFaNumber(displayAbsExp)}\u2069`;
    return {
      faLabel: `حدود ۱۰ به توان ${isolatedExp} (هنوز بزرگ‌تر از صفر)`,
      scientificLtr: `≈ 10${toSuperscript(`-${displayAbsExp.toLocaleString('en-US').replace(/,/g, '\u2009')}`)}`,
      exponent: -displayAbsExp,
      isTiny: true,
    };
  }

  const isolatedSmallExp = `\u2066−${formatFaNumber(displayAbsExp)}\u2069`;
  return {
    faLabel: `حدود ${formatFaNumber(Number(roundedMantissa), 1)} × ۱۰ به توان ${isolatedSmallExp}`,
    scientificLtr: `≈ ${roundedMantissa} × 10${toSuperscript(`-${displayAbsExp}`)}`,
    exponent: -displayAbsExp,
    isTiny: true,
  };
}

export interface AttemptOutcome {
  readonly index1Based: number;
  readonly rolledValue: number;
  readonly isHit: boolean;
}

const ATTEMPT_BLOCK_SIZE = 100;

/**
 * Generates prefix-stable deterministic independent attempt outcomes.
 * Increasing `count` preserves all earlier tiles verbatim for the same seed/run.
 */
export function generateIndependentAttemptOutcomes(options: {
  seed: string;
  eventId: string;
  denominator: number;
  count: number;
  runNumber?: number;
}): AttemptOutcome[] {
  const { seed, eventId, denominator, count, runNumber = 1 } = options;
  const safeDenom = Math.max(2, Math.floor(denominator));
  const safeCount = Math.max(0, Math.min(500, Math.floor(count)));
  const safeRun = Math.max(1, Math.floor(runNumber));

  const results: AttemptOutcome[] = new Array(safeCount);
  const numBlocks = Math.ceil(safeCount / ATTEMPT_BLOCK_SIZE);

  for (let b = 0; b < numBlocks; b++) {
    const rng = createPrng(
      seed,
      `ch3-attempts-v1:${eventId}:d=${safeDenom}:run=${safeRun}:block=${b}`
    );
    const start = b * ATTEMPT_BLOCK_SIZE;
    const end = Math.min(safeCount, start + ATTEMPT_BLOCK_SIZE);
    for (let i = start; i < end; i++) {
      const rolledValue = rng.nextInt(safeDenom) + 1;
      results[i] = {
        index1Based: i + 1,
        rolledValue,
        isHit: rolledValue === safeDenom,
      };
    }
  }

  return results;
}

const DIGIT_STREAM_BLOCK_SIZE = 1000;

/**
 * Generates (or incrementally extends) a deterministic stream of uniform decimal
 * digits '0'..'9'. Using fixed-size keyed blocks guarantees:
 * 1. Extending `existingPrefix` runs in O(delta).
 * 2. Every index i yields the exact same digit regardless of increment schedule.
 */
export function generateDeterministicDigitStreamPrefix(options: {
  seed: string;
  streamName: string;
  length: number;
  existingPrefix?: string;
}): string {
  const { seed, streamName, length, existingPrefix = '' } = options;
  const targetLength = Math.max(0, Math.floor(length));

  if (existingPrefix.length >= targetLength) {
    return existingPrefix.slice(0, targetLength);
  }

  const chunks: string[] = [];
  if (existingPrefix.length > 0) {
    chunks.push(existingPrefix);
  }

  let cursor = existingPrefix.length;
  while (cursor < targetLength) {
    const blockIndex = Math.floor(cursor / DIGIT_STREAM_BLOCK_SIZE);
    const offsetInBlock = cursor % DIGIT_STREAM_BLOCK_SIZE;
    const blockRng = createPrng(seed, `${streamName}:block=${blockIndex}`);
    const blockDigits = blockRng.nextDigits(DIGIT_STREAM_BLOCK_SIZE);
    const needed = Math.min(DIGIT_STREAM_BLOCK_SIZE - offsetInBlock, targetLength - cursor);
    chunks.push(blockDigits.slice(offsetInBlock, offsetInBlock + needed));
    cursor += needed;
  }

  return chunks.join('');
}

export interface StreamPatternInspection {
  readonly pattern: string;
  readonly examinedDigits: number;
  readonly candidatePositions: number;
  readonly totalMatches: number;
  readonly firstMatchIndex: number;
  readonly firstPosition1Based: number | null;
  readonly matchIndices: readonly number[];
}

export function inspectStreamForPattern(
  digits: string,
  pattern: string
): StreamPatternInspection {
  const examinedDigits = digits.length;
  if (!pattern || examinedDigits < pattern.length) {
    return {
      pattern,
      examinedDigits,
      candidatePositions: 0,
      totalMatches: 0,
      firstMatchIndex: -1,
      firstPosition1Based: null,
      matchIndices: [],
    };
  }

  const matchIndices = findAllMatchIndices(digits, pattern);
  const firstMatchIndex = matchIndices.length > 0 ? matchIndices[0] : -1;

  return {
    pattern,
    examinedDigits,
    candidatePositions: examinedDigits - pattern.length + 1,
    totalMatches: matchIndices.length,
    firstMatchIndex,
    firstPosition1Based: firstMatchIndex >= 0 ? firstMatchIndex + 1 : null,
    matchIndices,
  };
}

export interface StreamWindowSlice {
  readonly startIndex0Based: number;
  readonly endIndexExclusive: number;
  readonly slice: string;
  readonly hasBefore: boolean;
  readonly hasAfter: boolean;
}

/**
 * Extracts a bounded visible digit window from a potentially long stream.
 * Pass `anchorMatchIndex` to keep a match comfortably framed; pass `null` to
 * follow the newest tail of the stream.
 */
export function getStreamWindowSlice(
  digits: string,
  windowSize: number,
  anchorMatchIndex: number | null = null,
  patternLength = 1
): StreamWindowSlice {
  const total = digits.length;
  const safeSize = Math.max(1, Math.floor(windowSize));

  if (total <= safeSize) {
    return {
      startIndex0Based: 0,
      endIndexExclusive: total,
      slice: digits,
      hasBefore: false,
      hasAfter: false,
    };
  }

  let start = total - safeSize;
  if (anchorMatchIndex !== null && anchorMatchIndex >= 0) {
    const matchCenter = anchorMatchIndex + Math.floor(patternLength / 2);
    start = Math.max(0, Math.min(total - safeSize, matchCenter - Math.floor(safeSize / 2)));
  }

  const end = Math.min(total, start + safeSize);
  return {
    startIndex0Based: start,
    endIndexExclusive: end,
    slice: digits.slice(start, end),
    hasBefore: start > 0,
    hasAfter: end < total,
  };
}

/**
 * Normalizes Persian/Arabic-Indic numerals to ASCII digits and caps length.
 */
export function sanitizeStreamPattern(raw: string, maxLength = 6): string {
  const normalized = raw
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, '');
  return normalized.slice(0, maxLength);
}

export const MAX_DECIMAL_WAIT_SCAN_LENGTH = 250_000;

/**
 * Formats a deterministic stream identifier scoped by runNumber so users can
 * repeat finite trials cleanly from a fresh stream while preserving seed determinism.
 */
export function formatStreamNameWithRun(baseStreamName: string, runNumber = 1): string {
  const safeRun = Number.isFinite(runNumber) ? Math.max(1, Math.floor(runNumber)) : 1;
  return safeRun === 1 ? baseStreamName : `${baseStreamName}:run=${safeRun}`;
}

export interface PatternWaitComparisonRow {
  readonly pattern: string;
  readonly patternLength: number;
  readonly examinedDigits: number;
  readonly candidatePositions: number;
  readonly found: boolean;
  readonly firstMatchIndex: number;
  readonly firstPosition1Based: number | null;
  readonly totalMatches: number;
  readonly perPositionChanceDenom: number;
}

/**
 * Scans a single deterministic digit stream against a list of target patterns.
 * Preserves strict separation between examinedDigits (n) and candidatePositions (n - k + 1).
 */
export function comparePatternsOnStream(
  digits: string,
  patterns: readonly string[]
): PatternWaitComparisonRow[] {
  const seen = new Set<string>();
  const rows: PatternWaitComparisonRow[] = [];

  for (const raw of patterns) {
    const clean = sanitizeStreamPattern(raw, 6);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);

    const inspection = inspectStreamForPattern(digits, clean);
    rows.push({
      pattern: clean,
      patternLength: clean.length,
      examinedDigits: inspection.examinedDigits,
      candidatePositions: inspection.candidatePositions,
      found: inspection.totalMatches > 0,
      firstMatchIndex: inspection.firstMatchIndex,
      firstPosition1Based: inspection.firstPosition1Based,
      totalMatches: inspection.totalMatches,
      perPositionChanceDenom: Math.pow(10, clean.length),
    });
  }

  return rows;
}

export interface DisjointDecimalMissSummary {
  readonly patternLength: number;
  readonly examinedDigits: number;
  readonly independentBlocks: number;
  readonly perPositionDenom: number;
  readonly metrics: IndependentTrialMetrics;
}

/**
 * Computes exact miss bounds over non-overlapping independent k-digit blocks
 * in a finite uniform decimal (0-9) sequence. Never treats overlapping sliding
 * windows as independent.
 */
export function computeDisjointDecimalMissMetrics(
  patternLength: number,
  examinedDigits: number
): DisjointDecimalMissSummary {
  const safeK = Math.max(1, Math.min(8, Math.floor(patternLength)));
  const safeN = Math.max(0, Math.floor(examinedDigits));
  const independentBlocks = Math.floor(safeN / safeK);
  const perPositionDenom = Math.pow(10, safeK);
  const metrics = computeIndependentTrialMetrics(1 / perPositionDenom, independentBlocks);

  return {
    patternLength: safeK,
    examinedDigits: safeN,
    independentBlocks,
    perPositionDenom,
    metrics,
  };
}

export interface OpeningStreamExperiment {
  readonly seed: string;
  readonly runNumber: number;
  readonly plantedMode: boolean;
  readonly wasPlanted: boolean;
  readonly sampleLength: number;
  readonly targetPattern: string;
  readonly streamDigits: string;
  readonly naturalDigits: string;
  readonly naturalFound: boolean;
  readonly found: boolean;
  readonly firstIndex0Based: number | null;
  readonly firstPosition1Based: number | null;
  readonly totalMatches: number;
  readonly candidatePositions: number;
}

/**
 * Generates an honest, deterministic opening experiment from isolated PRNG streams:
 * - sample length from OPENING_SAMPLE_LENGTH
 * - target pattern from OPENING_TARGET_PATTERN
 * - pseudorandom digit stream from OPENING_DIGIT_STREAM
 *
 * When `plantedMode` is false (default), searches `naturalDigits` honestly with zero injection.
 * When `plantedMode` is true and the pattern was not naturally present, deterministically
 * inserts `targetPattern` at an isolated seeded offset so learners can compare pure vs planted mode.
 */
export function generateOpeningExperiment(options: {
  seed: string;
  runNumber?: number;
  patternLength?: 3 | 4 | 5;
  plantedMode?: boolean;
}): OpeningStreamExperiment {
  const cleanSeed = normalizeSeed(options.seed);
  const safeRun =
    options.runNumber !== undefined && Number.isFinite(options.runNumber)
      ? Math.max(1, Math.floor(options.runNumber))
      : 1;
  const safePatternLen: 3 | 4 | 5 =
    options.patternLength === 3 || options.patternLength === 5 ? options.patternLength : 4;
  const plantedMode = Boolean(options.plantedMode);

  const lengthRng = createIsolatedStreamRng(
    cleanSeed,
    PRNG_STREAMS.OPENING_SAMPLE_LENGTH,
    `run=${safeRun}`
  );
  const sampleLength = 96 + lengthRng.nextInt(49); // 96..144 deterministic digits

  const targetRng = createIsolatedStreamRng(
    cleanSeed,
    PRNG_STREAMS.OPENING_TARGET_PATTERN,
    `run=${safeRun}:k=${safePatternLen}`
  );
  const targetPattern = targetRng.nextDigits(safePatternLen);

  const naturalDigits = generateDeterministicDigitStreamPrefix({
    seed: cleanSeed,
    streamName: formatStreamNameWithRun(PRNG_STREAMS.OPENING_DIGIT_STREAM, safeRun),
    length: sampleLength,
  });

  const naturalInspection = inspectStreamForPattern(naturalDigits, targetPattern);
  let streamDigits = naturalDigits;
  let wasPlanted = false;

  if (plantedMode && naturalInspection.totalMatches === 0) {
    const minMargin = 10;
    const maxStart = Math.max(minMargin, sampleLength - safePatternLen - minMargin);
    const span = Math.max(1, maxStart - minMargin + 1);
    const plantRng = createIsolatedStreamRng(
      cleanSeed,
      PRNG_STREAMS.OPENING_PLANT_POSITION,
      `run=${safeRun}:k=${safePatternLen}`
    );
    const plantIndex = minMargin + plantRng.nextInt(span);
    streamDigits =
      naturalDigits.slice(0, plantIndex) +
      targetPattern +
      naturalDigits.slice(plantIndex + safePatternLen);
    wasPlanted = true;
  }

  const finalInspection = wasPlanted
    ? inspectStreamForPattern(streamDigits, targetPattern)
    : naturalInspection;

  return {
    seed: cleanSeed,
    runNumber: safeRun,
    plantedMode,
    wasPlanted,
    sampleLength,
    targetPattern,
    streamDigits,
    naturalDigits,
    naturalFound: naturalInspection.totalMatches > 0,
    found: finalInspection.totalMatches > 0,
    firstIndex0Based:
      finalInspection.firstMatchIndex >= 0 ? finalInspection.firstMatchIndex : null,
    firstPosition1Based: finalInspection.firstPosition1Based,
    totalMatches: finalInspection.totalMatches,
    candidatePositions: finalInspection.candidatePositions,
  };
}


