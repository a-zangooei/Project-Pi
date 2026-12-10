import { createPrng } from './prng';
import { exactPatternProbability, approximateOccurrenceProbability } from './probability';
import { PI_DIGITS_COUNT } from '../data/piDigits';

export interface PiOrRandomRound {
  roundIndex: number;
  optionA: string;
  optionB: string;
  piOption: 'A' | 'B';
  piStartPosition1Based: number;
}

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
 * Generates deterministic "Pi or Random?" rounds bound to the lab seed.
 * Avoids the famous first 30 digits (14159265...) so rounds cannot be guessed by memory alone.
 */
export function generatePiOrRandomRounds(
  seed: string,
  piDigits: string,
  roundCount = 5,
  sliceLength = 42
): PiOrRandomRound[] {
  const rng = createPrng(seed, `pi-or-random-v1:n=${roundCount}:len=${sliceLength}`);
  const minStart = Math.min(30, Math.max(0, piDigits.length - sliceLength));
  const maxStartExclusive = Math.max(minStart + 1, piDigits.length - sliceLength + 1);
  const span = maxStartExclusive - minStart;

  const rounds: PiOrRandomRound[] = [];
  for (let i = 0; i < roundCount; i++) {
    const startIdx = minStart + rng.nextInt(span);
    const piSlice = piDigits.slice(startIdx, startIdx + sliceLength);
    let randomSlice = rng.nextDigits(sliceLength);
    if (randomSlice === piSlice) {
      randomSlice = `${(Number(piSlice[0]) + 1) % 10}${piSlice.slice(1)}`;
    }
    const piFirst = rng.nextInt(2) === 0;
    rounds.push({
      roundIndex: i + 1,
      optionA: piFirst ? piSlice : randomSlice,
      optionB: piFirst ? randomSlice : piSlice,
      piOption: piFirst ? 'A' : 'B',
      piStartPosition1Based: startIdx + 1,
    });
  }
  return rounds;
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
