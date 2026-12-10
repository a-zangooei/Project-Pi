import test from 'node:test';
import assert from 'node:assert/strict';

import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../data/piDigits';
import { createPrng, normalizeSeed, shuffleDeterministic } from './prng';
import { findAllMatchIndices, normalizeDigitInput, searchPiDigits } from './piSearch';
import {
  approximateOccurrenceProbability,
  exactPatternProbability,
  runSeededSimulations,
  singlePositionProbability,
} from './probability';
import { buildDatePatternFormats, runMultiPatternExperiment } from './patterns';
import { buildShareableUrl, parseLabUrlParams } from './urlState';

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

test('Seeded simulation determinism', () => {
  const simA = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
  });
  const simB = runSeededSimulations({
    seed: 'PI2026',
    pattern: '42',
    sequenceLength: 100,
    numSimulations: 50,
  });
  assert.equal(simA.successCount, simB.successCount);
  assert.equal(simA.totalOccurrencesAcrossTrials, simB.totalOccurrencesAcrossTrials);
  assert.equal(simA.samples[0].digits, simB.samples[0].digits);
});

test('Date pattern formats and multi-pattern experiment determinism', () => {
  const formats = buildDatePatternFormats(12, 5, 2005);
  assert.equal(formats.ddmmyyyy, '12052005');
  assert.equal(formats.yyyymmdd, '20050512');
  assert.equal(formats.ddmmyy, '120505');
  assert.equal(formats.yymmdd, '050512');

  const multi1 = runMultiPatternExperiment({
    seed: 'PI2026',
    patterns: [
      { id: '1', label: 'A', pattern: '123' },
      { id: '2', label: 'B', pattern: '456' },
      { id: '3', label: 'C', pattern: '789' },
    ],
    sequenceLength: 300,
    simulationTrials: 40,
  });
  const multi2 = runMultiPatternExperiment({
    seed: 'PI2026',
    patterns: [
      { id: '1', label: 'A', pattern: '123' },
      { id: '2', label: 'B', pattern: '456' },
      { id: '3', label: 'C', pattern: '789' },
    ],
    sequenceLength: 300,
    simulationTrials: 40,
  });
  assert.equal(multi1.sequence, multi2.sequence);
  assert.equal(multi1.anyPatternHitRate, multi2.anyPatternHitRate);
  assert.ok(multi1.anyPatternHitRate >= multi1.singlePatternHitRate);
});

test('Seed URL parsing and GitHub Pages subpath serialization', () => {
  const parsed = parseLabUrlParams('?seed=PI2026&step=4&k=5&n=1000&m=200');
  assert.equal(parsed.seed, 'PI2026');
  assert.equal(parsed.step, 4);
  assert.equal(parsed.patternLength, 5);
  assert.equal(parsed.sequenceLength, 1000);
  assert.equal(parsed.simulations, 200);

  const clamped = parseLabUrlParams('?seed=%20TEST%20&step=99');
  assert.equal(clamped.seed, 'TEST');
  assert.equal(clamped.step, 8);

  const shared = buildShareableUrl(
    { seed: 'PI2026', step: 4, patternLength: 4, sequenceLength: 1000, simulations: 100 },
    'https://a-zangooei.github.io/Project-Pi/?old=1'
  );
  assert.equal(
    shared,
    'https://a-zangooei.github.io/Project-Pi/?seed=PI2026&step=4&k=4&n=1000&m=100'
  );

  // Relative query URL used by history.replaceState preserves GitHub Pages subpath
  const relQuery = buildShareableUrl({ seed: 'PI2026', step: 6 });
  const resolvedOnSubpath = new URL(relQuery, 'https://a-zangooei.github.io/Project-Pi/').toString();
  assert.equal(resolvedOnSubpath, 'https://a-zangooei.github.io/Project-Pi/?seed=PI2026&step=6');
});
