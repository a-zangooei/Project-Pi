/**
 * Local Date-Pattern Format Builders & Jalali Calendar Helpers
 */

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

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function getJalaliMonthDays(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export interface NamedPattern {
  id: string;
  label: string;
  pattern: string;
}
