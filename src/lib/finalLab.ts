/**
 * Pure Composition Engine & Curated Content for Phase 6 — Final Lab
 *
 * Strictly composes the repository's existing scientific, random-stream,
 * periodic-sequence, local Pi search, and Chapter 6 Latin encoding modules.
 *
 * Guarantees:
 * - Zero Math.random(); all random experiments derive from seeded streams.
 * - Does NOT import PI_DECIMAL_DIGITS directly so the 100 kB file stays lazy-chunked.
 * - Keeps exact mathematical boundaries: probability 1 !== logical certainty,
 *   finite misses !== global absence, and base-10 normality of Pi is unproven.
 */

import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  inspectStreamForPattern,
} from './infinityLab';
import {
  buildRepeatingDigitSequence,
  comparePatternInRandomAndPi,
  encodeLatinTextToDigits,
  searchPiWithinScope,
  type PiScopedSearchResult,
  type TextEncodingResult,
} from './investigationLab';
import { formatFaNumber } from './persianFormat';
import { normalizeDigitInput, validateDigitQuery } from './piSearch';

export type LabExperimentId =
  | 'sequence-builder'
  | 'rare-pattern'
  | 'pi-search'
  | 'text-to-pi';

export interface LabExperimentDescriptor {
  readonly id: LabExperimentId;
  readonly orderFa: string;
  readonly title: string;
  readonly summary: string;
  readonly scopeLabel: string;
  readonly ctaLabel: string;
}

export const FINAL_LAB_EXPERIMENTS: readonly LabExperimentDescriptor[] = [
  {
    id: 'sequence-builder',
    orderFa: '۱',
    title: 'دنبالهٔ خودت را بساز',
    summary: 'بین دنبالهٔ ثابت، تکراری یا تصادفی انتخاب کن، طولش را عوض کن و دنبال یک الگو بگرد.',
    scopeLabel: 'رقم‌های ۰ تا ۹ · تا ۲۰٬۰۰۰ رقم',
    ctaLabel: 'ورود به آزمایش ۱',
  },
  {
    id: 'rare-pattern',
    orderFa: '۲',
    title: 'دنبال یک الگوی کمیاب بگرد',
    summary: 'چند اجرای مستقل از دنبالهٔ تصادفی را کنار هم بگذار و ببین هر بار نتیجه چطور فرق می‌کند.',
    scopeLabel: 'مقایسه تا ۸ اجرا · تا ۵۰٬۰۰۰ رقم',
    ctaLabel: 'ورود به آزمایش ۲',
  },
  {
    id: 'pi-search',
    orderFa: '۳',
    title: 'جست‌وجو در π',
    summary: 'هر الگوی عددی را در ۱۰۰٬۰۰۰ رقم واقعیِ بعد از ممیز عدد π به‌صورت محلی جست‌وجو کن.',
    scopeLabel: 'مجموعه محلی ۱۰۰٬۰۰۰ رقمی π',
    ctaLabel: 'ورود به آزمایش ۳',
  },
  {
    id: 'text-to-pi',
    orderFa: '۴',
    title: 'متن را به عدد تبدیل کن',
    summary: 'یک عبارت کوتاه را با همان جدول ثابت فصل ششم کدگذاری کن و در صورت امکان در π بگرد.',
    scopeLabel: 'کد دورقمی ۰۰ تا ۳۹ · جست‌وجو تا ۱۲ نویسه',
    ctaLabel: 'ورود به آزمایش ۴',
  },
];

/**
 * Lightweight, session-only summaries passed from the Final Lab hub scene state
 * into the Comparison scene. Never written to browser URLs or localStorage.
 */
export interface FinalLabSessionSnapshots {
  readonly sequenceBuilder?: {
    readonly sequenceType: BuilderSequenceType;
    readonly sequenceLabelFa: string;
    readonly pattern: string;
    readonly found: boolean;
    readonly firstPosition1Based: number | null;
    readonly totalMatches: number;
    readonly examinedLength: number;
  };
  readonly rarePattern?: {
    readonly pattern: string;
    readonly sequenceLength: number;
    readonly hitRunCount: number;
    readonly totalRuns: number;
    readonly earliestPosition1Based: number | null;
  };
  readonly piSearch?: {
    readonly query: string;
    readonly found: boolean;
    readonly firstPosition1Based: number | null;
    readonly totalOccurrences: number;
    readonly scope: number;
  };
  readonly textToPi?: {
    readonly normalizedText: string;
    readonly digitLength: number;
    readonly searched: boolean;
    readonly found: boolean;
    readonly firstPosition1Based: number | null;
    readonly scope: number;
  };
}

export const FINAL_LAB_HUB_SCENE_ID = 'lab-hub';

/**
 * Final Lab hub counts as completed only once the learner explores all 4 lab
 * experiments or explicitly clicks the completion action.
 */
export function canMarkLabHubCompleted(
  visitedExperiments: readonly LabExperimentId[],
  explicitComplete = false
): boolean {
  if (explicitComplete) return true;
  const uniqueCount = new Set(visitedExperiments).size;
  return uniqueCount >= FINAL_LAB_EXPERIMENTS.length;
}

/* -------------------------------------------------------------------------- */
/* Experiment 1 — Build Your Own Sequence (Constant / Repeating / Random)     */
/* -------------------------------------------------------------------------- */

export type BuilderSequenceType = 'constant' | 'repeating' | 'random';

export const MIN_BUILDER_LENGTH = 10;
export const MAX_BUILDER_LENGTH = 20_000;
export const DEFAULT_BUILDER_LENGTH = 500;
export const BUILDER_LENGTH_PRESETS = [40, 120, 500, 2_000, 10_000] as const;
export const BUILDER_PATTERN_PRESETS = ['111', '1010', '123', '77', '42', '000'] as const;
export const BUILDER_UNIT_PRESETS = ['10', '123', '142857', '2026'] as const;

export const BUILDER_TYPE_LABELS: Readonly<Record<BuilderSequenceType, string>> = {
  constant: 'ثابت',
  repeating: 'تکراری',
  random: 'تصادفی',
};

export function clampBuilderLength(raw: number): number {
  if (!Number.isFinite(raw)) return DEFAULT_BUILDER_LENGTH;
  return Math.max(MIN_BUILDER_LENGTH, Math.min(MAX_BUILDER_LENGTH, Math.floor(raw)));
}

export function sanitizeBuilderUnit(
  sequenceType: BuilderSequenceType,
  rawUnit: string
): { unit: string; isValid: boolean; error?: string } {
  if (sequenceType === 'random') {
    return { unit: '', isValid: true };
  }
  const normalized = normalizeDigitInput(rawUnit);
  if (!normalized) {
    return {
      unit: '',
      isValid: false,
      error:
        sequenceType === 'constant'
          ? 'یک رقم بین ۰ تا ۹ برای دنبالهٔ ثابت انتخاب کن.'
          : 'الگوی تکراری باید دست‌کم یک رقم بین ۰ تا ۹ داشته باشد.',
    };
  }
  if (!/^[0-9]+$/.test(normalized)) {
    return {
      unit: normalized,
      isValid: false,
      error: 'برای ساخت دنباله فقط از رقم‌های ۰ تا ۹ استفاده کن.',
    };
  }
  if (sequenceType === 'constant' && normalized.length > 1) {
    return {
      unit: normalized[0],
      isValid: true,
    };
  }
  if (normalized.length > 12) {
    return {
      unit: normalized,
      isValid: false,
      error: 'طول بخش تکراری نباید بیشتر از ۱۲ رقم باشد.',
    };
  }
  return { unit: normalized, isValid: true };
}

/**
 * Exact decision procedure for whether a non-empty string `pattern` occurs anywhere
 * in the infinite periodic repetition `unit + unit + unit + ...`.
 *
 * Any occurrence starts at some offset r in [0, |unit| - 1] and occupies [r, r + |pattern|),
 * which lies entirely inside `unit.repeat(Math.ceil(|pattern| / |unit|) + 1)`.
 */
export function patternExistsInGeneralPeriodicInfinite(
  unit: string,
  pattern: string
): boolean {
  if (!unit || !pattern) return false;
  if (!/^[0-9]+$/.test(unit) || !/^[0-9]+$/.test(pattern)) return false;
  const repeatsNeeded = Math.ceil(pattern.length / unit.length) + 1;
  return unit.repeat(repeatsNeeded).includes(pattern);
}

export interface CustomSequenceInspection {
  readonly isValid: boolean;
  readonly validationError?: string;
  readonly sequenceType: BuilderSequenceType;
  readonly sequenceTypeLabelFa: string;
  readonly unit: string;
  readonly sequenceLabelFa: string;
  readonly pattern: string;
  readonly examinedLength: number;
  readonly candidatePositions: number;
  readonly runNumber: number;
  readonly digits: string;
  readonly found: boolean;
  readonly firstIndex0Based: number | null;
  readonly firstPosition1Based: number | null;
  readonly totalMatches: number;
  readonly matchIndices: readonly number[];
  /** Boolean for deterministic constant/repeating infinite rules; null for random sequences */
  readonly existsInInfinitePeriodic: boolean | null;
  readonly ruleNoteFa: string;
}

export function inspectCustomSequence(options: {
  seed: string;
  sequenceType: BuilderSequenceType;
  rawUnit: string;
  length: number;
  rawPattern: string;
  runNumber?: number;
  streamBaseName?: string;
}): CustomSequenceInspection {
  const {
    seed,
    sequenceType,
    rawUnit,
    length,
    rawPattern,
    runNumber = 1,
    streamBaseName = 'final-lab-builder-v1',
  } = options;

  const safeLength = clampBuilderLength(length);
  const safeRun = Number.isFinite(runNumber) ? Math.max(1, Math.floor(runNumber)) : 1;
  const sequenceTypeLabelFa = BUILDER_TYPE_LABELS[sequenceType];

  const unitCheck = sanitizeBuilderUnit(sequenceType, rawUnit);
  const unit = unitCheck.unit;
  const sequenceLabelFa =
    sequenceType === 'constant'
      ? unit
        ? `ثابت (${unit}${unit}${unit}…)`
        : 'ثابت'
      : sequenceType === 'repeating'
      ? unit
        ? `تکراری (دورهٔ ${unit})`
        : 'تکراری'
      : `تصادفی یکنواخت (اجرای ${formatFaNumber(safeRun)})`;

  if (!unitCheck.isValid) {
    return {
      isValid: false,
      validationError: unitCheck.error,
      sequenceType,
      sequenceTypeLabelFa,
      unit,
      sequenceLabelFa,
      pattern: normalizeDigitInput(rawPattern),
      examinedLength: safeLength,
      candidatePositions: 0,
      runNumber: safeRun,
      digits: '',
      found: false,
      firstIndex0Based: null,
      firstPosition1Based: null,
      totalMatches: 0,
      matchIndices: [],
      existsInInfinitePeriodic: null,
      ruleNoteFa: unitCheck.error ?? '',
    };
  }

  const digits =
    sequenceType === 'random'
      ? generateDeterministicDigitStreamPrefix({
          seed,
          streamName: formatStreamNameWithRun(streamBaseName, safeRun),
          length: safeLength,
        })
      : buildRepeatingDigitSequence(unit, safeLength);

  const patternCheck = validateDigitQuery(rawPattern, 16);
  if (!patternCheck.isValid) {
    return {
      isValid: false,
      validationError: patternCheck.error,
      sequenceType,
      sequenceTypeLabelFa,
      unit,
      sequenceLabelFa,
      pattern: patternCheck.query,
      examinedLength: safeLength,
      candidatePositions: 0,
      runNumber: safeRun,
      digits,
      found: false,
      firstIndex0Based: null,
      firstPosition1Based: null,
      totalMatches: 0,
      matchIndices: [],
      existsInInfinitePeriodic: null,
      ruleNoteFa: patternCheck.error ?? '',
    };
  }

  const pattern = patternCheck.query;
  const inspection = inspectStreamForPattern(digits, pattern);
  const found = inspection.totalMatches > 0;
  const existsInInfinitePeriodic =
    sequenceType === 'random'
      ? null
      : patternExistsInGeneralPeriodicInfinite(unit, pattern);

  let ruleNoteFa: string;
  if (sequenceType === 'constant') {
    if (existsInInfinitePeriodic && found) {
      ruleNoteFa = `چون این دنباله فقط رقم «${unit}» را تکرار می‌کند، هر الگویی که فقط از «${unit}» ساخته شده باشد بارها در آن تکرار می‌شود.`;
    } else if (existsInInfinitePeriodic && !found) {
      ruleNoteFa = `این الگو با قاعدهٔ دنبالهٔ ثابتِ «${unit}» سازگار است و با افزایش طول به دست‌کم ${formatFaNumber(pattern.length)} رقم ظاهر می‌شود.`;
    } else {
      ruleNoteFa = `این دنباله فقط رقم «${unit}» تولید می‌کند؛ پس حتی اگر طولش را تا بی‌نهایت هم زیاد کنیم، الگوی «${pattern}» هرگز در آن ساخته نمی‌شود.`;
    }
  } else if (sequenceType === 'repeating') {
    if (existsInInfinitePeriodic && found) {
      ruleNoteFa = `الگوی «${pattern}» با چرخهٔ تکرارشوندهٔ «${unit}» هم‌خوان است و در هر دورهٔ بعدی نیز دوباره تکرار می‌شود.`;
    } else if (existsInInfinitePeriodic && !found) {
      ruleNoteFa = `این الگو درون تکرارِ بی‌پایان «${unit}» وجود دارد، اما طول فعلی (${formatFaNumber(safeLength)} رقم) برای رسیدن به کل آن هنوز کافی نیست.`;
    } else {
      ruleNoteFa = `قاعدهٔ بستهٔ تکرارِ «${unit}» اجازهٔ ساخت «${pattern}» را نمی‌دهد؛ پس حتی در امتداد بی‌نهایتِ این دنباله هم هرگز رخ نمی‌دهد.`;
    }
  } else if (found) {
    ruleNoteFa = `در این برشِ ${formatFaNumber(safeLength)} رقمی از دنبالهٔ تصادفیِ یکنواخت، الگو واقعاً دیده شد. در یک اجرای تصادفی دیگر ممکن است جایگاه یا تعداد آن کاملاً متفاوت باشد.`;
  } else {
    ruleNoteFa = `این الگو در ${formatFaNumber(safeLength)} رقم اولِ این اجرای تصادفی دیده نشد؛ اما نبودن آن در یک برش محدود به معنای ناممکن بودنِ آن در طول‌های بیشتر یا اجراهای دیگر نیست.`;
  }

  return {
    isValid: true,
    sequenceType,
    sequenceTypeLabelFa,
    unit,
    sequenceLabelFa,
    pattern,
    examinedLength: inspection.examinedDigits,
    candidatePositions: inspection.candidatePositions,
    runNumber: safeRun,
    digits,
    found,
    firstIndex0Based: inspection.firstMatchIndex >= 0 ? inspection.firstMatchIndex : null,
    firstPosition1Based: inspection.firstPosition1Based,
    totalMatches: inspection.totalMatches,
    matchIndices: inspection.matchIndices,
    existsInInfinitePeriodic,
    ruleNoteFa,
  };
}

/* -------------------------------------------------------------------------- */
/* Experiment 2 — Rare Pattern Multi-Run Random Comparison                    */
/* -------------------------------------------------------------------------- */

export const MIN_RARE_LENGTH = 50;
export const MAX_RARE_LENGTH = 50_000;
export const DEFAULT_RARE_LENGTH = 1_000;
export const RARE_LENGTH_PRESETS = [200, 1_000, 2_000, 10_000, 50_000] as const;
export const MAX_COMPARED_RUNS = 8;

export interface RarePatternPreset {
  readonly pattern: string;
  readonly label: string;
}

export const RARE_PATTERN_PRESETS: readonly RarePatternPreset[] = [
  { pattern: '77', label: '۲ رقمی' },
  { pattern: '777', label: '۳ رقمی' },
  { pattern: '1234', label: '۴ رقمی' },
  { pattern: '2026', label: 'سال نمونه' },
  { pattern: '00000', label: '۵ رقمی کمیاب' },
];

export interface RarePatternRunRow {
  readonly runNumber: number;
  readonly examinedLength: number;
  readonly found: boolean;
  readonly firstIndex0Based: number | null;
  readonly firstPosition1Based: number | null;
  readonly totalMatches: number;
  /** Percentage along [0, 100] indicating where the first occurrence begins */
  readonly relativePositionPct: number | null;
}

export interface RarePatternComparisonSummary {
  readonly isValid: boolean;
  readonly validationError?: string;
  readonly pattern: string;
  readonly sequenceLength: number;
  readonly perPositionDenominator: number;
  readonly runs: readonly RarePatternRunRow[];
  readonly totalRuns: number;
  readonly hitRunCount: number;
  readonly earliestPosition1Based: number | null;
  readonly latestPosition1Based: number | null;
}

export function clampRareLength(raw: number): number {
  if (!Number.isFinite(raw)) return DEFAULT_RARE_LENGTH;
  return Math.max(MIN_RARE_LENGTH, Math.min(MAX_RARE_LENGTH, Math.floor(raw)));
}

export function runRarePatternComparison(options: {
  seed: string;
  rawPattern: string;
  sequenceLength: number;
  runNumbers: readonly number[];
  streamBaseName?: string;
}): RarePatternComparisonSummary {
  const {
    seed,
    rawPattern,
    sequenceLength,
    runNumbers,
    streamBaseName = 'final-lab-rare-v1',
  } = options;

  const safeLength = clampRareLength(sequenceLength);
  const validation = validateDigitQuery(rawPattern, 10);

  if (!validation.isValid) {
    return {
      isValid: false,
      validationError: validation.error,
      pattern: validation.query,
      sequenceLength: safeLength,
      perPositionDenominator: 0,
      runs: [],
      totalRuns: 0,
      hitRunCount: 0,
      earliestPosition1Based: null,
      latestPosition1Based: null,
    };
  }

  const pattern = validation.query;
  const uniqueRuns: number[] = [];
  const seen = new Set<number>();
  for (const rawRun of runNumbers) {
    if (!Number.isFinite(rawRun)) continue;
    const cleanRun = Math.max(1, Math.floor(rawRun));
    if (seen.has(cleanRun)) continue;
    seen.add(cleanRun);
    uniqueRuns.push(cleanRun);
    if (uniqueRuns.length >= MAX_COMPARED_RUNS) break;
  }

  const effectiveRuns = uniqueRuns.length > 0 ? uniqueRuns : [1];
  let hitRunCount = 0;
  let earliestPosition1Based: number | null = null;
  let latestPosition1Based: number | null = null;

  const runs: RarePatternRunRow[] = effectiveRuns.map((runNumber) => {
    const digits = generateDeterministicDigitStreamPrefix({
      seed,
      streamName: formatStreamNameWithRun(streamBaseName, runNumber),
      length: safeLength,
    });
    const inspection = inspectStreamForPattern(digits, pattern);
    const found = inspection.totalMatches > 0;
    const pos = inspection.firstPosition1Based;

    if (found && pos !== null) {
      hitRunCount += 1;
      earliestPosition1Based =
        earliestPosition1Based === null ? pos : Math.min(earliestPosition1Based, pos);
      latestPosition1Based =
        latestPosition1Based === null ? pos : Math.max(latestPosition1Based, pos);
    }

    return {
      runNumber,
      examinedLength: safeLength,
      found,
      firstIndex0Based: inspection.firstMatchIndex >= 0 ? inspection.firstMatchIndex : null,
      firstPosition1Based: pos,
      totalMatches: inspection.totalMatches,
      relativePositionPct:
        pos !== null ? Math.min(100, Math.max(0.5, (pos / safeLength) * 100)) : null,
    };
  });

  return {
    isValid: true,
    pattern,
    sequenceLength: safeLength,
    perPositionDenominator: Math.pow(10, pattern.length),
    runs,
    totalRuns: runs.length,
    hitRunCount,
    earliestPosition1Based,
    latestPosition1Based,
  };
}

/* -------------------------------------------------------------------------- */
/* Experiment 4 — Text to Digits (Reusing Exact Chapter 6 Codebook 00..39)    */
/* -------------------------------------------------------------------------- */

export const FINAL_LAB_MAX_TEXT_CHARS = 40;
/** Matches validateDigitQuery default upper bound (24 digits = 12 encoded chars) */
export const FINAL_LAB_MAX_PI_SEARCH_DIGITS = 24;
export const FINAL_LAB_MAX_PI_SEARCH_CHARS = FINAL_LAB_MAX_PI_SEARCH_DIGITS / 2;

export interface FinalLabTextPreset {
  readonly text: string;
  readonly hint: string;
}

export const FINAL_LAB_TEXT_PRESETS: readonly FinalLabTextPreset[] = [
  { text: 'HI', hint: '۰۸۰۹ — ۴ رقم' },
  { text: 'PI', hint: '۱۶۰۹ — ۴ رقم' },
  { text: 'ONE', hint: '۶ رقم' },
  { text: 'MATH', hint: '۸ رقم' },
  { text: 'HELLO PI', hint: '۱۶ رقم' },
  { text: 'NO', hint: '۱۴۱۵ — انتخاب پس‌از‌مشاهده' },
];

export interface TextToPiEvaluation {
  readonly encoding: TextEncodingResult;
  readonly canSearchInPi: boolean;
  readonly searchLimitNoteFa: string | null;
  readonly searchResult: PiScopedSearchResult | null;
}

export function evaluateTextForPiLab(
  rawText: string,
  piDigits: string | null,
  scope: number
): TextToPiEvaluation {
  const encoding = encodeLatinTextToDigits(rawText, FINAL_LAB_MAX_TEXT_CHARS);
  if (!encoding.isValid) {
    return {
      encoding,
      canSearchInPi: false,
      searchLimitNoteFa: null,
      searchResult: null,
    };
  }

  if (encoding.digitLength > FINAL_LAB_MAX_PI_SEARCH_DIGITS) {
    return {
      encoding,
      canSearchInPi: false,
      searchLimitNoteFa: `تبدیل کامل انجام شد (${formatFaNumber(encoding.digitLength)} رقم)، اما جست‌وجوی محلیِ مستقیم در اینجا فقط تا ${formatFaNumber(FINAL_LAB_MAX_PI_SEARCH_CHARS)} نویسه (${formatFaNumber(FINAL_LAB_MAX_PI_SEARCH_DIGITS)} رقم) فعال است. با ${formatFaNumber(encoding.digitLength)} رقم، هر جایگاهِ تصادفی فقط شانسی حدود ۱ در ۱۰ به توان ${formatFaNumber(encoding.digitLength)} دارد، پس در ۱۰۰٬۰۰۰ رقم انتظار یافتنِ آن بسیار ناچیز است.`,
      searchResult: null,
    };
  }

  const searchResult = piDigits
    ? searchPiWithinScope(piDigits, encoding.digitString, scope, 16)
    : null;

  return {
    encoding,
    canSearchInPi: true,
    searchLimitNoteFa: null,
    searchResult,
  };
}

/* -------------------------------------------------------------------------- */
/* Part 2 — Comparing Sequence Types (Fixed vs. Random vs. Pi)                */
/* -------------------------------------------------------------------------- */

export interface SequenceNatureRow {
  readonly id: 'fixed' | 'random' | 'pi';
  readonly title: string;
  readonly shortDescription: string;
  readonly predictability: string;
  readonly allPatternsNote: string;
}

export const SEQUENCE_NATURE_ROWS: readonly SequenceNatureRow[] = [
  {
    id: 'fixed',
    title: 'دنباله ثابت',
    shortDescription: 'الگوی تکراری و مشخص',
    predictability: 'کاملاً تکرارشونده و از پیش قابل‌پیش‌بینی؛ از روی قاعده‌اش می‌دانیم هر رقم بعدی چیست.',
    allPatternsNote: 'الگوهای خارج از قاعدهٔ تکرار، حتی در امتداد بی‌نهایت هم هرگز ساخته نمی‌شوند.',
  },
  {
    id: 'random',
    title: 'دنباله تصادفی',
    shortDescription: 'تولیدشده بر اساس یک مدل احتمالاتی',
    predictability: 'هر رقم مستقل از رقم‌های قبلی و با شانس برابر از ۰ تا ۹ انتخاب می‌شود (هر اجرا متفاوت است).',
    allPatternsNote: 'در مدل بی‌نهایتِ مناسب، هر الگوی محدودِ مشخص با احتمال یک رخ می‌دهد (نه با قطعیت منطقی).',
  },
  {
    id: 'pi',
    title: 'ارقام π',
    shortDescription: 'دنباله‌ای ثابت و ریاضیاتی',
    predictability: 'همیشه یکسان است و تصادفی تولید نمی‌شود، اما گنگ است (نه تمام می‌شود و نه دوره‌ای تکرار می‌شود).',
    allPatternsNote: 'در بخش‌های بررسی‌شده شبیه تصادفی به نظر می‌رسد، اما نرمال بودن آن در مبنای ۱۰ هنوز اثبات نشده است.',
  },
];

export const COMPARE_PATTERN_PRESETS = ['141', '123', '777', '1234', '2026'] as const;
export const COMPARE_SCOPE_PRESETS = [1_000, 10_000, 50_000, 100_000] as const;
export const COMPARE_FIXED_UNITS = ['1', '10', '142857'] as const;

export interface ThreeWayComparisonResult {
  readonly isValid: boolean;
  readonly validationError?: string;
  readonly query: string;
  readonly scope: number;
  readonly fixedUnit: string;
  readonly fixedFound: boolean;
  readonly fixedFirstPosition1Based: number | null;
  readonly fixedTotalMatches: number;
  readonly fixedExistsInInfinite: boolean;
  readonly fixedDigitsPreview: string;
  readonly randomFound: boolean;
  readonly randomFirstPosition1Based: number | null;
  readonly randomTotalMatches: number;
  readonly randomDigitsPreview: string;
  readonly piFound: boolean;
  readonly piFirstPosition1Based: number | null;
  readonly piTotalMatches: number;
  readonly piDigitsPreview: string;
}

export function runThreeWaySequenceComparison(options: {
  seed: string;
  piDigits: string;
  repeatingUnit: string;
  rawPattern: string;
  scope: number;
  randomRunNumber?: number;
}): ThreeWayComparisonResult {
  const { seed, piDigits, repeatingUnit, rawPattern, scope, randomRunNumber = 1 } = options;
  const cleanUnit = normalizeDigitInput(repeatingUnit).replace(/[^0-9]/g, '').slice(0, 12) || '142857';
  const randomVsPi = comparePatternInRandomAndPi({
    seed,
    piDigits,
    rawQuery: rawPattern,
    scope,
    runNumber: randomRunNumber,
    streamName: 'final-lab-compare-v1',
  });

  const safeScope = randomVsPi.scope;
  const fixedDigits = buildRepeatingDigitSequence(cleanUnit, safeScope);
  const fixedPreview = fixedDigits.slice(0, 28);
  const randomPreview = randomVsPi.randomArm.digits.slice(0, 28);
  const piPreview = randomVsPi.piArm.digits.slice(0, 28);

  if (!randomVsPi.isValid) {
    return {
      isValid: false,
      validationError: randomVsPi.validationError,
      query: randomVsPi.query,
      scope: safeScope,
      fixedUnit: cleanUnit,
      fixedFound: false,
      fixedFirstPosition1Based: null,
      fixedTotalMatches: 0,
      fixedExistsInInfinite: false,
      fixedDigitsPreview: fixedPreview,
      randomFound: false,
      randomFirstPosition1Based: null,
      randomTotalMatches: 0,
      randomDigitsPreview: randomPreview,
      piFound: false,
      piFirstPosition1Based: null,
      piTotalMatches: 0,
      piDigitsPreview: piPreview,
    };
  }

  const fixedInspection = inspectStreamForPattern(fixedDigits, randomVsPi.query);
  const fixedExistsInInfinite = patternExistsInGeneralPeriodicInfinite(cleanUnit, randomVsPi.query);

  return {
    isValid: true,
    query: randomVsPi.query,
    scope: safeScope,
    fixedUnit: cleanUnit,
    fixedFound: fixedInspection.totalMatches > 0,
    fixedFirstPosition1Based: fixedInspection.firstPosition1Based,
    fixedTotalMatches: fixedInspection.totalMatches,
    fixedExistsInInfinite,
    fixedDigitsPreview: fixedPreview,
    randomFound: randomVsPi.randomArm.found,
    randomFirstPosition1Based: randomVsPi.randomArm.firstPosition1Based,
    randomTotalMatches: randomVsPi.randomArm.totalOccurrences,
    randomDigitsPreview: randomPreview,
    piFound: randomVsPi.piArm.found,
    piFirstPosition1Based: randomVsPi.piArm.firstPosition1Based,
    piTotalMatches: randomVsPi.piArm.totalOccurrences,
    piDigitsPreview: piPreview,
  };
}

/* -------------------------------------------------------------------------- */
/* Part 3 — Conversational Final Challenge with Sara (6 Simple -> Hard Items) */
/* -------------------------------------------------------------------------- */

export interface SaraChallengeOption {
  readonly id: string;
  readonly label: string;
  readonly isBest: boolean;
  readonly saraReply: string;
}

export interface SaraChallengeItem {
  readonly id: string;
  readonly order: number;
  readonly topic: string;
  readonly statement: string;
  readonly prompt: string;
  readonly options: readonly SaraChallengeOption[];
  readonly takeaway: string;
}

export const SARA_CHALLENGES: readonly SaraChallengeItem[] = [
  {
    id: 'infinity-alone',
    order: 1,
    topic: 'بی‌نهایت و الگوها',
    statement: 'اگر یک دنباله بی‌نهایت باشد، پس همه اعداد در آن پیدا می‌شوند!',
    prompt: 'چطور به سارا جواب می‌دهی؟',
    options: [
      {
        id: 'yes-because-endless',
        label: 'درست می‌گویی؛ وقتی هیچ‌وقت تمام نشود، بالاخره نوبت همهٔ عددها می‌رسد.',
        isBest: false,
        saraReply:
          'صبر کن! دنبالهٔ 111111… را یادت هست؟ هیچ‌وقت تمام نمی‌شود، اما حتی یک بار هم رقم ۲ در آن نمی‌آید. یک جواب دقیق‌تر را امتحان کن.',
      },
      {
        id: 'type-and-rule-matter',
        label: 'نه لزوماً؛ بی‌نهایت بودن به‌تنهایی کافی نیست و نوع دنباله و قاعدهٔ ساختش مهم است.',
        isBest: true,
        saraReply:
          'آها! درست است. دنباله‌هایی مثل 111111… یا 101010… بی‌نهایت‌اند، اما چون قاعدهٔ محدودی دارند خیلی از الگوها هیچ‌وقت در آن‌ها ساخته نمی‌شوند.',
      },
      {
        id: 'only-short-numbers',
        label: 'بی‌نهایت فقط باعث می‌شود عددهای تک‌رقمی بیایند، نه عددهای چندرقمی.',
        isBest: false,
        saraReply:
          'حتی این هم برای همهٔ دنباله‌های بی‌نهایت درست نیست؛ در 101010… رقم ۵ هم نمی‌آید! ببین کدام گزینه به خود «نوع دنباله» اشاره می‌کند.',
      },
    ],
    takeaway: 'بی‌نهایت بودن به‌تنهایی کافی نیست؛ نوع دنباله و الگوهای آن اهمیت دارند.',
  },
  {
    id: 'random-to-pi',
    order: 2,
    topic: 'تفاوت دنباله تصادفی و π',
    statement: 'در یک دنباله تصادفی همه الگوها پیدا می‌شوند؛ پس در π هم همین اتفاق می‌افتد.',
    prompt: 'بهترین توضیح برای این برداشت سارا چیست؟',
    options: [
      {
        id: 'model-cannot-transfer',
        label: 'آن نتیجه مربوط به یک مدل مشخص از دنبالهٔ تصادفی است و نمی‌شود مستقیماً به π تعمیمش داد.',
        isBest: true,
        saraReply:
          'نکتهٔ خیلی مهمی بود! در مدل بی‌نهایت تصادفیِ یکنواخت هر الگوی محدود با احتمال یک رخ می‌دهد، اما π یک عدد ثابت و ریاضیاتی است و برایش به اثبات جداگانه نیاز داریم.',
      },
      {
        id: 'pi-is-random-too',
        label: 'چون ارقام π نامرتب به نظر می‌رسند، پس π هم یک دنبالهٔ تصادفی است و همین حکم را دارد.',
        isBest: false,
        saraReply:
          'شبیه بودنِ ظاهری گول‌زننده است! هر وقت π را حساب کنیم دقیقاً همان 3.14159… به دست می‌آید؛ برخلاف پرتاب تاس یا تولید تصادفی که در هر اجرا عوض می‌شود.',
      },
      {
        id: 'random-never-has-patterns',
        label: 'اصلاً در دنبالهٔ تصادفی هم الگوهای منظم مثل 777 رخ نمی‌دهند.',
        isBest: false,
        saraReply:
          'در آزمایش‌ها دیدیم 777 یا 123 در دنباله‌های تصادفی کاملاً رخ می‌دهند. نکتهٔ اصلی تفاوتِ ماهیت مدل تصادفی با عدد ثابت π است.',
      },
    ],
    takeaway: 'نتیجه مربوط به یک مدل مشخص از دنبالهٔ تصادفی است و نمی‌توان آن را مستقیماً به π تعمیم داد.',
  },
  {
    id: 'one-hit-proves-all',
    order: 3,
    topic: 'پیدا شدن یک عدد در π',
    statement: 'من یک عدد را در π پیدا کردم؛ پس π حتماً همه اعداد را دارد.',
    prompt: 'چه پاسخی دقیق‌تر است؟',
    options: [
      {
        id: 'only-if-five-digits',
        label: 'اگر عددت ۵ رقمی باشد بله، این نشان می‌دهد بقیهٔ عددها هم حتماً هستند.',
        isBest: false,
        saraReply:
          'حتی پیدا کردنِ یک عدد ۱۰ رقمی هم فقط دربارهٔ همان یک عدد خبر می‌دهد! یک بررسی محدود نمی‌تواند از طرف بی‌نهایت الگوی دیگر تضمین بدهد.',
      },
      {
        id: 'must-be-coincidence-error',
        label: 'اصلاً ممکن نیست آن عدد را پیدا کرده باشی، چون π نامنظم است.',
        isBest: false,
        saraReply:
          'نه، پیدا شدن یک عدد در π کاملاً واقعی و شدنی است (مثلاً 12345 واقعاً در ۱۰۰٬۰۰۰ رقم اول هست). بحث بر سر این است که از این مشاهده چه نتیجه‌ای می‌توان گرفت.',
      },
      {
        id: 'one-pattern-not-all',
        label: 'پیدا شدن یک الگو فقط وجود همان الگو را نشان می‌دهد و وجود تمام الگوهای دیگر را اثبات نمی‌کند.',
        isBest: true,
        saraReply:
          'کاملاً روشن شد! مثلاً در دنبالهٔ گنگ 0.1010010001… می‌توانیم 10001 را پیدا کنیم، اما این هرگز ثابت نمی‌کند رقم 7 یا همهٔ عددهای دیگر هم در آن هستند.',
      },
    ],
    takeaway: 'پیدا شدن یک الگو، وجود تمام الگوهای دیگر را اثبات نمی‌کند.',
  },
  {
    id: 'sentence-means-intent',
    order: 4,
    topic: 'تفسیر متن و پیام عمدی',
    statement: 'اگر یک جمله در π پیدا شود، یعنی این جمله از قبل آنجا نوشته شده بوده است.',
    prompt: 'این ایدهٔ جالب سارا را چطور توضیح می‌دهی؟',
    options: [
      {
        id: 'code-creates-intent',
        label: 'بله؛ وقتی با جدول حروف به جملهٔ معنادار می‌رسیم یعنی کسی آن را عمداً پنهان کرده است.',
        isBest: false,
        saraReply:
          'مراقب باش جدول کدگذاری را ما خودمان روی ارقام گذاشتیم! مثل دیدن کلمهٔ NO در 1415: خود عدد ۳٫۱۴۱۵۹… از نسبت محیط به قطر دایره آمده، نه از نوشتنِ یک پیام.',
      },
      {
        id: 'interpretation-not-intent',
        label: 'می‌توان یک رشتهٔ عددی را به‌عنوان متن تفسیر کرد، اما وجود آن به‌تنهایی قصد یا معنای عمدی را ثابت نمی‌کند.',
        isBest: true,
        saraReply:
          'دقیقاً! بین «وجود یک رشتهٔ عددی»، «تفسیر ما با یک جدول کدگذاری» و «قصد ارسال پیام» فاصلهٔ بزرگی است.',
      },
      {
        id: 'numbers-cannot-become-text',
        label: 'اصلاً هیچ رشته‌ای از عددها را نمی‌توان به متن تبدیل کرد.',
        isBest: false,
        saraReply:
          'با یک قرارداد ثابت مثل ۰۰ تا ۳۹ هر متن محدودی به عدد تبدیل می‌شود. نکته اینجاست که تفسیرپذیری مساوی با قصد و نویسنده نیست.',
      },
    ],
    takeaway: 'می‌توان یک رشتهٔ عددی را به‌عنوان متن تفسیر کرد، اما وجود آن رشته به‌تنهایی قصد یا معنای عمدی را ثابت نمی‌کند.',
  },
  {
    id: 'million-digits-miss',
    order: 5,
    topic: 'مرز جست‌وجوی محدود',
    statement: 'من یک الگو را در یک میلیون رقم اول پیدا نکردم؛ پس در π وجود ندارد.',
    prompt: 'چه نکته‌ای را باید به سارا یادآوری کنی؟',
    options: [
      {
        id: 'only-examined-scope',
        label: 'این نتیجه فقط نشان می‌دهد الگو در همان یک میلیون رقمِ بررسی‌شده نبوده است، نه در کل π.',
        isBest: true,
        saraReply:
          'درست است! یک میلیون رقم در برابر بی‌نهایت فقط یک برشِ بسیار کوچک است؛ دربارهٔ رقم‌های بررسی‌نشده نباید حکم قطعی بدهیم.',
      },
      {
        id: 'million-is-enough',
        label: 'یک میلیون رقم خیلی زیاد است؛ اگر قرار بود باشد تا الان حتماً پیدا می‌شد.',
        isBest: false,
        saraReply:
          'برای یک الگوی ۵ یا ۶ رقمی شاید زیاد به نظر برسد، اما یک الگوی ۸ یا ۱۰ رقمی به‌طور معمول به ده‌ها میلیون تا میلیاردها رقم نیاز دارد—و باز هم تضمینی در یک بازهٔ محدود نیست.',
      },
      {
        id: 'definitely-appears-next',
        label: 'برعکس؛ چون در یک میلیون رقم اول نبود، پس حتماً در میلیون دوم ظاهر می‌شود.',
        isBest: false,
        saraReply:
          'این هم یک دامِ ظریف است! ندیدن یک الگو در بخش اول هیچ تضمینی نمی‌دهد که درست در بخش بعدی ظاهر شود. فقط می‌دانیم در محدودهٔ فعلی دیده نشده است.',
      },
    ],
    takeaway: 'این فقط نبودن الگو در محدودهٔ بررسی‌شده را نشان می‌دهد.',
  },
  {
    id: 'does-pi-contain-everything',
    order: 6,
    topic: 'پرسش بزرگ دربارهٔ π',
    statement: 'پس بالاخره آیا π همه چیز را در خودش دارد؟',
    prompt: 'صادقانه‌ترین و دقیق‌ترین پاسخ ریاضی کدام است؟',
    options: [
      {
        id: 'yes-because-irrational',
        label: 'بله؛ چون گنگ بودن π اثبات شده، پس حتماً همهٔ رشته‌های محدود در آن هستند.',
        isBest: false,
        saraReply:
          'یاد دنبالهٔ گنگ 0.1010010001… بیفت! گنگ بودن فقط می‌گوید رقم‌ها تمام نمی‌شوند و دوره‌ای نیستند؛ به‌تنهایی وجود همهٔ الگوها را ثابت نمی‌کند.',
      },
      {
        id: 'no-proven-false',
        label: 'نه؛ ریاضی‌دان‌ها ثابت کرده‌اند که خیلی از عددها هرگز در π نمی‌آیند.',
        isBest: false,
        saraReply:
          'نه، چنین چیزی هم اثبات نشده است! اتفاقاً تا رکورد ۳۱۴ تریلیون رقم محاسبه‌شده (ثبت گینس در نوامبر ۲۰۲۵ و انتشار در مارس ۲۰۲۶) رفتار آماری π بسیار یکنواخت دیده شده؛ اما مشاهده در هر طول متناهی جای اثبات را نمی‌گیرد.',
      },
      {
        id: 'depends-on-unproven-normality',
        label: 'این موضوع به نرمال بودن π مربوط است و نرمال بودن π در مبنای ۱۰ هنوز اثبات نشده است.',
        isBest: true,
        saraReply:
          'چقدر صادقانه و دقیق! گاهی بهترین پاسخِ علمی همین است: تا اینجا شواهد جالبی دیده‌ایم، اما پاسخ قطعیِ این پرسش در ریاضیات هنوز باز است.',
      },
    ],
    takeaway: 'این موضوع به نرمال بودن π مربوط است و نرمال بودن π در مبنای ۱۰ هنوز اثبات نشده است.',
  },
];

/* -------------------------------------------------------------------------- */
/* Part 4 — Final Project Conclusion                                          */
/* -------------------------------------------------------------------------- */

export const FINAL_PROJECT_TAKEAWAYS: readonly {
  readonly orderFa: string;
  readonly text: string;
}[] = [
  {
    orderFa: '۱',
    text: 'هر دنبالهٔ بی‌نهایت لزوماً همهٔ الگوها را ندارد.',
  },
  {
    orderFa: '۲',
    text: 'در یک دنبالهٔ تصادفی مناسب، هر الگوی محدودِ مشخص با احتمال یک ظاهر می‌شود (که با قطعیت منطقی فرق دارد).',
  },
  {
    orderFa: '۳',
    text: 'π یک دنبالهٔ ثابت و ریاضیاتی است.',
  },
  {
    orderFa: '۴',
    text: 'گنگ بودن π به معنای نرمال بودن آن نیست.',
  },
  {
    orderFa: '۵',
    text: 'نرمال بودن π در مبنای ۱۰ اثبات نشده است.',
  },
  {
    orderFa: '۶',
    text: 'حتی پیدا شدن یک متن در π، وجود یک پیام عمدی را ثابت نمی‌کند.',
  },
];

export const FINAL_OPEN_QUESTION =
  'اگر روزی ثابت شود π نرمال است، چه چیزی درباره تمام متن‌های محدودی که می‌توانیم بنویسیم خواهیم دانست؟';
