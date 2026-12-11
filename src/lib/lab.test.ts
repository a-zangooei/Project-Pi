import test from 'node:test';
import assert from 'node:assert/strict';

import fs from 'node:fs';
import path from 'node:path';

import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../data/piDigits';
import {
  createIsolatedStreamRng,
  createPrng,
  normalizeSeed,
  PRNG_STREAMS,
  shuffleDeterministic,
} from './prng';
import { findAllMatchIndices, normalizeDigitInput, searchPiDigits } from './piSearch';
import {
  approximateOccurrenceProbability,
  buildSmoothLogProbabilityCurve,
  exactPatternProbability,
  getProbabilitySummary,
  runSeededSimulations,
  singlePositionProbability,
} from './probability';
import { buildDatePatternFormats } from './patterns';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from './persianFormat';
import {
  digitIndexToMapCell,
  get111Vs123PuzzleStats,
  getBirthdayOddsSummary,
  mapCellToDigitIndex,
} from './piChallenge';
import { buildShareableUrl, parseLabUrlParams } from './urlState';
import {
  buildIndependentTrialsCurve,
  exactBinaryStreakProbability,
  runCoinTossExperiment,
  singleCoinStreakProbability,
} from './coinToss';

test('PRNG reproducibility: same seed yields identical sequence across instances', () => {
  const rngA = createPrng('PI2026', 'demo');
  const rngB = createPrng('PI2026', 'demo');
  const seqA = rngA.nextDigits(120);
  const seqB = rngB.nextDigits(120);
  assert.equal(seqA, seqB);
  assert.equal(seqA.length, 120);
  assert.match(seqA, /^[0-9]+$/);
});

test('PRNG stream isolation & seed sensitivity', () => {
  const rng1 = createPrng('PI2026', 'stream-a');
  const rng2a = createPrng('PI2026', 'stream-b');
  const rng2b = createPrng('PI2026', 'stream-b');
  const rng3 = createPrng('PI2027', 'stream-a');
  const d1 = rng1.nextDigits(40);
  const d2a = rng2a.nextDigits(40);
  const d2b = rng2b.nextDigits(40);
  const d3 = rng3.nextDigits(40);
  assert.equal(d2a, d2b);
  assert.notEqual(d1, d2a);
  assert.notEqual(d1, d3);
  assert.equal(normalizeSeed('   '), 'PI2026');
});

test('Deterministic shuffle produces identical order for same seed', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const s1 = shuffleDeterministic(items, createPrng('PI2026', 'quiz'));
  const s2 = shuffleDeterministic(items, createPrng('PI2026', 'quiz'));
  assert.deepEqual(s1, s2);
});

test('Genuine Pi dataset checkpoints and search accuracy', () => {
  assert.equal(PI_DIGITS_COUNT, 100000);
  assert.equal(PI_DECIMAL_DIGITS.length, 100000);
  assert.equal(
    PI_DECIMAL_DIGITS.slice(0, 50),
    '14159265358979323846264338327950288419716939937510'
  );

  // Position 1 is '1' in 3.14159...
  const res1 = searchPiDigits(PI_DECIMAL_DIGITS, '14159');
  assert.equal(res1.found, true);
  assert.equal(res1.firstPosition1Based, 1);

  // Feynman point: 999999 begins at 762nd decimal place
  const feynman = searchPiDigits(PI_DECIMAL_DIGITS, '999999');
  assert.equal(feynman.found, true);
  assert.equal(feynman.firstPosition1Based, 762);

  // 2 Farvardin 1380 preset (800102) begins at 28180th decimal place
  const farvardin80 = searchPiDigits(PI_DECIMAL_DIGITS, '800102');
  assert.equal(farvardin80.found, true);
  assert.equal(farvardin80.firstPosition1Based, 28180);

  // Persian numerals normalized properly
  const persian = searchPiDigits(PI_DECIMAL_DIGITS, '۱۴۱۵۹');
  assert.equal(persian.found, true);
  assert.equal(persian.firstPosition1Based, 1);

  // Non-existent long pattern must return not found without fabricating position
  const missing = searchPiDigits(PI_DECIMAL_DIGITS, '999999999999');
  assert.equal(missing.found, false);
  assert.equal(missing.firstPosition1Based, null);
  assert.equal(missing.totalOccurrences, 0);
});

test('Overlapping matches are detected accurately', () => {
  assert.deepEqual(findAllMatchIndices('1111', '11'), [0, 1, 2]);
  assert.deepEqual(findAllMatchIndices('121212', '121'), [0, 2]);
  assert.equal(normalizeDigitInput('  ۱۲۳-۴۵ '), '12345');
});

test('Probability math: exact KMP automaton accounts for overlapping patterns', () => {
  assert.equal(singlePositionProbability(4), 0.0001);

  // In N=3 digits:
  // '12' cannot overlap itself -> exact probability = 20 / 1000 = 0.02
  const p12 = exactPatternProbability('12', 3);
  assert.ok(Math.abs(p12 - 0.02) < 1e-12, `Expected 0.02, got ${p12}`);

  // '11' CAN overlap ('111' matches both positions) -> exact probability = 19 / 1000 = 0.019
  const p11 = exactPatternProbability('11', 3);
  assert.ok(Math.abs(p11 - 0.019) < 1e-12, `Expected 0.019, got ${p11}`);

  // Independent-window approximation for k=2, N=3: 1 - (0.99)^2 = 0.0199
  const pApprox = approximateOccurrenceProbability(2, 3);
  assert.ok(Math.abs(pApprox - 0.0199) < 1e-12);
});

test('Seeded simulation determinism and runNumber differentiation', () => {
  const simA = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
    runNumber: 1,
  });
  const simB = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
    runNumber: 1,
  });
  const simRun2a = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
    runNumber: 2,
  });
  const simRun2b = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
    runNumber: 2,
  });

  assert.equal(simA.successCount, simB.successCount);
  assert.equal(simA.totalOccurrencesAcrossTrials, simB.totalOccurrencesAcrossTrials);
  assert.equal(simA.samples[0].digits, simB.samples[0].digits);

  assert.equal(simRun2a.samples[0].digits, simRun2b.samples[0].digits);
  assert.notEqual(simA.samples[0].digits, simRun2a.samples[0].digits);
});

test('Date pattern formats build expected numeric representations', () => {
  const formats = buildDatePatternFormats(12, 5, 2005);
  assert.equal(formats.ddmmyyyy, '12052005');
  assert.equal(formats.yyyymmdd, '20050512');
  assert.equal(formats.ddmmyy, '120505');
  assert.equal(formats.yymmdd, '050512');
});

test('Seed URL parsing, clamping (k max 6, run), and GitHub Pages subpath serialization', () => {
  const parsed = parseLabUrlParams('?seed=PI2026&step=4&k=5&n=1000&m=200&run=3');
  assert.equal(parsed.seed, 'PI2026');
  assert.equal(parsed.step, 4);
  assert.equal(parsed.patternLength, 5);
  assert.equal(parsed.sequenceLength, 1000);
  assert.equal(parsed.simulations, 200);
  assert.equal(parsed.runNumber, 3);

  const clamped = parseLabUrlParams('?seed=%20TEST%20&step=99&k=8&run=0');
  assert.equal(clamped.seed, 'TEST');
  assert.equal(clamped.step, 8);
  assert.equal(clamped.patternLength, 6);
  assert.equal(clamped.runNumber, 1);

  const byLesson = parseLabUrlParams('?lesson=4');
  assert.equal(byLesson.step, 5);

  const shared = buildShareableUrl(
    { seed: 'PI2026', step: 4, patternLength: 8, sequenceLength: 1000, simulations: 100, runNumber: 2 },
    'https://a-zangooei.github.io/Project-Pi/?old=1'
  );
  assert.equal(
    shared,
    'https://a-zangooei.github.io/Project-Pi/?seed=PI2026&step=4&k=6&n=1000&m=100&run=2'
  );

  // Relative query URL used by history.replaceState preserves GitHub Pages subpath
  const relQuery = buildShareableUrl({ seed: 'PI2026', step: 6 });
  const resolvedOnSubpath = new URL(relQuery, 'https://a-zangooei.github.io/Project-Pi/').toString();
  assert.equal(resolvedOnSubpath, 'https://a-zangooei.github.io/Project-Pi/?seed=PI2026&step=6');
});

test('Smooth log probability curve generates dense monotonically increasing points', () => {
  const curve = buildSmoothLogProbabilityCurve('123', 10, 10000, 48, [350]);
  assert.ok(curve.length >= 45);
  assert.equal(curve[0].sequenceLength, 10);
  assert.equal(curve[curve.length - 1].sequenceLength, 10000);
  assert.ok(curve.some((p) => p.sequenceLength === 350));
  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i].sequenceLength > curve[i - 1].sequenceLength);
    assert.ok(curve[i].exactProbability >= curve[i - 1].exactProbability);
  }
});

test('Persian prose number and probability formatting uses Persian digits', () => {
  const pct = formatPercentFa(0.6323, 1);
  assert.match(pct, /^[۰-۹٫]+٪$/);
  assert.equal(formatFaNumber(28180), '۲۸٬۱۸۰');
  const tiny = formatScientificProbability(0.0001);
  assert.match(tiny, /۱ در ۱۰٬۰۰۰/);
});

test('Phase 4: birthday odds and 111 vs 123 overlap math match expected probabilities', () => {
  const odds = getBirthdayOddsSummary(PI_DIGITS_COUNT);
  assert.ok(odds.prob6DigitIn100k > 0.09 && odds.prob6DigitIn100k < 0.10);
  assert.ok(odds.prob8DigitIn100k > 0.0009 && odds.prob8DigitIn100k < 0.0011);

  const puzzle = get111Vs123PuzzleStats(1000);
  assert.ok(Math.abs(puzzle.prob123 - 0.6323) < 0.002);
  assert.ok(Math.abs(puzzle.prob111 - 0.5939) < 0.002);
  assert.ok(puzzle.prob123 > puzzle.prob111);
});

test('Phase 4: 100k Pi digit map coordinate conversions round-trip accurately', () => {
  assert.deepEqual(digitIndexToMapCell(0, 400), { col: 0, row: 0 });
  assert.deepEqual(digitIndexToMapCell(28179, 400), { col: 179, row: 70 });
  assert.equal(mapCellToDigitIndex(179, 70, 400, 100000), 28179);
  assert.equal(mapCellToDigitIndex(-1, 0, 400, 100000), null);
  assert.equal(mapCellToDigitIndex(0, 250, 400, 100000), null);
});

test('Coin toss streak probability & deterministic simulation accuracy', () => {
  // Exact 5 heads in 5 flips is 1/32
  assert.equal(singleCoinStreakProbability(5), 1 / 32);
  const p5of5 = exactBinaryStreakProbability(5, 5);
  assert.ok(Math.abs(p5of5 - 1 / 32) < 1e-12);

  // Exact 2 heads in 3 flips: HHH, HHT, THH => 3/8 = 0.375
  const p2of3 = exactBinaryStreakProbability(2, 3);
  assert.ok(Math.abs(p2of3 - 0.375) < 1e-12, `Expected 0.375, got ${p2of3}`);

  // Longer sequence increases probability significantly
  const p5of100 = exactBinaryStreakProbability(5, 100);
  assert.ok(p5of100 > 0.78 && p5of100 < 0.85, `Expected ~0.81, got ${p5of100}`);

  const run1a = runCoinTossExperiment({ seed: 'PI2026', streakLength: 5, tossCount: 60, numTrials: 40, runNumber: 1 });
  const run1b = runCoinTossExperiment({ seed: 'PI2026', streakLength: 5, tossCount: 60, numTrials: 40, runNumber: 1 });
  const run2 = runCoinTossExperiment({ seed: 'PI2026', streakLength: 5, tossCount: 60, numTrials: 40, runNumber: 2 });

  assert.equal(run1a.primarySequence, run1b.primarySequence);
  assert.equal(run1a.successCount, run1b.successCount);
  assert.deepEqual(run1a.trialOutcomes, run1b.trialOutcomes);
  assert.equal(run1a.trialOutcomes?.length, 40);
  assert.equal(
    run1a.trialOutcomes?.filter(Boolean).length,
    run1a.successCount
  );
  assert.notEqual(run1a.primarySequence, run2.primarySequence);

  const curve = buildIndependentTrialsCurve(1 / 32, 200, 20);
  assert.equal(curve[0].trials, 1);
  assert.ok(Math.abs(curve[0].probability - 1 / 32) < 1e-12);
  assert.ok(curve[curve.length - 1].probability > 0.99);
});

test('Phase 1: PRNG_STREAMS yields deterministic, seed-sensitive, isolated streams', () => {
  const s1a = createIsolatedStreamRng('PI2026', PRNG_STREAMS.OPENING_DIGIT_STREAM, 'run=1').nextDigits(48);
  const s1b = createIsolatedStreamRng('PI2026', PRNG_STREAMS.OPENING_DIGIT_STREAM, 'run=1').nextDigits(48);
  const sOtherStream = createIsolatedStreamRng('PI2026', PRNG_STREAMS.OPENING_TARGET_PATTERN, 'run=1').nextDigits(48);
  const sOtherSeed = createIsolatedStreamRng('SEED-B', PRNG_STREAMS.OPENING_DIGIT_STREAM, 'run=1').nextDigits(48);

  assert.equal(s1a, s1b);
  assert.notEqual(s1a, sOtherStream);
  assert.notEqual(s1a, sOtherSeed);
});

test('Phase 1: 100k uniform-IID probability summary benchmarks and N - k + 1 start positions match math', () => {
  const p4 = getProbabilitySummary('4821', 100_000);
  assert.equal(p4.possibleStartPositions, 100_000 - 4 + 1);
  assert.equal(p4.singlePositionProbability, 1e-4);
  assert.ok(Math.abs(p4.exactSequenceProbability - 0.9999546) < 0.0001);

  const p5 = getProbabilitySummary('48291', 100_000);
  assert.equal(p5.possibleStartPositions, 100_000 - 5 + 1);
  assert.equal(p5.singlePositionProbability, 1e-5);
  assert.ok(Math.abs(p5.exactSequenceProbability - 0.6321) < 0.002);

  const p6 = getProbabilitySummary('800102', 100_000);
  assert.equal(p6.possibleStartPositions, 100_000 - 6 + 1);
  assert.equal(p6.singlePositionProbability, 1e-6);
  assert.ok(Math.abs(p6.exactSequenceProbability - 0.09516) < 0.002);
});

test('Phase 1: zero Math.random() calls exist anywhere under src/', () => {
  const srcDir = path.resolve(process.cwd(), 'src');
  const collectFiles = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...collectFiles(fullPath));
      } else if (
        entry.isFile() &&
        /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name) &&
        !entry.name.endsWith('.test.ts')
      ) {
        out.push(fullPath);
      }
    }
    return out;
  };
  for (const file of collectFiles(srcDir)) {
    const content = fs
      .readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    assert.equal(/\bMath\.random\s*\(/.test(content), false, `Found Math.random() in ${file}`);
  }
});
