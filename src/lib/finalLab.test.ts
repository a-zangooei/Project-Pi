import test from 'node:test';
import assert from 'node:assert/strict';

import { PI_DECIMAL_DIGITS } from '../data/piDigits';
import { patternExistsInPeriodicInfinite } from './infinityFoundations';
import { CH6_LATIN_CODEBOOK } from './investigationLab';
import {
  canMarkLabHubCompleted,
  evaluateTextForPiLab,
  FINAL_LAB_EXPERIMENTS,
  FINAL_LAB_MAX_PI_SEARCH_DIGITS,
  FINAL_LAB_TEXT_PRESETS,
  FINAL_OPEN_QUESTION,
  FINAL_PROJECT_TAKEAWAYS,
  inspectCustomSequence,
  MAX_COMPARED_RUNS,
  patternExistsInGeneralPeriodicInfinite,
  runRarePatternComparison,
  runThreeWaySequenceComparison,
  SARA_CHALLENGES,
} from './finalLab';

test('patternExistsInGeneralPeriodicInfinite agrees with Chapter 1 periodic helper and handles arbitrary periods', () => {
  const samples = ['0', '1', '10', '01', '11', '00', '101', '0101', '110', '1010101', '12', '777'];
  for (const sample of samples) {
    assert.equal(
      patternExistsInGeneralPeriodicInfinite('1', sample),
      patternExistsInPeriodicInfinite('all-ones', sample),
      `Mismatch for constant ones on pattern "${sample}"`
    );
    assert.equal(
      patternExistsInGeneralPeriodicInfinite('10', sample),
      patternExistsInPeriodicInfinite('alternating-10', sample),
      `Mismatch for alternating 10 on pattern "${sample}"`
    );
  }

  // Wrapping across cycle boundaries
  assert.equal(patternExistsInGeneralPeriodicInfinite('123', '31231'), true);
  assert.equal(patternExistsInGeneralPeriodicInfinite('142857', '57142'), true);
  assert.equal(patternExistsInGeneralPeriodicInfinite('142857', '142856'), false);
  assert.equal(patternExistsInGeneralPeriodicInfinite('', '12'), false);
  assert.equal(patternExistsInGeneralPeriodicInfinite('12', ''), false);
});

test('Experiment 1: inspectCustomSequence validates inputs and builds exact constant, repeating, and deterministic random slices', () => {
  const constantMiss = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'constant',
    rawUnit: '۷', // Persian digit normalization
    length: 50,
    rawPattern: '72',
  });
  assert.equal(constantMiss.isValid, true);
  assert.equal(constantMiss.unit, '7');
  assert.equal(constantMiss.found, false);
  assert.equal(constantMiss.existsInInfinitePeriodic, false);
  assert.equal(constantMiss.examinedLength, 50);

  // Pattern valid in infinite periodic rule but longer than examined prefix
  const repeatingTooShort = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'repeating',
    rawUnit: '1234',
    length: 10,
    rawPattern: '123412341234',
  });
  assert.equal(repeatingTooShort.isValid, true);
  assert.equal(repeatingTooShort.found, false);
  assert.equal(repeatingTooShort.existsInInfinitePeriodic, true);

  const repeatingHit = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'repeating',
    rawUnit: '10',
    length: 40,
    rawPattern: '0101',
  });
  assert.equal(repeatingHit.isValid, true);
  assert.equal(repeatingHit.found, true);
  assert.equal(repeatingHit.firstPosition1Based, 2);
  assert.equal(repeatingHit.existsInInfinitePeriodic, true);

  // Random determinism across calls with identical seed + runNumber
  const r1a = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'random',
    rawUnit: '',
    length: 2000,
    rawPattern: '77',
    runNumber: 1,
  });
  const r1b = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'random',
    rawUnit: '',
    length: 2000,
    rawPattern: '77',
    runNumber: 1,
  });
  const r2 = inspectCustomSequence({
    seed: 'LAB2026',
    sequenceType: 'random',
    rawUnit: '',
    length: 2000,
    rawPattern: '77',
    runNumber: 2,
  });
  assert.equal(r1a.isValid, true);
  assert.equal(r1a.existsInInfinitePeriodic, null);
  assert.equal(r1a.digits, r1b.digits);
  assert.notEqual(r1a.digits, r2.digits);
  if (r1a.found && r1a.firstIndex0Based !== null) {
    assert.equal(r1a.digits.slice(r1a.firstIndex0Based, r1a.firstIndex0Based + 2), '77');
  }

  // Rejects non-digit pattern and empty repeating unit
  assert.equal(
    inspectCustomSequence({
      seed: 'LAB2026',
      sequenceType: 'repeating',
      rawUnit: '',
      length: 40,
      rawPattern: '12',
    }).isValid,
    false
  );
  assert.equal(
    inspectCustomSequence({
      seed: 'LAB2026',
      sequenceType: 'random',
      rawUnit: '',
      length: 40,
      rawPattern: 'abc',
    }).isValid,
    false
  );
});

test('Experiment 2: runRarePatternComparison deduplicates runs, respects cap, and reports accurate summary stats', () => {
  const result = runRarePatternComparison({
    seed: 'RARE42',
    rawPattern: '777',
    sequenceLength: 1_500,
    runNumbers: [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  });
  assert.equal(result.isValid, true);
  assert.equal(result.totalRuns, MAX_COMPARED_RUNS);
  assert.equal(result.perPositionDenominator, 1000);

  const manualHits = result.runs.filter((r) => r.found);
  assert.equal(result.hitRunCount, manualHits.length);
  if (manualHits.length > 0) {
    const positions = manualHits.map((r) => r.firstPosition1Based as number);
    assert.equal(result.earliestPosition1Based, Math.min(...positions));
    assert.equal(result.latestPosition1Based, Math.max(...positions));
  }

  const invalid = runRarePatternComparison({
    seed: 'RARE42',
    rawPattern: '',
    sequenceLength: 1000,
    runNumbers: [1, 2],
  });
  assert.equal(invalid.isValid, false);
});

test('Experiment 4: evaluateTextForPiLab reuses exact Chapter 6 codebook (00..39) and handles Persian & over-limit texts honestly', () => {
  assert.equal(CH6_LATIN_CODEBOOK.length, 40);

  // "NO" -> 1415, which starts at decimal position 1 of Pi (3.14159...)
  const noEval = evaluateTextForPiLab('no', PI_DECIMAL_DIGITS, 100_000);
  assert.equal(noEval.encoding.isValid, true);
  assert.equal(noEval.encoding.digitString, '1415');
  assert.equal(noEval.encoding.digitLength, 4);
  assert.equal(noEval.canSearchInPi, true);
  assert.equal(noEval.searchResult?.found, true);
  assert.equal(noEval.searchResult?.firstPosition1Based, 1);

  // Persian characters rejected cleanly with zero silent stripping
  const faEval = evaluateTextForPiLab('سلام', PI_DECIMAL_DIGITS, 100_000);
  assert.equal(faEval.encoding.isValid, false);
  assert.equal(faEval.encoding.hasPersianOrArabic, true);
  assert.equal(faEval.canSearchInPi, false);
  assert.equal(faEval.searchResult, null);

  // Valid Latin text longer than 12 chars (>24 digits) still encodes honestly without throwing
  const longEval = evaluateTextForPiLab('HELLO FROM PI.', PI_DECIMAL_DIGITS, 100_000);
  assert.equal(longEval.encoding.isValid, true);
  assert.equal(longEval.encoding.digitLength, 28);
  assert.ok(longEval.encoding.digitLength > FINAL_LAB_MAX_PI_SEARCH_DIGITS);
  assert.equal(longEval.canSearchInPi, false);
  assert.equal(longEval.searchResult, null);
  assert.ok(longEval.searchLimitNoteFa && longEval.searchLimitNoteFa.length > 0);
});

test('Part 2: runThreeWaySequenceComparison compares repeating, random, and real Pi over identical scope', () => {
  const cmp = runThreeWaySequenceComparison({
    seed: 'CMP2026',
    piDigits: PI_DECIMAL_DIGITS,
    repeatingUnit: '142857',
    rawPattern: '141',
    scope: 10_000,
    randomRunNumber: 1,
  });
  assert.equal(cmp.isValid, true);
  assert.equal(cmp.scope, 10_000);
  assert.equal(cmp.fixedFound, false);
  assert.equal(cmp.fixedExistsInInfinite, false);
  assert.equal(cmp.piFound, true);
  assert.equal(cmp.piFirstPosition1Based, 1);
  assert.equal(cmp.piDigitsPreview.startsWith('1415926535'), true);
});

test('Part 3 & 4: catalog, 6 conversational challenges, and 6 conclusion takeaways are complete and balanced', () => {
  assert.equal(FINAL_LAB_EXPERIMENTS.length, 4);
  assert.equal(SARA_CHALLENGES.length, 6);
  assert.equal(FINAL_PROJECT_TAKEAWAYS.length, 6);
  assert.ok(FINAL_OPEN_QUESTION.includes('نرمال'));

  const seenIds = new Set<string>();
  const bestPositions = new Set<number>();
  for (let i = 0; i < SARA_CHALLENGES.length; i++) {
    const ch = SARA_CHALLENGES[i];
    assert.equal(ch.order, i + 1);
    assert.equal(seenIds.has(ch.id), false);
    seenIds.add(ch.id);
    assert.equal(ch.options.length, 3);
    const bestIdx = ch.options.findIndex((o) => o.isBest);
    const bestCount = ch.options.filter((o) => o.isBest).length;
    assert.equal(bestCount, 1, `Challenge "${ch.id}" must have exactly 1 best answer`);
    bestPositions.add(bestIdx);
    for (const opt of ch.options) {
      assert.ok(opt.label.trim().length > 0);
      assert.ok(opt.saraReply.trim().length > 0);
    }
  }
  // Best answer is not stuck in one fixed slot across all 6 challenges
  assert.ok(bestPositions.size >= 3);
});

test('Phase 1: Final Lab hub completion requires all 4 experiments or explicit completion, and text presets label post-hoc NO', () => {
  assert.equal(canMarkLabHubCompleted([]), false);
  assert.equal(canMarkLabHubCompleted(['sequence-builder']), false);
  assert.equal(canMarkLabHubCompleted(['sequence-builder', 'sequence-builder', 'rare-pattern']), false);
  assert.equal(
    canMarkLabHubCompleted(['sequence-builder', 'rare-pattern', 'pi-search'], false),
    false
  );
  assert.equal(
    canMarkLabHubCompleted(['sequence-builder', 'rare-pattern', 'pi-search', 'text-to-pi'], false),
    true
  );
  assert.equal(canMarkLabHubCompleted([], true), true);

  const noPreset = FINAL_LAB_TEXT_PRESETS.find((p) => p.text === 'NO');
  assert.ok(noPreset);
  assert.ok(noPreset.hint.includes('پس‌از‌مشاهده'));
  assert.notEqual(FINAL_LAB_TEXT_PRESETS[0].text, 'NO');
});
