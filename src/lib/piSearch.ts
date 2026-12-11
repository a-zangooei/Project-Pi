/**
 * Genuine Pi Digit Search Engine
 *
 * Searches only inside the bundled verified decimal expansion of Pi.
 * Never fabricates positions or falls back to random digits.
 */
import { formatFaNumber } from './persianFormat';

export interface PiSearchResult {
  query: string;
  isValid: boolean;
  validationError?: string;
  searchedDigitsCount: number;
  found: boolean;
  /** 1-based position after the decimal point (e.g. '1415' starts at position 1). Null if not found. */
  firstPosition1Based: number | null;
  /** 0-based index in the decimal string. Null if not found. */
  firstIndex0Based: number | null;
  /** Total starting-position matches (including overlapping matches) within the available dataset */
  totalOccurrences: number;
  /** All 0-based match indices (capped for UI rendering if very large, totalOccurrences has exact count) */
  sampleMatchIndices0Based: number[];
  /** Surrounding context around the first match */
  context: {
    prefixEllipsis: boolean;
    suffixEllipsis: boolean;
    before: string;
    match: string;
    after: string;
    startPosition1Based: number;
  } | null;
}

/**
 * Converts Persian/Arabic-Indic numerals to standard ASCII '0'-'9' and strips spaces/separators.
 */
export function normalizeDigitInput(raw: string): string {
  const persianMap: Record<string, string> = {
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  };
  let out = '';
  for (const ch of raw.trim()) {
    if (persianMap[ch]) {
      out += persianMap[ch];
    } else if (ch === ' ' || ch === '-' || ch === '_' || ch === ',') {
      continue;
    } else {
      out += ch;
    }
  }
  return out;
}

export function validateDigitQuery(raw: string, maxLength = 24): {
  query: string;
  isValid: boolean;
  error?: string;
} {
  const query = normalizeDigitInput(raw);
  if (!query) {
    return {
      query: '',
      isValid: false,
      error: 'اول حداقل یک رقم بین ۰ تا ۹ بنویس.',
    };
  }
  if (!/^[0-9]+$/.test(query)) {
    return {
      query,
      isValid: false,
      error: 'اینجا فقط می‌توانی رقم‌های فارسی یا انگلیسی (۰ تا ۹) بنویسی.',
    };
  }
  if (query.length > maxLength) {
    return {
      query,
      isValid: false,
      error: `طول الگو نباید بیشتر از ${formatFaNumber(maxLength)} رقم باشد.`,
    };
  }
  return { query, isValid: true };
}

/**
 * Finds all 0-based starting indices of `pattern` in `haystack`, including overlapping matches.
 */
export function findAllMatchIndices(haystack: string, pattern: string): number[] {
  if (!pattern || !haystack || pattern.length > haystack.length) {
    return [];
  }
  const indices: number[] = [];
  let pos = haystack.indexOf(pattern, 0);
  while (pos !== -1) {
    indices.push(pos);
    pos = haystack.indexOf(pattern, pos + 1);
  }
  return indices;
}

/**
 * Searches `piDecimalDigits` (digits after "3.") for `rawQuery`.
 */
export function searchPiDigits(
  piDecimalDigits: string,
  rawQuery: string,
  contextPadding = 18
): PiSearchResult {
  const validation = validateDigitQuery(rawQuery);
  if (!validation.isValid) {
    return {
      query: validation.query,
      isValid: false,
      validationError: validation.error,
      searchedDigitsCount: piDecimalDigits.length,
      found: false,
      firstPosition1Based: null,
      firstIndex0Based: null,
      totalOccurrences: 0,
      sampleMatchIndices0Based: [],
      context: null,
    };
  }

  const query = validation.query;
  const allIndices = findAllMatchIndices(piDecimalDigits, query);
  if (allIndices.length === 0) {
    return {
      query,
      isValid: true,
      searchedDigitsCount: piDecimalDigits.length,
      found: false,
      firstPosition1Based: null,
      firstIndex0Based: null,
      totalOccurrences: 0,
      sampleMatchIndices0Based: [],
      context: null,
    };
  }

  const firstIdx = allIndices[0];
  const ctxStart = Math.max(0, firstIdx - contextPadding);
  const ctxEnd = Math.min(piDecimalDigits.length, firstIdx + query.length + contextPadding);

  return {
    query,
    isValid: true,
    searchedDigitsCount: piDecimalDigits.length,
    found: true,
    firstPosition1Based: firstIdx + 1,
    firstIndex0Based: firstIdx,
    totalOccurrences: allIndices.length,
    sampleMatchIndices0Based: allIndices.slice(0, 50),
    context: {
      prefixEllipsis: ctxStart > 0,
      suffixEllipsis: ctxEnd < piDecimalDigits.length,
      before: piDecimalDigits.slice(ctxStart, firstIdx),
      match: piDecimalDigits.slice(firstIdx, firstIdx + query.length),
      after: piDecimalDigits.slice(firstIdx + query.length, ctxEnd),
      startPosition1Based: ctxStart + 1,
    },
  };
}
