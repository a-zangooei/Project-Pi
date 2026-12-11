import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildAlternatingOneZero,
  buildBinaryLengthCurve,
  buildConstantOnes,
  buildMatchMask,
  clampDieRollCount,
  disjointBlockMissProbability,
  exactAtLeastOneSixProbability,
  exactBinaryPatternProbability,
  formatFiniteMissChanceFa,
  formatHonestFiniteHitPercentFa,
  generateFairBinarySequence,
  inspectPeriodicInfinitePattern,
  patternExistsInPeriodicInfinite,
  rollFairDieSequence,
  runBinaryPatternTrials,
} from './infinityFoundations';

test('Chapter 1 deterministic periodic sequence generators and infinite inclusion proofs', () => {
  assert.equal(buildConstantOnes(6), '111111');
  assert.equal(buildAlternatingOneZero(7), '1010101');
  assert.equal(buildAlternatingOneZero(6, '0'), '010101');

  // All-ones contains exclusively runs of '1'
  assert.equal(patternExistsInPeriodicInfinite('all-ones', '1'), true);
  assert.equal(patternExistsInPeriodicInfinite('all-ones', '11111'), true);
  assert.equal(patternExistsInPeriodicInfinite('all-ones', '101'), false);
  assert.equal(patternExistsInPeriodicInfinite('all-ones', '0'), false);
  assert.equal(patternExistsInPeriodicInfinite('all-ones', '2'), false);

  // Alternating 101010... contains only alternating binary blocks
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '101'), true);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '0101'), true);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '0'), true);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '11'), false);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '111'), false);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '00'), false);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '110'), false);
  assert.equal(patternExistsInPeriodicInfinite('alternating-10', '12'), false);

  // Persian and Arabic-Indic normalization + honest invalid handling
  const faAbsent = inspectPeriodicInfinitePattern('alternating-10', '۰۰', 24);
  assert.equal(faAbsent.isValid, true);
  assert.equal(faAbsent.query, '00');
  assert.equal(faAbsent.foundInVisible, false);
  assert.equal(faAbsent.existsInInfiniteRule, false);
  assert.ok(faAbsent.ruleReasonFa.includes('00'));

  const faPresent = inspectPeriodicInfinitePattern('alternating-10', '١٠١', 10);
  assert.equal(faPresent.isValid, true);
  assert.equal(faPresent.query, '101');
  assert.equal(faPresent.foundInVisible, true);
  assert.equal(faPresent.existsInInfiniteRule, true);
  assert.deepEqual(faPresent.matchIndicesInVisible, [0, 2, 4, 6]);

  const invalid = inspectPeriodicInfinitePattern('all-ones', '12a', 20);
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.validationError);

  // Overlapping match mask covers every participating index
  assert.deepEqual(buildMatchMask('11110', [0, 1], 3), [true, true, true, true, false]);
});

test('Chapter 2 fair die clamping, exact probability, and seeded reproducibility', () => {
  assert.equal(clampDieRollCount(0), 1);
  assert.equal(clampDieRollCount(-10), 1);
  assert.equal(clampDieRollCount(42.9), 42);
  assert.equal(clampDieRollCount(9999), 500);

  assert.equal(exactAtLeastOneSixProbability(0), 0);
  assert.ok(Math.abs(exactAtLeastOneSixProbability(1) - 1 / 6) < 1e-12);
  assert.ok(Math.abs(exactAtLeastOneSixProbability(2) - 11 / 36) < 1e-12);
  assert.ok(exactAtLeastOneSixProbability(100) < 1);

  const a = rollFairDieSequence({ seed: 'PI2026', count: 50, runNumber: 3 });
  const b = rollFairDieSequence({ seed: 'PI2026', count: 50, runNumber: 3 });
  assert.deepEqual(a, b);
  assert.equal(a.rolls.length, 50);
  assert.equal(
    a.counts.reduce((sum, c) => sum + c, 0),
    50
  );
  assert.equal(a.sixCount, a.counts[5]);
  for (const face of a.rolls) {
    assert.ok(face >= 1 && face <= 6);
  }
  const manualFirstSix = a.rolls.indexOf(6);
  assert.equal(a.firstSixRoll1Based, manualFirstSix === -1 ? null : manualFirstSix + 1);
});

test('Chapter 2 exact binary KMP Markov probabilities match closed-form counts and overlap rules', () => {
  const close = (actual: number, expected: number) =>
    assert.ok(
      Math.abs(actual - expected) < 1e-12,
      `expected ${expected}, got ${actual}`
    );

  // Hand-verified exact fractions for fair i.i.d. binary digits (p = 1/2)
  close(exactBinaryPatternProbability('1', 0), 0);
  close(exactBinaryPatternProbability('1', 1), 0.5);
  close(exactBinaryPatternProbability('1', 2), 0.75);
  close(exactBinaryPatternProbability('11', 2), 0.25);
  close(exactBinaryPatternProbability('11', 3), 3 / 8); // 011, 110, 111
  close(exactBinaryPatternProbability('10', 3), 4 / 8); // 010, 100, 101, 110 (non-self-overlapping!)
  close(exactBinaryPatternProbability('111', 2), 0);
  close(exactBinaryPatternProbability('111', 3), 1 / 8);
  close(exactBinaryPatternProbability('111', 4), 3 / 16); // 0111, 1110, 1111
  close(exactBinaryPatternProbability('101', 4), 4 / 16); // 0101, 1010, 1011, 1101

  // Monotonic non-decreasing curve across lengths
  const curve = buildBinaryLengthCurve('111', [3, 6, 12, 24, 48, 96, 160]);
  for (let i = 1; i < curve.length; i += 1) {
    assert.ok(curve[i].probability > curve[i - 1].probability);
    assert.ok(curve[i].probability < 1);
  }

  // Shorter prefix is always at least as likely as a longer extension
  assert.ok(
    exactBinaryPatternProbability('11', 40) > exactBinaryPatternProbability('111', 40)
  );
  assert.ok(
    exactBinaryPatternProbability('111', 40) > exactBinaryPatternProbability('111111', 40)
  );

  assert.throws(() => exactBinaryPatternProbability('102', 10));
});

test('Chapter 2 fair binary generator, batch trials, and honest finite formatting', () => {
  const s1 = generateFairBinarySequence({ seed: 'DEMO', length: 80, runNumber: 1 });
  const s2 = generateFairBinarySequence({ seed: 'DEMO', length: 80, runNumber: 1 });
  assert.equal(s1, s2);
  assert.equal(s1.length, 80);
  assert.match(s1, /^[01]+$/);

  const batch1 = runBinaryPatternTrials({
    seed: 'DEMO',
    pattern: '111',
    sequenceLength: 30,
    numTrials: 20,
    runNumber: 2,
  });
  const batch2 = runBinaryPatternTrials({
    seed: 'DEMO',
    pattern: '111',
    sequenceLength: 30,
    numTrials: 20,
    runNumber: 2,
  });
  assert.deepEqual(batch1, batch2);
  assert.ok(batch1.hits >= 0 && batch1.hits <= 20);
  assert.equal(batch1.empiricalRate, batch1.hits / 20);

  // Huge finite sequence keeps strictly positive miss probability in log10 space
  const huge = disjointBlockMissProbability(3, 3000); // 1000 disjoint blocks of 3 bits
  assert.equal(huge.independentBlocks, 1000);
  assert.equal(huge.singlePositionDenominator, 8);
  assert.equal(huge.strictlyPositive, true);
  assert.ok(Number.isFinite(huge.log10MissProbability) && huge.log10MissProbability < -50);
  assert.ok(formatFiniteMissChanceFa(huge.log10MissProbability).includes('صفر نیست'));

  // Never falsely round strict (0, 1) probability to 100% or 0%
  assert.ok(formatHonestFiniteHitPercentFa(0.99999).includes('کمتر از ۱۰۰٪'));
  assert.ok(formatHonestFiniteHitPercentFa(0.00001).includes('بیشتر از ۰٪'));
});
