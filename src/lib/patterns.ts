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

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const GREGORIAN_MONTHS = [
  'ژانویه',
  'فوریه',
  'مارس',
  'آوریل',
  'مه',
  'ژوئن',
  'ژوئیه',
  'اوت',
  'سپتامبر',
  'اکتبر',
  'نوامبر',
  'دسامبر',
] as const;

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
] as const;

function intDiv(a: number, b: number): number {
  return Math.trunc(a / b);
}

function intMod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const gy = jy + 621;
  let leapJ = -14;
  let jp: number = JALALI_BREAKS[0];
  let jump = 0;

  for (let i = 1; i < JALALI_BREAKS.length; i += 1) {
    const jm = JALALI_BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + intDiv(jump, 33) * 8 + intDiv(intMod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ = leapJ + intDiv(n, 33) * 8 + intDiv(intMod(n, 33) + 3, 4);
  if (intMod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = intDiv(gy, 4) - intDiv((intDiv(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + intDiv(jump + 4, 33) * 33;
  }
  let leap = intMod(intMod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    intDiv((gy + intDiv(gm - 8, 6) + 100100) * 1461, 4) +
    intDiv(153 * intMod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - intDiv(intDiv(gy + 100100 + intDiv(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { year: number; month: number; day: number } {
  let j = 4 * jdn + 139361631;
  j = j + intDiv(intDiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = intDiv(intMod(j, 1461), 4) * 5 + 308;
  const gd = intDiv(intMod(i, 153), 5) + 1;
  const gm = intMod(intDiv(i, 153), 12) + 1;
  const gy = intDiv(j, 1461) - 100100 + intDiv(8 - gm, 6);
  return { year: gy, month: gm, day: gd };
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function getJalaliMonthDays(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function getGregorianMonthDays(gy: number, gm: number): number {
  if (gm === 2) {
    const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][gm - 1] ?? 31;
}

/**
 * Exact Jalali to Gregorian conversion matching official Iranian calendar.
 */
export function jalaliToGregorian(
  jy: number,
  jm: number,
  jd: number
): { year: number; month: number; day: number } {
  const r = jalCal(jy);
  const jdn = g2d(r.gy, 3, r.march) + (jm - 1) * 31 - intDiv(jm, 7) * (jm - 7) + jd - 1;
  return d2g(jdn);
}

/**
 * Exact Gregorian to Jalali conversion matching official Iranian calendar.
 */
export function gregorianToJalali(
  gy: number,
  gm: number,
  gd: number
): { year: number; month: number; day: number } {
  const jdn = g2d(gy, gm, gd);
  const gYear = d2g(jdn).year;
  let jy = gYear - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gYear, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      return { year: jy, month: 1 + intDiv(k, 31), day: intMod(k, 31) + 1 };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { year: jy, month: 7 + intDiv(k, 30), day: intMod(k, 30) + 1 };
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
