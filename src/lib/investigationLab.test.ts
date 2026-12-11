import test from 'node:test';
import assert from 'node:assert/strict';

import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../data/piDigits';
import { generateDeterministicDigitStreamPrefix } from './infinityLab';
import { searchPiDigits } from './piSearch';
import {
  buildCh6MultipleSearchCandidates,
  buildNonNormalIrrationalDigits,
  buildRepeatingDigitSequence,
  CH5_KNOWLEDGE_STATEMENTS,
  CH5_PI_SEARCH_PRESETS,
  CH6_CONVERSATION_PRESETS,
  CH6_ENGLISH_WORD_POOL,
  CH6_FINAL_STATEMENTS,
  CH6_LATIN_CODEBOOK,
  CH6_POST_HOC_EXAMPLE,
  comparePatternInRandomAndPi,
  compareSentenceWordsVsWhole,
  computeDigitFrequencySummary,
  describePiSearchOutcome,
  encodeLatinTextToDigits,
  estimateBookScaleMetrics,
  generateSeededPiCandidate,
  getNextPiSearchScope,
  getPiMatchContextSlice,
  inspectConversationInPi,
  PI_OPENING_DIGITS,
  PI_PATTERN_PRESETS,
  pickSeededEnglishWord,
  runPairedMultiPatternSimulation,
  scanRecognizablePatterns,
  searchPiWithinScope,
  suggestShorterPrefix,
  type RecognizableCategoryId,
} from './investigationLab';

test('PI_OPENING_DIGITS matches the verified first 80 decimal digits of Pi verbatim', () => {
  assert.equal(PI_OPENING_DIGITS.length, 80);
  assert.equal(PI_OPENING_DIGITS, PI_DECIMAL_DIGITS.slice(0, 80));
});

test('searchPiWithinScope verifies known real Pi hits, counts, and 100k non-matches', () => {
  const hit1415 = searchPiWithinScope(PI_DECIMAL_DIGITS, '1415', PI_DIGITS_COUNT);
  assert.equal(hit1415.found, true);
  assert.equal(hit1415.firstPosition1Based, 1);
  assert.equal(hit1415.totalOccurrences, 7);
  assert.equal(hit1415.hasMoreLocalData, false);
  assert.equal(hit1415.nextLargerScope, null);

  const hit1234 = searchPiWithinScope(PI_DECIMAL_DIGITS, '1234', PI_DIGITS_COUNT);
  assert.equal(hit1234.found, true);
  assert.equal(hit1234.firstPosition1Based, 13_807);

  const hit00000 = searchPiWithinScope(PI_DECIMAL_DIGITS, '00000', PI_DIGITS_COUNT);
  assert.equal(hit00000.found, true);
  assert.equal(hit00000.firstPosition1Based, 17_534);

  const hit48291 = searchPiWithinScope(PI_DECIMAL_DIGITS, '48291', PI_DIGITS_COUNT);
  assert.equal(hit48291.found, true);
  assert.equal(hit48291.firstPosition1Based, 59_652);

  // Genuine non-matches inside the first 100,000 decimal digits
  const miss777777 = searchPiWithinScope(PI_DECIMAL_DIGITS, '777777', PI_DIGITS_COUNT);
  assert.equal(miss777777.isValid, true);
  assert.equal(miss777777.found, false);
  assert.equal(miss777777.firstPosition1Based, null);
  assert.equal(miss777777.allMatchIndices.length, 0);

  const missDate8 = searchPiWithinScope(PI_DECIMAL_DIGITS, '20001231', PI_DIGITS_COUNT);
  assert.equal(missDate8.isValid, true);
  assert.equal(missDate8.found, false);
});

test('Scoped local search expansion uncovers 800102 when expanding from 25,000 to 50,000', () => {
  const narrow = searchPiWithinScope(PI_DECIMAL_DIGITS, '800102', 25_000);
  assert.equal(narrow.found, false);
  assert.equal(narrow.searchedDigitsCount, 25_000);
  assert.equal(narrow.hasMoreLocalData, true);
  assert.equal(narrow.nextLargerScope, 50_000);

  const wider = searchPiWithinScope(PI_DECIMAL_DIGITS, '800102', 50_000);
  assert.equal(wider.found, true);
  assert.equal(wider.firstPosition1Based, 28_180);
  assert.equal(wider.hasMoreLocalData, true);
  assert.equal(wider.nextLargerScope, 100_000);

  assert.equal(getNextPiSearchScope(10_000, 100_000), 25_000);
  assert.equal(getNextPiSearchScope(100_000, 100_000), null);
});

test('searchPiWithinScope handles Persian/Arabic-Indic numerals and invalid inputs safely', () => {
  const persianHit = searchPiWithinScope(PI_DECIMAL_DIGITS, '۸۰۰۱۰۲', 100_000);
  assert.equal(persianHit.isValid, true);
  assert.equal(persianHit.query, '800102');
  assert.equal(persianHit.firstPosition1Based, 28_180);

  const arabicIndicHit = searchPiWithinScope(PI_DECIMAL_DIGITS, '١٤١٥', 100_000);
  assert.equal(arabicIndicHit.isValid, true);
  assert.equal(arabicIndicHit.query, '1415');
  assert.equal(arabicIndicHit.firstPosition1Based, 1);

  assert.equal(searchPiWithinScope(PI_DECIMAL_DIGITS, '   ', 100_000).isValid, false);
  assert.equal(searchPiWithinScope(PI_DECIMAL_DIGITS, '12ab34', 100_000).isValid, false);
  assert.equal(searchPiWithinScope(PI_DECIMAL_DIGITS, '1'.repeat(25), 100_000).isValid, false);
});

test('getPiMatchContextSlice returns bounded exact slices and suggestShorterPrefix trims safely', () => {
  const atStart = getPiMatchContextSlice(PI_DECIMAL_DIGITS, 0, 4, 12, 100_000);
  assert.equal(atStart.prefixEllipsis, false);
  assert.equal(atStart.suffixEllipsis, true);
  assert.equal(atStart.before, '');
  assert.equal(atStart.match, '1415');
  assert.equal(atStart.after.length, 12);

  const mid = getPiMatchContextSlice(PI_DECIMAL_DIGITS, 28_179, 6, 36, 100_000);
  assert.equal(mid.match, '800102');
  assert.equal(mid.matchStartPosition1Based, 28_180);
  assert.equal(
    mid.before + mid.match + mid.after,
    PI_DECIMAL_DIGITS.slice(mid.startPosition1Based - 1, mid.endPosition1Based)
  );

  assert.equal(suggestShorterPrefix('777777'), '77777');
  assert.equal(suggestShorterPrefix('۷۷۷'), '77');
  assert.equal(suggestShorterPrefix('7'), null);
  assert.equal(suggestShorterPrefix('abc'), null);

  assert.equal(generateSeededPiCandidate('PI2026', 1), generateSeededPiCandidate('PI2026', 1));
  assert.match(generateSeededPiCandidate('PI2026', 2), /^[0-9]{5}$/);
});

test('runPairedMultiPatternSimulation is deterministic and monotonic on paired trials', () => {
  const candidates = buildCh6MultipleSearchCandidates('PI2026');
  assert.equal(candidates.length, 8);

  const single = runPairedMultiPatternSimulation({
    seed: 'PI2026',
    baseline: candidates[0],
    activePatterns: [candidates[0]],
    sequenceLength: 300,
    simulationTrials: 120,
    runNumber: 1,
  });

  const multi = runPairedMultiPatternSimulation({
    seed: 'PI2026',
    baseline: candidates[0],
    activePatterns: candidates,
    sequenceLength: 300,
    simulationTrials: 120,
    runNumber: 1,
  });

  const multiRepeat = runPairedMultiPatternSimulation({
    seed: 'PI2026',
    baseline: candidates[0],
    activePatterns: candidates,
    sequenceLength: 300,
    simulationTrials: 120,
    runNumber: 1,
  });

  // Identical paired baseline across single and multi sets
  assert.equal(single.baselineHitTrials, multi.baselineHitTrials);
  assert.equal(single.sequence, multi.sequence);
  assert.equal(single.anyActiveHitTrials, single.baselineHitTrials);
  // Adding extra candidate patterns can never reduce hits on identical trial strings
  assert.ok(multi.anyActiveHitTrials >= single.anyActiveHitTrials);
  assert.deepEqual(multi, multiRepeat);

  // Every match index in the preview sample must point to the exact substring
  for (const hit of multi.activeHits) {
    for (const idx of hit.matchIndices) {
      assert.equal(multi.sequence.slice(idx, idx + hit.pattern.length), hit.pattern);
    }
  }
});

test('scanRecognizablePatterns verifies every discovered match against the source digits', () => {
  const allCats: RecognizableCategoryId[] = [
    'repeats',
    'ascending',
    'descending',
    'repeated-block',
    'year-fragment',
  ];
  const synthetic = '99997012345829876304848621384622024';
  const synthScan = scanRecognizablePatterns(synthetic, allCats);
  assert.ok(synthScan.matches.some((m) => m.category === 'repeats' && m.text === '9999'));
  assert.ok(synthScan.matches.some((m) => m.category === 'ascending' && m.text === '012345'));
  assert.ok(synthScan.matches.some((m) => m.category === 'descending' && m.text === '9876'));
  assert.ok(synthScan.matches.some((m) => m.category === 'repeated-block' && m.text === '4848'));
  assert.ok(synthScan.matches.some((m) => m.category === 'year-fragment' && m.text === '1384'));
  assert.ok(synthScan.matches.some((m) => m.category === 'year-fragment' && m.text === '2024'));

  const stream = generateDeterministicDigitStreamPrefix({
    seed: 'PI2026',
    streamName: 'ch6-surprise-factory-v1:run=1',
    length: 2000,
  });
  const scanA = scanRecognizablePatterns(stream, allCats);
  const scanB = scanRecognizablePatterns(stream, allCats);
  assert.deepEqual(scanA, scanB);
  assert.ok(scanA.totalMatches > 0);
  assert.equal(scanA.examinedDigits, 2000);

  for (const match of scanA.matches) {
    assert.equal(
      stream.slice(match.startIndex0Based, match.startIndex0Based + match.text.length),
      match.text
    );
    assert.equal(match.position1Based, match.startIndex0Based + 1);
  }

  const emptyScan = scanRecognizablePatterns(stream, []);
  assert.equal(emptyScan.totalMatches, 0);
  assert.equal(emptyScan.matches.length, 0);
});

test('Single-pass searchPiWithinScope matches searchPiDigits contract and caps sample indices at 50', () => {
  const scoped = searchPiWithinScope(PI_DECIMAL_DIGITS, '14', 10_000, 8);
  const direct = searchPiDigits(PI_DECIMAL_DIGITS.slice(0, 10_000), '14', 8);

  assert.equal(scoped.found, direct.found);
  assert.equal(scoped.firstPosition1Based, direct.firstPosition1Based);
  assert.equal(scoped.totalOccurrences, direct.totalOccurrences);
  assert.equal(scoped.allMatchIndices.length, scoped.totalOccurrences);
  assert.equal(scoped.sampleMatchIndices0Based.length, 50);
  assert.deepEqual(scoped.sampleMatchIndices0Based, direct.sampleMatchIndices0Based);
  assert.deepEqual(scoped.context, direct.context);
});

test('describePiSearchOutcome always cites finite examined scope and avoids false non-existence claims', () => {
  const found = searchPiWithinScope(PI_DECIMAL_DIGITS, '800102', 50_000);
  const foundCopy = describePiSearchOutcome(found);
  assert.equal(foundCopy.tone, 'correct');
  assert.ok(foundCopy.scopeCaption.includes('۵۰٬۰۰۰'));
  assert.ok(foundCopy.headline.includes('۲۸٬۱۸۰'));
  assert.ok(foundCopy.detail.includes('۵۰٬۰۰۰'));

  const partialMiss = searchPiWithinScope(PI_DECIMAL_DIGITS, '800102', 25_000);
  const partialMissCopy = describePiSearchOutcome(partialMiss);
  assert.equal(partialMissCopy.tone, 'discovery');
  assert.ok(partialMissCopy.headline.includes('۲۵٬۰۰۰'));
  assert.ok(partialMissCopy.detail.includes('نمی‌توان گفت اصلاً وجود ندارد'));
  assert.ok(partialMissCopy.honestyNote.includes('۵۰٬۰۰۰'));

  const fullMiss = searchPiWithinScope(PI_DECIMAL_DIGITS, '777777', 100_000);
  const fullMissCopy = describePiSearchOutcome(fullMiss);
  assert.equal(fullMissCopy.tone, 'discovery');
  assert.ok(fullMissCopy.headline.includes('۱۰۰٬۰۰۰'));
  assert.ok(fullMissCopy.detail.includes('نمی‌توان گفت اصلاً وجود ندارد'));
  assert.ok(fullMissCopy.honestyNote.includes('حدسی نمی‌زنیم'));

  const invalid = searchPiWithinScope(PI_DECIMAL_DIGITS, '12ab', 100_000);
  const invalidCopy = describePiSearchOutcome(invalid);
  assert.equal(invalidCopy.tone, 'caution');
  assert.ok(invalidCopy.detail.includes('۰ تا ۹'));
});

test('CH5_PI_SEARCH_PRESETS verifies 12345 hit and genuine 100k non-matches for 777777 and post-decimal 314159', () => {
  assert.deepEqual(
    CH5_PI_SEARCH_PRESETS.map((p) => p.query),
    ['12345', '777777', '314159']
  );

  const hit12345 = searchPiWithinScope(PI_DECIMAL_DIGITS, '12345', 100_000);
  assert.equal(hit12345.found, true);
  assert.equal(hit12345.firstPosition1Based, 49_702);
  assert.equal(hit12345.totalOccurrences, 1);

  const miss777777 = searchPiWithinScope(PI_DECIMAL_DIGITS, '777777', 100_000);
  assert.equal(miss777777.found, false);

  // Leading "3." is excluded from post-decimal digits "14159...", so 314159 does not appear in first 100k post-decimal digits
  const miss314159 = searchPiWithinScope(PI_DECIMAL_DIGITS, '314159', 100_000);
  assert.equal(miss314159.found, false);
});

test('comparePatternInRandomAndPi evaluates identical scope & candidate positions deterministically', () => {
  const cmpA = comparePatternInRandomAndPi({
    seed: 'PI2026',
    piDigits: PI_DECIMAL_DIGITS,
    rawQuery: '۱۲۳۴۵',
    scope: 100_000,
    runNumber: 1,
  });
  const cmpB = comparePatternInRandomAndPi({
    seed: 'PI2026',
    piDigits: PI_DECIMAL_DIGITS,
    rawQuery: '12345',
    scope: 100_000,
    runNumber: 1,
  });
  assert.deepEqual(cmpA, cmpB);
  assert.equal(cmpA.isValid, true);
  assert.equal(cmpA.query, '12345');
  assert.equal(cmpA.randomArm.examinedDigits, 100_000);
  assert.equal(cmpA.piArm.examinedDigits, 100_000);
  assert.equal(cmpA.randomArm.candidatePositions, 99_996);
  assert.equal(cmpA.piArm.candidatePositions, 99_996);
  assert.equal(cmpA.piArm.firstPosition1Based, 49_702);

  // Changing random runNumber changes only the random arm, never Pi
  const cmpRun2 = comparePatternInRandomAndPi({
    seed: 'PI2026',
    piDigits: PI_DECIMAL_DIGITS,
    rawQuery: '12345',
    scope: 100_000,
    runNumber: 2,
  });
  assert.equal(cmpRun2.piArm.firstPosition1Based, cmpA.piArm.firstPosition1Based);
  assert.notEqual(cmpRun2.randomArm.digits.slice(0, 40), cmpA.randomArm.digits.slice(0, 40));

  const invalid = comparePatternInRandomAndPi({
    seed: 'PI2026',
    piDigits: PI_DECIMAL_DIGITS,
    rawQuery: 'abc',
    scope: 10_000,
  });
  assert.equal(invalid.isValid, false);
});

test('buildRepeatingDigitSequence, buildNonNormalIrrationalDigits, and computeDigitFrequencySummary enforce exact counts', () => {
  const rep = buildRepeatingDigitSequence('142857', 60);
  assert.equal(rep.length, 60);
  const repFreq = computeDigitFrequencySummary(rep);
  assert.equal(repFreq.totalDigits, 60);
  // Digits 0, 3, 6, 9 never appear in repeating 142857
  assert.equal(repFreq.buckets[0].count, 0);
  assert.equal(repFreq.buckets[3].count, 0);
  assert.equal(repFreq.buckets[6].count, 0);
  assert.equal(repFreq.buckets[9].count, 0);
  assert.equal(repFreq.buckets[1].count, 10);

  const nonNormal = buildNonNormalIrrationalDigits(250);
  assert.equal(nonNormal.length, 250);
  assert.ok(nonNormal.startsWith('101001000100001'));
  // Only 0 and 1 ever appear
  assert.equal(/^[01]+$/.test(nonNormal), true);

  const piFreq = computeDigitFrequencySummary(PI_DECIMAL_DIGITS);
  assert.equal(piFreq.totalDigits, 100_000);
  assert.deepEqual(
    piFreq.buckets.map((b) => b.count),
    [9999, 10137, 9908, 10025, 9971, 10026, 10029, 10025, 9978, 9902]
  );
  assert.ok(piFreq.maxDeviationFromTenPct < 0.25);

  assert.equal(CH5_KNOWLEDGE_STATEMENTS.length, 5);
  assert.equal(CH5_KNOWLEDGE_STATEMENTS.filter((s) => s.isTrue).length, 2);
});

test('Phase 5: encodeLatinTextToDigits enforces fixed 00-39 codebook and rejects Persian/unsupported chars explicitly', () => {
  assert.equal(CH6_LATIN_CODEBOOK.length, 40);
  const noEnc = encodeLatinTextToDigits('no');
  assert.equal(noEnc.isValid, true);
  assert.equal(noEnc.normalizedText, 'NO');
  assert.equal(noEnc.digitString, '1415');
  assert.equal(noEnc.digitLength, 4);

  const sentenceEnc = encodeLatinTextToDigits('We are, one?');
  assert.equal(sentenceEnc.isValid, true);
  assert.equal(sentenceEnc.digitString, '230500011805380015140539');
  assert.equal(sentenceEnc.digitLength, 24);

  // Explicit rejection of Persian text without silently stripping letters
  const persianEnc = encodeLatinTextToDigits('سلام');
  assert.equal(persianEnc.isValid, false);
  assert.equal(persianEnc.hasPersianOrArabic, true);
  assert.ok(persianEnc.error?.includes('فارسی'));

  // Explicit rejection of unsupported symbols
  const symEnc = encodeLatinTextToDigits('HI!');
  assert.equal(symEnc.isValid, false);
  assert.deepEqual(symEnc.unsupportedChars, ['!']);
});

test('Phase 5: sentence words vs continuous sentence and conversation order checks against real 100k Pi digits', () => {
  const sentCmp = compareSentenceWordsVsWhole(PI_DECIMAL_DIGITS, 'WE ARE ONE', 100_000);
  assert.equal(sentCmp.sentenceEncoding.isValid, true);
  assert.equal(sentCmp.allWordsFoundIndividually, true);
  assert.equal(sentCmp.wordResults[0].search.firstPosition1Based, 2_467);
  assert.equal(sentCmp.wordResults[1].search.firstPosition1Based, 47_823);
  assert.equal(sentCmp.wordResults[2].search.firstPosition1Based, 53_239);
  assert.equal(sentCmp.wholeSearch?.found, false);

  const conv1 = inspectConversationInPi(
    PI_DECIMAL_DIGITS,
    CH6_CONVERSATION_PRESETS[0].turns,
    100_000
  );
  assert.equal(conv1.allTurnsFoundIndividually, true);
  assert.equal(conv1.individualHitsInOrder, false); // OK (393) appears before HI (3008)
  assert.equal(conv1.joinedDialogue, 'HI. OK. GO');
  assert.equal(conv1.joinedSearch?.found, false);

  const conv2 = inspectConversationInPi(
    PI_DECIMAL_DIGITS,
    CH6_CONVERSATION_PRESETS[1].turns,
    100_000
  );
  assert.equal(conv2.allTurnsFoundIndividually, true);
  assert.equal(conv2.individualHitsInOrder, true); // NO (1), WHY (825), WIN (76308)
  assert.equal(conv2.joinedSearch?.found, false);
});

test('Phase 5: book-scale estimator and 6 final statements enforce scientific limits', () => {
  const shortEst = estimateBookScaleMetrics(500, 100_000);
  assert.equal(shortEst.encodedDigits, 6_000);
  assert.equal(shortEst.exceedsLocalDataset, false);

  const bookEst = estimateBookScaleMetrics(50_000, 100_000);
  assert.equal(bookEst.estimatedCharacters, 300_000);
  assert.equal(bookEst.encodedDigits, 600_000);
  assert.equal(bookEst.exceedsLocalDataset, true);

  assert.equal(CH6_FINAL_STATEMENTS.length, 6);
  assert.deepEqual(
    CH6_FINAL_STATEMENTS.map((s) => s.isTrue),
    [false, false, true, false, true, true]
  );

  // Book estimator explicitly records assumptions and possible start positions
  assert.equal(shortEst.charsPerWordAssumption, 6);
  assert.equal(shortEst.digitsPerCharAssumption, 2);
  assert.equal(shortEst.possibleStartPositions, 100_000 - 6_000 + 1);
  assert.equal(shortEst.isUniformIidApproximation, true);
  assert.equal(bookEst.possibleStartPositions, 0);
});

test('Phase 1: post-hoc NO example is separated from seeded English word pool and presets are labeled', () => {
  assert.ok(PI_PATTERN_PRESETS[0].label.includes('ازپیش‌تعیین‌شده'));
  assert.equal(CH6_POST_HOC_EXAMPLE.word, 'NO');
  assert.equal(CH6_POST_HOC_EXAMPLE.digits, '1415');
  assert.equal(CH6_POST_HOC_EXAMPLE.firstPosition1Based, 1);
  assert.ok(CH6_POST_HOC_EXAMPLE.labelFa.includes('سوگیری انتخاب'));
  assert.equal(CH6_ENGLISH_WORD_POOL.includes('NO' as never), false);

  const w1a = pickSeededEnglishWord({ seed: 'PI2026', runNumber: 1 });
  const w1b = pickSeededEnglishWord({ seed: 'PI2026', runNumber: 1 });
  assert.equal(w1a, w1b);
  assert.ok((CH6_ENGLISH_WORD_POOL as readonly string[]).includes(w1a));

  const wExcluded = pickSeededEnglishWord({
    seed: 'PI2026',
    runNumber: 1,
    excludeWord: w1a,
  });
  assert.notEqual(wExcluded, w1a);
});


