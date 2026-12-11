/**
 * Pure Domain Engine for Chapter 5 (Investigating Pi) &
 * Chapter 6 (Patterns, Meaning, and Coincidence).
 *
 * Design guarantees:
 * - Does NOT eagerly import PI_DECIMAL_DIGITS so the 100 kB dataset remains
 *   lazily chunked only inside the Pi investigation scenes that inspect it.
 * - Every Pi search match and recognizable pattern match is strictly verified
 *   against the supplied digit string — zero fabricated hits or positions.
 * - Paired deterministic simulation (cyrb128 + Mulberry32) for the Chapter 6
 *   multiple-search experiment so toggling extra candidate patterns evaluates
 *   on the exact same trial sequences (preserving monotonicity with zero
 *   naive probability multiplication or unjustified independence claims).
 */

import {
  formatStreamNameWithRun,
  generateDeterministicDigitStreamPrefix,
  inspectStreamForPattern,
} from './infinityLab';
import { createPrng } from './prng';
import { formatFaNumber } from './persianFormat';
import {
  findAllMatchIndices,
  normalizeDigitInput,
  validateDigitQuery,
  type PiSearchResult,
} from './piSearch';
import type { NamedPattern } from './patterns';

export interface NamedPiPresetMeta {
  readonly id: string;
  readonly query: string;
  readonly label: string;
  readonly hint: string;
}

/**
 * First 80 decimal digits of Pi after "3.".
 * Verified verbatim against PI_DECIMAL_DIGITS.slice(0, 80) in unit tests.
 */
export const PI_OPENING_DIGITS =
  '14159265358979323846264338327950288419716939937510582097494459230781640628620899';

export const PI_SEARCH_SCOPES = [10_000, 25_000, 50_000, 100_000] as const;
export type PiSearchScope = (typeof PI_SEARCH_SCOPES)[number];
export const DEFAULT_PI_SEARCH_SCOPE: PiSearchScope = 100_000;

export const PI_PATTERN_PRESETS: readonly NamedPiPresetMeta[] = [
  {
    id: 'birthdate',
    query: '800102',
    label: 'تاریخ تولد نمونه',
    hint: '۲ فروردین ۱۳۸۰',
  },
  {
    id: 'seq-1234',
    query: '1234',
    label: 'ترتیب ساده',
    hint: '۱-۲-۳-۴',
  },
  {
    id: 'sevens-6',
    query: '777777',
    label: 'شش هفتِ پیاپی',
    hint: 'چالش نادرتر',
  },
  {
    id: 'zeros-5',
    query: '00000',
    label: 'پنج صفرِ پیاپی',
    hint: 'تکرار چشمگیر',
  },
  {
    id: 'random-look',
    query: '48291',
    label: 'رشته ظاهراً تصادفی',
    hint: 'پنج رقم نامنظم',
  },
];

export interface PiScopedSearchResult extends PiSearchResult {
  readonly scope: number;
  readonly totalAvailableDigits: number;
  readonly hasMoreLocalData: boolean;
  readonly nextLargerScope: number | null;
  readonly allMatchIndices: readonly number[];
}

/**
 * Clamps a requested search scope into the locally available digit range.
 */
export function clampPiSearchScope(scope: number, maxAvailable = 100_000): number {
  const safeMax = Math.max(1, Math.floor(maxAvailable));
  if (!Number.isFinite(scope)) return safeMax;
  return Math.max(1, Math.min(safeMax, Math.floor(scope)));
}

/**
 * Finds the next preset local scope strictly larger than `currentScope`, or null
 * when the entire bundled dataset is already inspected.
 */
export function getNextPiSearchScope(
  currentScope: number,
  totalAvailableDigits: number
): number | null {
  if (currentScope >= totalAvailableDigits) return null;
  for (const step of PI_SEARCH_SCOPES) {
    if (step > currentScope && step <= totalAvailableDigits) {
      return step;
    }
  }
  return totalAvailableDigits;
}

/**
 * Runs a single-pass genuine substring search restricted strictly to `piDigits.slice(0, scope)`.
 */
export function searchPiWithinScope(
  piDigits: string,
  rawQuery: string,
  scope: number,
  contextPadding = 18
): PiScopedSearchResult {
  const totalAvailableDigits = piDigits.length;
  const safeScope = clampPiSearchScope(scope, totalAvailableDigits);
  const hasMoreLocalData = safeScope < totalAvailableDigits;
  const nextLargerScope = getNextPiSearchScope(safeScope, totalAvailableDigits);
  const validation = validateDigitQuery(rawQuery);

  if (!validation.isValid) {
    return {
      query: validation.query,
      isValid: false,
      validationError: validation.error,
      searchedDigitsCount: safeScope,
      found: false,
      firstPosition1Based: null,
      firstIndex0Based: null,
      totalOccurrences: 0,
      sampleMatchIndices0Based: [],
      context: null,
      scope: safeScope,
      totalAvailableDigits,
      hasMoreLocalData,
      nextLargerScope,
      allMatchIndices: [],
    };
  }

  const query = validation.query;
  const scopedSlice = piDigits.slice(0, safeScope);
  const allMatchIndices = findAllMatchIndices(scopedSlice, query);

  if (allMatchIndices.length === 0) {
    return {
      query,
      isValid: true,
      searchedDigitsCount: safeScope,
      found: false,
      firstPosition1Based: null,
      firstIndex0Based: null,
      totalOccurrences: 0,
      sampleMatchIndices0Based: [],
      context: null,
      scope: safeScope,
      totalAvailableDigits,
      hasMoreLocalData,
      nextLargerScope,
      allMatchIndices: [],
    };
  }

  const firstIdx = allMatchIndices[0];
  const ctxStart = Math.max(0, firstIdx - contextPadding);
  const ctxEnd = Math.min(safeScope, firstIdx + query.length + contextPadding);

  return {
    query,
    isValid: true,
    searchedDigitsCount: safeScope,
    found: true,
    firstPosition1Based: firstIdx + 1,
    firstIndex0Based: firstIdx,
    totalOccurrences: allMatchIndices.length,
    sampleMatchIndices0Based: allMatchIndices.slice(0, 50),
    context: {
      prefixEllipsis: ctxStart > 0,
      suffixEllipsis: ctxEnd < safeScope,
      before: scopedSlice.slice(ctxStart, firstIdx),
      match: scopedSlice.slice(firstIdx, firstIdx + query.length),
      after: scopedSlice.slice(firstIdx + query.length, ctxEnd),
      startPosition1Based: ctxStart + 1,
    },
    scope: safeScope,
    totalAvailableDigits,
    hasMoreLocalData,
    nextLargerScope,
    allMatchIndices,
  };
}

export type PiSearchOutcomeTone = 'correct' | 'discovery' | 'caution';

export interface PiSearchOutcomeCopy {
  readonly tone: PiSearchOutcomeTone;
  readonly scopeCaption: string;
  readonly headline: string;
  readonly detail: string;
  readonly honestyNote: string;
}

/**
 * Produces simple, warm, scientifically honest Persian descriptions for any
 * scoped Pi search result. Always cites the exact finite prefix examined and
 * never claims a missing sequence "does not exist" anywhere in Pi.
 */
export function describePiSearchOutcome(result: PiScopedSearchResult): PiSearchOutcomeCopy {
  const scopeFa = formatFaNumber(result.scope);
  const totalFa = formatFaNumber(result.totalAvailableDigits);
  const scopeCaption = `محدوده بررسی: ${scopeFa} رقمِ اول از ${totalFa} رقم محلیِ عدد π`;

  if (!result.isValid) {
    return {
      tone: 'caution',
      scopeCaption,
      headline: 'این عدد را نمی‌شود جست‌وجو کرد',
      detail: result.validationError ?? 'فقط رقم‌های ۰ تا ۹ را وارد کن.',
      honestyNote: `جست‌وجو فقط روی ${scopeFa} رقمِ اول و کاملاً روی دستگاه خودت انجام می‌شود.`,
    };
  }

  if (result.found && result.firstPosition1Based !== null) {
    const posFa = formatFaNumber(result.firstPosition1Based);
    const countFa = formatFaNumber(result.totalOccurrences);
    const countPhrase =
      result.totalOccurrences === 1
        ? 'یک‌بار دیده شد.'
        : `در مجموع ${countFa} بار دیده شد.`;

    return {
      tone: 'correct',
      scopeCaption,
      headline: `پیدایش کردیم! اولین‌بار در جایگاه ${posFa} بعد از ممیز`,
      detail: `در همین ${scopeFa} رقمِ اولِ عدد π، این الگو ${countPhrase}`,
      honestyNote:
        'پیدا شدن یک عدد در این بخش نشان می‌دهد واقعاً همین‌جا آمده است؛ اما به‌تنهایی ثابت نمی‌کند پیام پنهانی در کار است یا همه‌چیز حتماً در π پیدا می‌شود.',
    };
  }

  const nextStepNote =
    result.hasMoreLocalData && result.nextLargerScope !== null
      ? `می‌توانی جست‌وجو را تا ${formatFaNumber(result.nextLargerScope)} رقمِ اول گسترش بدهی یا یک رقم از انتهای الگو کم کنی.`
      : `هر ${totalFa} رقمِ ذخیره شده در اینجا بررسی شد و درباره رقم‌های بعدی هیچ حدسی نمی‌زنیم. می‌توانی با کوتاه‌تر کردن الگو دوباره امتحان کنی.`;

  return {
    tone: 'discovery',
    scopeCaption,
    headline: `در ${scopeFa} رقمِ اول پیدایش نکردیم`,
    detail: `در این ${scopeFa} رقمِ اولِ عدد π چنین دنباله‌ای نبود؛ اما رقم‌های π تمام نمی‌شوند، پس از این آزمایش نمی‌توان گفت اصلاً وجود ندارد.`,
    honestyNote: nextStepNote,
  };
}

export interface PiMatchContextSlice {
  readonly before: string;
  readonly match: string;
  readonly after: string;
  readonly startPosition1Based: number;
  readonly endPosition1Based: number;
  readonly matchStartPosition1Based: number;
  readonly prefixEllipsis: boolean;
  readonly suffixEllipsis: boolean;
}

/**
 * Builds an exact bounded context window around any verified 0-based match index
 * within the currently examined finite prefix of Pi.
 */
export function getPiMatchContextSlice(
  piDigits: string,
  matchIndex0Based: number,
  patternLength: number,
  padding: number,
  scope = piDigits.length
): PiMatchContextSlice {
  const limit = clampPiSearchScope(scope, piDigits.length);
  const safePad = Math.max(0, Math.floor(padding));
  const safeStart = Math.max(0, Math.min(limit, Math.floor(matchIndex0Based)));
  const safeMatchEnd = Math.max(safeStart, Math.min(limit, safeStart + Math.max(0, patternLength)));
  const ctxStart = Math.max(0, safeStart - safePad);
  const ctxEnd = Math.min(limit, safeMatchEnd + safePad);

  return {
    before: piDigits.slice(ctxStart, safeStart),
    match: piDigits.slice(safeStart, safeMatchEnd),
    after: piDigits.slice(safeMatchEnd, ctxEnd),
    startPosition1Based: ctxStart + 1,
    endPosition1Based: ctxEnd,
    matchStartPosition1Based: safeStart + 1,
    prefixEllipsis: ctxStart > 0,
    suffixEllipsis: ctxEnd < limit,
  };
}

/**
 * Generates a deterministic 5-digit "random-looking" query from the active seed
 * for learners who want a fresh custom pattern without typing one manually.
 */
export function generateSeededPiCandidate(seed: string, attempt: number): string {
  const rng = createPrng(seed, `ch5-random-candidate:v1:${Math.max(0, Math.floor(attempt))}`);
  return rng.nextDigits(5);
}

/**
 * Returns a 1-digit-shorter prefix when the normalized query has length >= 2.
 */
export function suggestShorterPrefix(rawQuery: string): string | null {
  const clean = normalizeDigitInput(rawQuery);
  if (!/^[0-9]+$/.test(clean) || clean.length < 2) return null;
  return clean.slice(0, clean.length - 1);
}

/* -------------------------------------------------------------------------- */
/* Chapter 6 — Scene 2: Paired Multi-Pattern Comparison                       */
/* -------------------------------------------------------------------------- */

export interface MultiPatternCandidate extends NamedPattern {
  readonly hint: string;
}

/**
 * Builds 8 realistic familiar 3- and 4-digit candidate patterns.
 * Seeded personal-style examples avoid hardcoding any real person's data while
 * remaining 100% reproducible for the active seed.
 */
export function buildCh6MultipleSearchCandidates(seed: string): MultiPatternCandidate[] {
  const rng = createPrng(seed, 'ch6-familiar-candidates:v1');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const selfBirth = `${pad2(rng.nextInt(12) + 1)}${rng.nextInt(9) + 1}`;
  const friendBirth = `${pad2(rng.nextInt(12) + 1)}${rng.nextInt(9) + 1}`;
  const phoneTail = pad3(rng.nextInt(1000));
  const luckyCode = pad3(rng.nextInt(1000));
  const jalaliYear = String(1368 + rng.nextInt(32));

  return [
    {
      id: 'self-birth',
      label: 'کد تولد خودت',
      pattern: selfBirth,
      hint: 'ماه و رقم روز',
    },
    {
      id: 'friend-birth',
      label: 'تولد دوست نزدیک',
      pattern: friendBirth,
      hint: 'شخصیِ دوم',
    },
    {
      id: 'phone-tail',
      label: '۳ رقم پایانی شماره',
      pattern: phoneTail,
      hint: 'آشنا در ذهن',
    },
    {
      id: 'lucky-code',
      label: 'عدد موردعلاقه',
      pattern: luckyCode,
      hint: 'یک انتخاب دیگر',
    },
    {
      id: 'triple-seven',
      label: 'سه هفتِ پیاپی',
      pattern: '777',
      hint: 'تکرار چشمگیر',
    },
    {
      id: 'triple-zero',
      label: 'سه صفرِ پیاپی',
      pattern: '000',
      hint: 'تکرار چشمگیر',
    },
    {
      id: 'seq-123',
      label: 'ترتیب ۱-۲-۳',
      pattern: '123',
      hint: 'روند صعودی',
    },
    {
      id: 'jalali-year',
      label: 'سال تولد نمونه',
      pattern: jalaliYear,
      hint: '۴ رقم آشنا',
    },
  ];
}

export interface PairedMultiPatternHit {
  readonly id: string;
  readonly label: string;
  readonly pattern: string;
  readonly matchIndices: readonly number[];
  readonly count: number;
}

export interface PairedMultiPatternResult {
  readonly sequenceLength: number;
  readonly sequence: string;
  readonly simulationTrials: number;
  readonly baselinePattern: MultiPatternCandidate;
  readonly activeHits: readonly PairedMultiPatternHit[];
  readonly matchedPatternCount: number;
  readonly baselineHitTrials: number;
  readonly anyActiveHitTrials: number;
  readonly baselineHitRate: number;
  readonly anyActiveHitRate: number;
}

/**
 * Evaluates both the single pre-specified baseline pattern and the full selected
 * candidate set on the exact SAME deterministic seeded PRNG sequences.
 * This guarantees monotonicity (adding a pattern can never lower the hit count)
 * and avoids naive multiplication of probabilities across overlapping patterns.
 */
export function runPairedMultiPatternSimulation(options: {
  seed: string;
  baseline: MultiPatternCandidate;
  activePatterns: readonly MultiPatternCandidate[];
  sequenceLength: number;
  simulationTrials?: number;
  runNumber?: number;
}): PairedMultiPatternResult {
  const {
    seed,
    baseline,
    activePatterns,
    sequenceLength,
    simulationTrials = 180,
    runNumber = 1,
  } = options;

  const safeSeqLen = Math.max(50, Math.min(5_000, Math.floor(sequenceLength)));
  const safeTrials = Math.max(20, Math.min(400, Math.floor(simulationTrials)));
  const safeRun = Math.max(1, Math.floor(runNumber));

  const effectiveActive =
    activePatterns.length > 0 ? activePatterns : [baseline];

  const sampleRng = createPrng(
    seed,
    `ch6-multi-sample:v1:n=${safeSeqLen}:run=${safeRun}`
  );
  const sequence = sampleRng.nextDigits(safeSeqLen);

  const activeHits: PairedMultiPatternHit[] = effectiveActive.map((item) => {
    const matchIndices = findAllMatchIndices(sequence, item.pattern);
    return {
      id: item.id,
      label: item.label,
      pattern: item.pattern,
      matchIndices,
      count: matchIndices.length,
    };
  });

  const matchedPatternCount = activeHits.filter((h) => h.count > 0).length;

  const trialsRng = createPrng(
    seed,
    `ch6-multi-paired-trials:v1:n=${safeSeqLen}:run=${safeRun}`
  );
  let baselineHitTrials = 0;
  let anyActiveHitTrials = 0;

  for (let t = 0; t < safeTrials; t++) {
    const trialDigits = trialsRng.nextDigits(safeSeqLen);
    if (trialDigits.includes(baseline.pattern)) {
      baselineHitTrials += 1;
    }
    if (effectiveActive.some((item) => trialDigits.includes(item.pattern))) {
      anyActiveHitTrials += 1;
    }
  }

  return {
    sequenceLength: safeSeqLen,
    sequence,
    simulationTrials: safeTrials,
    baselinePattern: baseline,
    activeHits,
    matchedPatternCount,
    baselineHitTrials,
    anyActiveHitTrials,
    baselineHitRate: baselineHitTrials / safeTrials,
    anyActiveHitRate: anyActiveHitTrials / safeTrials,
  };
}

/* -------------------------------------------------------------------------- */
/* Chapter 6 — Scene 3: "The Surprise Factory" Verified Pattern Scanner       */
/* -------------------------------------------------------------------------- */

export type RecognizableCategoryId =
  | 'repeats'
  | 'ascending'
  | 'descending'
  | 'repeated-block'
  | 'year-fragment';

export interface RecognizableCategoryMeta {
  readonly id: RecognizableCategoryId;
  readonly label: string;
  readonly example: string;
  readonly description: string;
}

export const RECOGNIZABLE_CATEGORIES: readonly RecognizableCategoryMeta[] = [
  {
    id: 'repeats',
    label: 'رقم‌های تکراری',
    example: '777',
    description: '۳ رقم یکسانِ پیاپی یا بیشتر',
  },
  {
    id: 'ascending',
    label: 'ترتیب صعودی',
    example: '1234',
    description: '۴ رقم پشت‌سرهمِ افزایشی',
  },
  {
    id: 'descending',
    label: 'ترتیب نزولی',
    example: '9876',
    description: '۴ رقم پشت‌سرهمِ کاهشی',
  },
  {
    id: 'repeated-block',
    label: 'بلوک دوتایی تکراری',
    example: '4848',
    description: 'تکرار فوری یک جفت رقم مثل ABAB',
  },
  {
    id: 'year-fragment',
    label: 'شبیه سال تقویمی',
    example: '1384 / 2024',
    description: 'سال‌های آشنای شمسی (۱۳۶۰–۱۴۰۵) یا میلادی (۱۹۹۰–۲۰۲۸)',
  },
];

export interface RecognizableMatch {
  readonly id: string;
  readonly category: RecognizableCategoryId;
  readonly text: string;
  readonly startIndex0Based: number;
  readonly position1Based: number;
}

export interface SurpriseFactoryScanResult {
  readonly examinedDigits: number;
  readonly totalCandidateWindows: number;
  readonly matches: readonly RecognizableMatch[];
  readonly countByCategory: Readonly<Record<RecognizableCategoryId, number>>;
  readonly totalMatches: number;
  readonly ordinaryWindowsEstimate: number;
}

/**
 * Deterministically scans a decimal digit string for real, human-recognizable
 * pattern categories. Every returned match corresponds verbatim to
 * `digits.slice(m.startIndex0Based, m.startIndex0Based + m.text.length)`.
 */
export function scanRecognizablePatterns(
  digits: string,
  enabledCategories: readonly RecognizableCategoryId[]
): SurpriseFactoryScanResult {
  const enabled = new Set<RecognizableCategoryId>(enabledCategories);
  const n = digits.length;
  const matches: RecognizableMatch[] = [];
  const counts: Record<RecognizableCategoryId, number> = {
    repeats: 0,
    ascending: 0,
    descending: 0,
    'repeated-block': 0,
    'year-fragment': 0,
  };

  if (enabled.has('repeats')) {
    let i = 0;
    while (i < n) {
      let j = i + 1;
      while (j < n && digits[j] === digits[i]) {
        j += 1;
      }
      if (j - i >= 3) {
        const text = digits.slice(i, j);
        matches.push({
          id: `repeats-${i}`,
          category: 'repeats',
          text,
          startIndex0Based: i,
          position1Based: i + 1,
        });
        counts.repeats += 1;
      }
      i = j;
    }
  }

  if (enabled.has('ascending')) {
    let i = 0;
    while (i < n) {
      let j = i + 1;
      while (j < n && digits.charCodeAt(j) === digits.charCodeAt(j - 1) + 1) {
        j += 1;
      }
      if (j - i >= 4) {
        const text = digits.slice(i, j);
        matches.push({
          id: `ascending-${i}`,
          category: 'ascending',
          text,
          startIndex0Based: i,
          position1Based: i + 1,
        });
        counts.ascending += 1;
        i = j;
      } else {
        i += 1;
      }
    }
  }

  if (enabled.has('descending')) {
    let i = 0;
    while (i < n) {
      let j = i + 1;
      while (j < n && digits.charCodeAt(j) === digits.charCodeAt(j - 1) - 1) {
        j += 1;
      }
      if (j - i >= 4) {
        const text = digits.slice(i, j);
        matches.push({
          id: `descending-${i}`,
          category: 'descending',
          text,
          startIndex0Based: i,
          position1Based: i + 1,
        });
        counts.descending += 1;
        i = j;
      } else {
        i += 1;
      }
    }
  }

  if (enabled.has('repeated-block')) {
    let i = 0;
    while (i <= n - 4) {
      const a = digits[i];
      const b = digits[i + 1];
      if (a !== b && digits[i + 2] === a && digits[i + 3] === b) {
        const text = digits.slice(i, i + 4);
        matches.push({
          id: `repeated-block-${i}`,
          category: 'repeated-block',
          text,
          startIndex0Based: i,
          position1Based: i + 1,
        });
        counts['repeated-block'] += 1;
        i += 4;
      } else {
        i += 1;
      }
    }
  }

  if (enabled.has('year-fragment')) {
    for (let i = 0; i <= n - 4; i++) {
      const text = digits.slice(i, i + 4);
      const val = Number(text);
      const isFamiliarJalali = val >= 1360 && val <= 1405;
      const isFamiliarGregorian = val >= 1990 && val <= 2028;
      if (isFamiliarJalali || isFamiliarGregorian) {
        matches.push({
          id: `year-fragment-${i}`,
          category: 'year-fragment',
          text,
          startIndex0Based: i,
          position1Based: i + 1,
        });
        counts['year-fragment'] += 1;
      }
    }
  }

  matches.sort((a, b) => a.startIndex0Based - b.startIndex0Based || a.category.localeCompare(b.category));

  const totalCandidateWindows = Math.max(0, n - 3);
  const uniqueMatchStarts = new Set(matches.map((m) => m.startIndex0Based)).size;
  const ordinaryWindowsEstimate = Math.max(0, totalCandidateWindows - uniqueMatchStarts);

  return {
    examinedDigits: n,
    totalCandidateWindows,
    matches,
    countByCategory: counts,
    totalMatches: matches.length,
    ordinaryWindowsEstimate,
  };
}

/* -------------------------------------------------------------------------- */
/* Chapter 5 (Phase 4) — Pi vs. Random, Normality, and Empirical Frequencies  */
/* -------------------------------------------------------------------------- */

export const CH5_PI_SEARCH_PRESETS: readonly NamedPiPresetMeta[] = [
  {
    id: 'seq-12345',
    query: '12345',
    label: 'ترتیب پنج‌رقمی',
    hint: 'در صدهزار رقم اول پیدا می‌شود',
  },
  {
    id: 'sevens-6',
    query: '777777',
    label: 'شش هفتِ پیاپی',
    hint: 'چالش شش‌رقمی',
  },
  {
    id: 'pi-prefix-314159',
    query: '314159',
    label: 'ارقام آغازینِ پی',
    hint: 'جستجو بعد از ممیز',
  },
];

export interface SequenceSearchArm {
  readonly examinedDigits: number;
  readonly candidatePositions: number;
  readonly found: boolean;
  readonly firstIndex0Based: number | null;
  readonly firstPosition1Based: number | null;
  readonly totalOccurrences: number;
  readonly digits: string;
}

export interface RandomVsPiComparisonResult {
  readonly query: string;
  readonly isValid: boolean;
  readonly validationError?: string;
  readonly scope: number;
  readonly randomArm: SequenceSearchArm;
  readonly piArm: SequenceSearchArm;
}

/**
 * Compares an identical pattern search over equal-length prefixes of:
 * 1) a deterministic uniform random 0-9 stream seeded by `seed` & `runNumber`
 * 2) the real bundled decimal digits of Pi after "3."
 * Zero fabricated offsets; candidatePositions = max(0, scope - query.length + 1).
 */
export function comparePatternInRandomAndPi(options: {
  seed: string;
  piDigits: string;
  rawQuery: string;
  scope: number;
  runNumber?: number;
  streamName?: string;
}): RandomVsPiComparisonResult {
  const {
    seed,
    piDigits,
    rawQuery,
    scope,
    runNumber = 1,
    streamName = 'ch5-pi-vs-random-v1',
  } = options;

  const safeScope = clampPiSearchScope(scope, piDigits.length);
  const validation = validateDigitQuery(rawQuery, 24);
  const randomDigits = generateDeterministicDigitStreamPrefix({
    seed,
    streamName: formatStreamNameWithRun(streamName, runNumber),
    length: safeScope,
  });
  const piSlice = piDigits.slice(0, safeScope);

  if (!validation.isValid) {
    return {
      query: validation.query,
      isValid: false,
      validationError: validation.error,
      scope: safeScope,
      randomArm: {
        examinedDigits: safeScope,
        candidatePositions: 0,
        found: false,
        firstIndex0Based: null,
        firstPosition1Based: null,
        totalOccurrences: 0,
        digits: randomDigits,
      },
      piArm: {
        examinedDigits: safeScope,
        candidatePositions: 0,
        found: false,
        firstIndex0Based: null,
        firstPosition1Based: null,
        totalOccurrences: 0,
        digits: piSlice,
      },
    };
  }

  const cleanQuery = validation.query;
  const randomInspection = inspectStreamForPattern(randomDigits, cleanQuery);
  const piMatches = findAllMatchIndices(piSlice, cleanQuery);
  const candidatePositions = Math.max(0, safeScope - cleanQuery.length + 1);

  return {
    query: cleanQuery,
    isValid: true,
    scope: safeScope,
    randomArm: {
      examinedDigits: safeScope,
      candidatePositions: randomInspection.candidatePositions,
      found: randomInspection.totalMatches > 0,
      firstIndex0Based:
        randomInspection.firstMatchIndex >= 0 ? randomInspection.firstMatchIndex : null,
      firstPosition1Based: randomInspection.firstPosition1Based,
      totalOccurrences: randomInspection.totalMatches,
      digits: randomDigits,
    },
    piArm: {
      examinedDigits: safeScope,
      candidatePositions,
      found: piMatches.length > 0,
      firstIndex0Based: piMatches.length > 0 ? piMatches[0] : null,
      firstPosition1Based: piMatches.length > 0 ? piMatches[0] + 1 : null,
      totalOccurrences: piMatches.length,
      digits: piSlice,
    },
  };
}

/**
 * Repeats `unit` deterministically to produce an exact prefix of `length` digits.
 */
export function buildRepeatingDigitSequence(unit: string, length: number): string {
  const cleanUnit = unit.replace(/[^0-9]/g, '') || '142857';
  const safeLen = Math.max(0, Math.floor(length));
  if (safeLen === 0) return '';
  const repeats = Math.ceil(safeLen / cleanUnit.length);
  return cleanUnit.repeat(repeats).slice(0, safeLen);
}

/**
 * Generates the classic non-repeating, non-terminating (irrational) decimal
 * digits 101001000100001... (after "0."), proving that irrationality alone
 * never forces a sequence to contain digits 2..9 or all finite patterns.
 */
export function buildNonNormalIrrationalDigits(length: number): string {
  const safeLen = Math.max(0, Math.floor(length));
  if (safeLen === 0) return '';
  let out = '';
  let zeros = 1;
  while (out.length < safeLen) {
    out += '1' + '0'.repeat(zeros);
    zeros += 1;
  }
  return out.slice(0, safeLen);
}

export interface DigitFrequencyBucket {
  readonly digit: string;
  readonly count: number;
  readonly percentage: number;
}

export interface DigitFrequencySummary {
  readonly totalDigits: number;
  readonly buckets: readonly DigitFrequencyBucket[];
  readonly minCount: number;
  readonly maxCount: number;
  readonly maxDeviationFromTenPct: number;
}

/**
 * Computes exact empirical counts and percentages for digits '0'..'9'.
 */
export function computeDigitFrequencySummary(digits: string): DigitFrequencySummary {
  const counts = new Array<number>(10).fill(0);
  let validTotal = 0;

  for (let i = 0; i < digits.length; i++) {
    const code = digits.charCodeAt(i) - 48;
    if (code >= 0 && code <= 9) {
      counts[code] += 1;
      validTotal += 1;
    }
  }

  let minCount = validTotal > 0 ? Infinity : 0;
  let maxCount = 0;
  let maxDeviationFromTenPct = 0;

  const buckets: DigitFrequencyBucket[] = counts.map((count, digit) => {
    const percentage = validTotal > 0 ? (count / validTotal) * 100 : 0;
    if (validTotal > 0) {
      minCount = Math.min(minCount, count);
      maxCount = Math.max(maxCount, count);
      maxDeviationFromTenPct = Math.max(maxDeviationFromTenPct, Math.abs(percentage - 10));
    }
    return {
      digit: String(digit),
      count,
      percentage,
    };
  });

  return {
    totalDigits: validTotal,
    buckets,
    minCount: minCount === Infinity ? 0 : minCount,
    maxCount,
    maxDeviationFromTenPct,
  };
}

export interface Ch5KnowledgeStatement {
  readonly id: string;
  readonly statement: string;
  readonly isTrue: boolean;
  readonly categoryLabel: string;
  readonly explanation: string;
}

export const CH5_KNOWLEDGE_STATEMENTS: readonly Ch5KnowledgeStatement[] = [
  {
    id: 'irrational-proven',
    statement: 'عدد π گنگ است؛ یعنی ارقام اعشار آن هرگز تمام نمی‌شوند و به‌صورت دوره‌ای تکرار نمی‌شوند.',
    isTrue: true,
    categoryLabel: 'اثبات‌شده',
    explanation:
      'درست است — گنگ بودن عدد π به‌طور قطعی در ریاضیات اثبات شده است.',
  },
  {
    id: 'looks-uniform-observed',
    statement: 'در ده‌ها هزار یا میلیاردها رقم بررسی‌شده، فراوانی ارقام π بسیار نزدیک به یک توزیع یکنواخت دیده شده است.',
    isTrue: true,
    categoryLabel: 'مشاهده‌شده',
    explanation:
      'درست است — در همهٔ محاسبه‌های انجام‌شده تا امروز، ارقام ۰ تا ۹ سهمی بسیار نزدیک به ۱۰٪ داشته‌اند.',
  },
  {
    id: 'irrational-implies-all-patterns',
    statement: 'چون ارقام π بی‌پایان و غیرتکراری‌اند، پس حتماً همهٔ الگوهای محدود در آن وجود دارند.',
    isTrue: false,
    categoryLabel: 'باور نادرست',
    explanation:
      'نادرست است — دنبالهٔ ۰٫۱۰۱۰۰۱۰۰۰۱… هم بی‌پایان و غیرتکراری (گنگ) است، ولی هیچ‌وقت رقم ۷ یا ۲ ندارد.',
  },
  {
    id: 'normality-proven',
    statement: 'نرمال‌بودنِ عدد π در مبنای ۱۰ (وجود همه‌چیز با سهم برابر) به‌طور ریاضی اثبات شده است.',
    isTrue: false,
    categoryLabel: 'اثبات‌نشده',
    explanation:
      'نادرست است — شواهد آماری قوی وجود دارد، اما هنوز هیچ‌کس نتوانسته نرمال بودن π را اثبات کند.',
  },
  {
    id: 'finite-miss-means-absent',
    statement: 'اگر الگویی مثل 777777 در ۱۰۰٬۰۰۰ رقم اول π پیدا نشود، یعنی اصلاً در π وجود ندارد.',
    isTrue: false,
    categoryLabel: 'مرز جستجوی محدود',
    explanation:
      'نادرست است — بررسی ۱۰۰٬۰۰۰ رقم فقط دربارهٔ همان پیشوند متناهی خبر می‌دهد و دربارهٔ بی‌نهایت رقمِ بعدی حکمی نمی‌دهد.',
  },
];

