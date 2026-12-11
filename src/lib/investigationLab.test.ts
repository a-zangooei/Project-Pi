import test from 'node:test';
import assert from 'node:assert/strict';

import { PI_DECIMAL_DIGITS, PI_DIGITS_COUNT } from '../data/piDigits';
import { generateDeterministicDigitStreamPrefix } from './infinityLab';
import { searchPiDigits } from './piSearch';
import {
  buildCh6MultipleSearchCandidates,
  describePiSearchOutcome,
  generateSeededPiCandidate,
  getNextPiSearchScope,
  getPiMatchContextSlice,
  PI_OPENING_DIGITS,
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
