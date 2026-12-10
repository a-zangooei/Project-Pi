/**
 * Lightweight 57-digit genuine slice of Pi (decimal positions 28,159..28,215)
 * containing '800102' at position 28,180.
 *
 * Extracted so the opening scene does not eagerly load the full 100,000-digit
 * dataset at startup. Cross-checked in unit tests against PI_DECIMAL_DIGITS.
 */
export const PI_TEASER_START_INDEX = 28158;
export const PI_TEASER_END_INDEX = 28215;
export const PI_TEASER_SLICE_28158 =
  '543194019557685043724800102041374983187225967738715495839';
