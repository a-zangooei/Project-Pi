import { exactPatternProbability, approximateOccurrenceProbability } from './probability';
import { PI_DIGITS_COUNT } from '../data/piDigits';

export interface OverlapPuzzleStats {
  sequenceLength: number;
  prob123: number;
  prob111: number;
  naiveApprox: number;
  singlePositionProb: number;
  expectedMatches: number;
}

export interface BirthdayOddsSummary {
  prob6DigitIn100k: number;
  prob8DigitIn100k: number;
  datasetSize: number;
}

/**
 * Computes exact probabilities for a 6-digit vs 8-digit birthday pattern
 * inside the bundled 100,000 digits of Pi (under the uniform digit model).
 */
export function getBirthdayOddsSummary(datasetSize = PI_DIGITS_COUNT): BirthdayOddsSummary {
  return {
    prob6DigitIn100k: exactPatternProbability('800102', datasetSize),
    prob8DigitIn100k: exactPatternProbability('13800102', datasetSize),
    datasetSize,
  };
}

/**
 * Exact KMP Markov computation showing why "123" (~63.2%) beats "111" (~59.4%)
 * in N=1000 uniform random decimal digits despite identical single-position odds.
 */
export function get111Vs123PuzzleStats(sequenceLength = 1000): OverlapPuzzleStats {
  const k = 3;
  return {
    sequenceLength,
    prob123: exactPatternProbability('123', sequenceLength),
    prob111: exactPatternProbability('111', sequenceLength),
    naiveApprox: approximateOccurrenceProbability(k, sequenceLength),
    singlePositionProb: 1 / 1000,
    expectedMatches: Math.max(0, sequenceLength - k + 1) / 1000,
  };
}

/**
 * Maps a canvas grid cell (col, row) to a 0-based digit index.
 */
export function mapCellToDigitIndex(
  col: number,
  row: number,
  cols = 400,
  totalDigits = PI_DIGITS_COUNT
): number | null {
  if (col < 0 || col >= cols || row < 0) return null;
  const idx = row * cols + col;
  if (idx < 0 || idx >= totalDigits) return null;
  return idx;
}

/**
 * Maps a 0-based digit index to (col, row) on the 2D Pi map grid.
 */
export function digitIndexToMapCell(index: number, cols = 400): { col: number; row: number } {
  const safeIdx = Math.max(0, Math.floor(index));
  return {
    col: safeIdx % cols,
    row: Math.floor(safeIdx / cols),
  };
}
