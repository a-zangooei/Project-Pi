import test from 'node:test';
import assert from 'node:assert/strict';

import {
  comparePatternsOnStream,
  computeDisjointDecimalMissMetrics,
  computeIndependentTrialMetrics,
  extendOpeningDigitStream,
  formatStreamNameWithRun,
  formatStrictNonZeroMissFa,
  formatStrictSubCertainHitFa,
  generateDeterministicDigitStreamPrefix,
  generateIndependentAttemptOutcomes,
  getInfinityEventPreset,
  getOpeningTargetPattern,
  getStreamWindowSlice,
  inspectStreamForPattern,
  MAX_DECIMAL_WAIT_SCAN_LENGTH,
  sanitizeStreamPattern,
} from './infinityLab';

test('computeIndependentTrialMetrics computes exact 1 - (1 - p)^n and expectedOccurrences', () => {
  const m = computeIndependentTrialMetrics(1 / 32, 32);
  const expectedFail = Math.pow(31 / 32, 32);
  assert.ok(Math.abs(m.probFailAll - expectedFail) < 1e-12);
  assert.ok(Math.abs(m.probAtLeastOnce - (1 - expectedFail)) < 1e-12);
  assert.ok(Math.abs(m.expectedOccurrences - 1) < 1e-12);
  assert.equal(m.underflowedToZero, false);
  assert.equal(m.trialsFor50Percent, 22);

  // Edge cases
  const zeroTrials = computeIndependentTrialMetrics(0.1, 0);
  assert.equal(zeroTrials.probAtLeastOnce, 0);
  assert.equal(zeroTrials.probFailAll, 1);
  assert.equal(zeroTrials.expectedOccurrences, 0);

  const certainEvent = computeIndependentTrialMetrics(1, 5);
  assert.equal(certainEvent.probAtLeastOnce, 1);
  assert.equal(certainEvent.probFailAll, 0);
});

test('Huge finite n uses log10 accuracy and formatters never claim 100% certainty or 0% miss', () => {
  const huge = computeIndependentTrialMetrics(1 / 32, 1_000_000_000);
  assert.equal(huge.underflowedToZero, true);
  assert.ok(huge.log10FailAll < -13_000_000);
  assert.ok(huge.leadingNinesCount > 13_000_000);

  const hitLabel = formatStrictSubCertainHitFa(huge, 2);
  const missFormatted = formatStrictNonZeroMissFa(huge);

  assert.notEqual(hitLabel.trim(), '۱۰۰٪');
  assert.notEqual(hitLabel.trim(), '۱۰۰٫۰۰٪');
  assert.ok(hitLabel.includes('۹۹٫۹۹۹۹'));
  assert.ok(hitLabel.includes('کمتر از ۱۰۰٪'));

  assert.notEqual(missFormatted.faLabel.trim(), '۰٪');
  assert.notEqual(missFormatted.faLabel.trim(), '۰٫۰۰٪');
  assert.equal(missFormatted.isTiny, true);
  assert.ok(missFormatted.scientificLtr && missFormatted.scientificLtr.includes('10'));
  assert.ok(missFormatted.exponent !== null && missFormatted.exponent < -13_000_000);

  // Also test moderately large n right near floating-point rounding boundaries
  for (const n of [100, 500, 1_000, 10_000, 1_000_000]) {
    const metrics = computeIndependentTrialMetrics(0.1, n);
    assert.notEqual(formatStrictSubCertainHitFa(metrics, 2).trim(), '۱۰۰٫۰۰٪');
    assert.notEqual(formatStrictNonZeroMissFa(metrics).faLabel.trim(), '۰٪');
  }
});

test('generateIndependentAttemptOutcomes is deterministic and strictly prefix-stable', () => {
  const first10 = generateIndependentAttemptOutcomes({
    seed: 'PI2026',
    eventId: 'one-in-32',
    denominator: 32,
    count: 10,
    runNumber: 1,
  });
  const first140 = generateIndependentAttemptOutcomes({
    seed: 'PI2026',
    eventId: 'one-in-32',
    denominator: 32,
    count: 140,
    runNumber: 1,
  });
  const repeat10 = generateIndependentAttemptOutcomes({
    seed: 'PI2026',
    eventId: 'one-in-32',
    denominator: 32,
    count: 10,
    runNumber: 1,
  });

  assert.deepEqual(first10, repeat10);
  // Extending across block boundary (10 -> 140) preserves every earlier attempt verbatim
  assert.deepEqual(first140.slice(0, 10), first10);

  // Every rolled value sits inside [1, 32]
  for (const item of first140) {
    assert.ok(item.rolledValue >= 1 && item.rolledValue <= 32);
    assert.equal(item.isHit, item.rolledValue === 32);
  }
});

test('generateDeterministicDigitStreamPrefix is invariant to batch increment schedule', () => {
  const direct = generateDeterministicDigitStreamPrefix({
    seed: 'PI2026',
    streamName: 'ch4-stream-main-v1',
    length: 3456,
  });
  assert.equal(direct.length, 3456);
  assert.match(direct, /^[0-9]+$/);

  let incremental = '';
  for (const targetLen of [12, 24, 36, 136, 999, 1000, 1001, 2500, 3456]) {
    const next = generateDeterministicDigitStreamPrefix({
      seed: 'PI2026',
      streamName: 'ch4-stream-main-v1',
      length: targetLen,
      existingPrefix: incremental,
    });
    assert.equal(next.startsWith(incremental), true);
    incremental = next;
  }

  assert.equal(incremental, direct);

  // Slicing downward reuses exact prefix
  const shortened = generateDeterministicDigitStreamPrefix({
    seed: 'PI2026',
    streamName: 'ch4-stream-main-v1',
    length: 50,
    existingPrefix: incremental,
  });
  assert.equal(shortened, direct.slice(0, 50));

  // Different seed yields a different stream
  const otherSeed = generateDeterministicDigitStreamPrefix({
    seed: 'OTHER-SEED',
    streamName: 'ch4-stream-main-v1',
    length: 60,
  });
  assert.notEqual(otherSeed, direct.slice(0, 60));
});

test('inspectStreamForPattern counts candidate positions and overlapping occurrences accurately', () => {
  const overlap = inspectStreamForPattern('911110', '111');
  assert.equal(overlap.examinedDigits, 6);
  assert.equal(overlap.candidatePositions, 4);
  assert.equal(overlap.totalMatches, 2);
  assert.equal(overlap.firstMatchIndex, 1);
  assert.equal(overlap.firstPosition1Based, 2);
  assert.deepEqual(overlap.matchIndices, [1, 2]);

  const miss = inspectStreamForPattern('12345', '777');
  assert.equal(miss.totalMatches, 0);
  assert.equal(miss.firstPosition1Based, null);
  assert.equal(miss.candidatePositions, 3);
});

test('getStreamWindowSlice, sanitizeStreamPattern, and preset lookup work cleanly', () => {
  const digits = '01234567890123456789';
  const tail = getStreamWindowSlice(digits, 6, null, 1);
  assert.equal(tail.slice, '456789');
  assert.equal(tail.hasBefore, true);
  assert.equal(tail.hasAfter, false);

  const centered = getStreamWindowSlice(digits, 6, 10, 3);
  assert.equal(centered.slice.length, 6);
  assert.ok(centered.startIndex0Based <= 10);
  assert.ok(centered.endIndexExclusive >= 13);

  assert.equal(sanitizeStreamPattern('۲۰۲۶-abc-999'), '202699');
  assert.equal(sanitizeStreamPattern('٧٧٧'), '777');
  assert.equal(getInfinityEventPreset('unknown-id').id, 'one-in-32');
});

test('comparePatternsOnStream, formatStreamNameWithRun, and computeDisjointDecimalMissMetrics are accurate', () => {
  assert.equal(MAX_DECIMAL_WAIT_SCAN_LENGTH, 250_000);
  assert.equal(formatStreamNameWithRun('ch3-base', 1), 'ch3-base');
  assert.equal(formatStreamNameWithRun('ch3-base', 3), 'ch3-base:run=3');

  const run1 = generateDeterministicDigitStreamPrefix({
    seed: 'PI2026',
    streamName: formatStreamNameWithRun('ch3-wait-test', 1),
    length: 5000,
  });
  const run2 = generateDeterministicDigitStreamPrefix({
    seed: 'PI2026',
    streamName: formatStreamNameWithRun('ch3-wait-test', 2),
    length: 5000,
  });
  assert.notEqual(run1.slice(0, 40), run2.slice(0, 40));

  const ladder = comparePatternsOnStream(run1, ['۷', '72', '725', '7251', '72519', '72']);
  assert.equal(ladder.length, 5);
  assert.equal(ladder[0].pattern, '7');
  assert.equal(ladder[0].patternLength, 1);
  assert.equal(ladder[0].examinedDigits, 5000);
  assert.equal(ladder[0].candidatePositions, 5000);
  assert.equal(ladder[4].pattern, '72519');
  assert.equal(ladder[4].patternLength, 5);
  assert.equal(ladder[4].examinedDigits, 5000);
  assert.equal(ladder[4].candidatePositions, 5000 - 5 + 1);
  assert.equal(ladder[4].perPositionChanceDenom, 100_000);

  const missSummary = computeDisjointDecimalMissMetrics(5, 250_000);
  assert.equal(missSummary.independentBlocks, 50_000);
  assert.equal(missSummary.perPositionDenom, 100_000);
  assert.equal(missSummary.metrics.underflowedToZero, false);
  assert.ok(missSummary.metrics.probFailAll > 0 && missSummary.metrics.probFailAll < 1);
});

test('Opening scene: 3-digit target pattern and unbounded digit stream are deterministic and prefix-consistent', () => {
  const targetA = getOpeningTargetPattern('PI2026');
  const targetB = getOpeningTargetPattern('PI2026');
  const targetOther = getOpeningTargetPattern('OTHER-SEED');
  assert.equal(targetA, targetB);
  assert.match(targetA, /^[0-9]{3}$/);
  assert.notEqual(targetA, targetOther);

  let prefix = extendOpeningDigitStream({ seed: 'PI2026', length: 20 });
  assert.equal(prefix.length, 20);
  prefix = extendOpeningDigitStream({
    seed: 'PI2026',
    length: 1_250,
    existingPrefix: prefix,
  });
  assert.equal(prefix.length, 1_250);

  const direct = extendOpeningDigitStream({ seed: 'PI2026', length: 1_250 });
  assert.equal(prefix, direct);

  const otherDigits = extendOpeningDigitStream({ seed: 'OTHER-SEED', length: 60 });
  assert.notEqual(otherDigits, prefix.slice(0, 60));
});
