import React, { useEffect, useId, useMemo, useState } from 'react';
import { AlertCircle, Check, HelpCircle, Info, RotateCcw, Shuffle } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import {
  evaluateTextForPiLab,
  FINAL_LAB_MAX_PI_SEARCH_CHARS,
  FINAL_LAB_MAX_TEXT_CHARS,
  FINAL_LAB_TEXT_PRESETS,
  type FinalLabSessionSnapshots,
} from '../../../lib/finalLab';
import {
  CH6_LATIN_CODEBOOK,
  CH6_POST_HOC_EXAMPLE,
  DEFAULT_PI_SEARCH_SCOPE,
  describePiSearchOutcome,
  PI_SEARCH_SCOPES,
  pickSeededEnglishWord,
} from '../../../lib/investigationLab';
import { DEFAULT_SEED } from '../../../lib/prng';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  OptionalDeepDive,
  ScientificBoundaryNote,
} from '../../stage';

interface TextToPiExperimentProps {
  seed?: string;
  reducedMotion: boolean;
  onSnapshot: (snapshot: NonNullable<FinalLabSessionSnapshots['textToPi']>) => void;
}

export const TextToPiExperiment: React.FC<TextToPiExperimentProps> = ({
  seed = DEFAULT_SEED,
  reducedMotion,
  onSnapshot,
}) => {
  const inputId = useId();
  const initialSeededWord = useMemo(
    () => pickSeededEnglishWord({ seed, runNumber: 1 }),
    [seed]
  );
  const [rawText, setRawText] = useState(initialSeededWord);
  const [wordRoll, setWordRoll] = useState(1);
  const [scope, setScope] = useState<number>(DEFAULT_PI_SEARCH_SCOPE);

  const { digits, isLoading, error, retry } = usePiDigits({ enabled: true });

  const evaluation = useMemo(
    () => evaluateTextForPiLab(rawText, digits, scope),
    [rawText, digits, scope]
  );

  const outcome = useMemo(
    () => (evaluation.searchResult ? describePiSearchOutcome(evaluation.searchResult) : null),
    [evaluation.searchResult]
  );

  const encValid = evaluation.encoding.isValid;
  const encNormalized = evaluation.encoding.normalizedText;
  const encDigitLength = evaluation.encoding.digitLength;
  const searched = Boolean(evaluation.canSearchInPi && evaluation.searchResult);
  const found = Boolean(evaluation.searchResult?.found);
  const firstPos = evaluation.searchResult?.firstPosition1Based ?? null;

  useEffect(() => {
    if (!encValid) return;
    onSnapshot({
      normalizedText: encNormalized,
      digitLength: encDigitLength,
      searched,
      found,
      firstPosition1Based: firstPos,
      scope,
    });
  }, [encValid, encNormalized, encDigitLength, searched, found, firstPos, scope, onSnapshot]);

  const handleReset = () => {
    setWordRoll(1);
    setRawText(pickSeededEnglishWord({ seed, runNumber: 1 }));
    setScope(DEFAULT_PI_SEARCH_SCOPE);
  };

  const handleRandomWord = () => {
    const nextRoll = wordRoll + 1;
    setWordRoll(nextRoll);
    setRawText(pickSeededEnglishWord({ seed, runNumber: nextRoll }));
  };

  return (
    <div
      data-testid="lab-exp-text-to-pi"
      className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA]">
            متن را به عدد تبدیل کن
          </h2>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            با همان جدول ثابت و دورقمی فصل ششم (۰۰ تا ۳۹)، متن انگلیسی کوتاهت را به رشتهٔ عددی تبدیل کن، طول آن را ببین و برای متن‌های کوتاه (تا {formatFaNumber(FINAL_LAB_MAX_PI_SEARCH_CHARS)} نویسه) در ۱۰۰٬۰۰۰ رقم π جست‌وجو کن.
          </p>
        </div>

        <button
          type="button"
          data-testid="lab-text-reset"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>شروع دوباره</span>
        </button>
      </div>

      {/* Presets + text input */}
      <div className="space-y-3 border-t border-slate-800/70 pt-5">
        <div className="flex flex-wrap gap-2">
          {FINAL_LAB_TEXT_PRESETS.map((preset) => {
            const active = rawText.trim().toUpperCase() === preset.text;
            return (
              <button
                key={preset.text}
                type="button"
                aria-pressed={active}
                onClick={() => setRawText(preset.text)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors min-h-[42px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                    : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                }`}
              >
                <span dir="ltr" className="font-mono font-bold">
                  {preset.text}
                </span>
                <span aria-hidden="true" className="mx-1.5 text-slate-600">
                  ·
                </span>
                <span className="text-[#939CAD]">{preset.hint}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleRandomWord}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-sky-400/60 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors min-h-[42px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>کلمهٔ تصادفی از Seed</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={inputId} className="block text-xs font-medium text-[#939CAD]">
            متن کوتاه انگلیسی (حداکثر {formatFaNumber(FINAL_LAB_MAX_TEXT_CHARS)} نویسه · مجاز: A–Z، فاصله، 0–9 و . , ?)
          </label>
          <input
            id={inputId}
            type="text"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            data-testid="lab-text-input"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. HI, PI, MATH"
            className="w-full rounded-xl border border-slate-700/90 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 text-left min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>
      </div>

      {/* Encoding Output */}
      {!evaluation.encoding.isValid ? (
        <div
          role="alert"
          data-testid="lab-text-error"
          className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100 leading-relaxed"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
          <span>{evaluation.encoding.error}</span>
        </div>
      ) : (
        <div className="space-y-5 border-t border-slate-800/70 pt-5">
          <div className="space-y-3" data-testid="lab-text-encoding-output">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
              <span>۱. نگاشت مستقیم با جدول ثابت فصل ششم</span>
              <span data-testid="lab-text-digit-length" className="tabular-nums text-[#C7CDD8]">
                {formatFaNumber(evaluation.encoding.tokens.length)} نویسه ←{' '}
                <strong className="text-[#F4F1EA]">
                  {formatFaNumber(evaluation.encoding.digitLength)} رقم
                </strong>
              </span>
            </div>

            <div dir="ltr" className="flex flex-wrap gap-1.5">
              {evaluation.encoding.tokens.map((tok, idx) => (
                <span
                  key={`${tok.char}-${idx}`}
                  className="rounded-md bg-[#070A12] px-2 py-1 font-mono text-xs tabular-nums"
                >
                  <span className="text-[#C7CDD8]">{tok.displayChar}</span>
                  <span className="text-slate-600 mx-1">→</span>
                  <strong className="text-amber-300">{tok.code}</strong>
                </span>
              ))}
            </div>

            <div className="rounded-xl bg-[#070A12] px-4 py-3 space-y-1">
              <span className="block text-xs text-[#939CAD]">رشتهٔ عددی نهایی:</span>
              <p
                dir="ltr"
                data-testid="lab-text-digit-string"
                className="font-mono text-sm sm:text-base font-semibold text-sky-300 tracking-[0.14em] break-all tabular-nums"
              >
                {evaluation.encoding.digitString}
              </p>
            </div>
          </div>

          {/* Step 2: Scoped Pi search (when within 24-digit local search limit) */}
          <div className="space-y-3 border-t border-slate-800/70 pt-5">
            {!evaluation.canSearchInPi ? (
              <div
                data-testid="lab-text-limit-note"
                className="flex items-start gap-2.5 rounded-xl bg-sky-500/8 border border-sky-400/35 px-4 py-3.5 text-sm text-[#C7CDD8] leading-relaxed"
              >
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
                <span>{evaluation.searchLimitNoteFa}</span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#939CAD]">
                    ۲. نتیجهٔ جست‌وجو در رقم‌های واقعی π
                  </span>
                  <div
                    role="group"
                    aria-label="محدوده جست‌وجوی متن کدگذاری‌شده در پی"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {PI_SEARCH_SCOPES.map((presetScope) => {
                      const active = scope === presetScope;
                      return (
                        <button
                          key={presetScope}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setScope(presetScope)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs tabular-nums transition-colors min-h-[38px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                            active
                              ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                              : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                          }`}
                        >
                          {formatFaNumber(presetScope)} رقم
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isLoading && !digits && (
                  <p role="status" className="text-xs sm:text-sm text-[#C7CDD8] py-3">
                    در حال بارگذاری ارقام واقعی عدد π…
                  </p>
                )}

                {error && !digits && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-100"
                  >
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={retry}
                      className="rounded-lg bg-rose-400 px-3 py-1.5 text-xs font-semibold text-slate-950 min-h-[40px]"
                    >
                      تلاش دوباره
                    </button>
                  </div>
                )}

                {digits && evaluation.searchResult && outcome && (
                  <div data-testid="lab-text-pi-result" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          evaluation.searchResult.found ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {evaluation.searchResult.found ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{outcome.headline}</span>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{outcome.headline}</span>
                          </>
                        )}
                      </span>
                      <span className="text-xs text-[#939CAD] tabular-nums">
                        محدوده: {formatFaNumber(evaluation.searchResult.scope)} رقم
                      </span>
                    </div>

                    {evaluation.searchResult.found &&
                      evaluation.searchResult.firstIndex0Based !== null && (
                        <CenteredDigitRibbon
                          digits={digits.slice(0, evaluation.searchResult.scope)}
                          highlightStart={evaluation.searchResult.firstIndex0Based}
                          highlightLength={evaluation.encoding.digitLength}
                          highlightTone="discovery"
                          showPiIntegerPrefix={evaluation.searchResult.firstIndex0Based === 0}
                          reducedMotion={reducedMotion}
                          testId="lab-text-pi-ribbon"
                        />
                      )}

                    <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
                      {outcome.detail}
                    </p>
                    {evaluation.encoding.normalizedText === CH6_POST_HOC_EXAMPLE.text && (
                      <p className="rounded-lg border border-amber-400/35 bg-amber-500/8 px-3 py-2 text-xs text-amber-200 leading-relaxed">
                        {CH6_POST_HOC_EXAMPLE.warningFa}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <OptionalDeepDive label="مشاهدهٔ جدول کامل کدگذاری فصل ششم (۰۰ تا ۳۹)">
        <div dir="ltr" className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-2 font-mono text-xs tabular-nums">
          {CH6_LATIN_CODEBOOK.map((entry) => (
            <div
              key={entry.code}
              className="flex items-center justify-between rounded bg-[#070A12] px-2 py-1 text-[#C7CDD8]"
            >
              <span>{entry.char === ' ' ? '␣' : entry.char}</span>
              <span className="text-amber-300">{entry.code}</span>
            </div>
          ))}
        </div>
      </OptionalDeepDive>

      <ScientificBoundaryNote title="قرارداد ثابت، نه پیام پنهان">
        کد عددی نتیجهٔ قرارداد دلخواهی است که ما پیش از جست‌وجو انتخاب کرده‌ایم. تغییر ندادن جدول برای متن‌های پشتیبانی‌نشده باعث می‌شود آزمایش صادقانه و قابل‌تکرار بماند؛ و متن‌های شما هرگز در پیوند صفحه ذخیره نمی‌شوند.
      </ScientificBoundaryNote>
    </div>
  );
};
