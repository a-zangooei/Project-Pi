import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, HelpCircle, RotateCcw, Search, Shuffle } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import type { SceneComponentProps } from '../../../experience/types';
import {
  CH6_POST_HOC_EXAMPLE,
  encodeLatinTextToDigits,
  PI_SEARCH_SCOPES,
  pickSeededEnglishWord,
  searchPiWithinScope,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  CenteredDigitRibbon,
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  SceneContinue,
  ScientificBoundaryNote,
} from '../../stage';

interface Ch6WordState {
  text: string;
  searchedText: string | null;
  scope: number;
  randomRoll: number;
}

const WORD_PRESETS: readonly { text: string; hint: string }[] = [
  { text: 'PI', hint: '۱۶۰۹ (ازپیش‌تعیین‌شده)' },
  { text: 'HI', hint: '۰۸۰۹ (ازپیش‌تعیین‌شده)' },
  { text: 'ONE', hint: 'کلمه سه‌حرفی' },
  { text: 'LOVE', hint: 'چالش ۸ رقمی' },
];

const Ch6HiddenWordScene: React.FC<SceneComponentProps<Ch6WordState>> = ({
  sceneMeta,
  experiment,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const { digits, isLoading, error, retry } = usePiDigits({ enabled: true });

  const savedText = sceneState?.text ?? 'HI';
  const searchedText = sceneState?.searchedText ?? null;
  const activeScope = sceneState?.scope ?? 100_000;
  const randomRoll = sceneState?.randomRoll ?? 0;

  const [draftText, setDraftText] = useState(savedText);

  useEffect(() => {
    setDraftText(savedText);
  }, [savedText]);

  const previewEncoding = useMemo(() => encodeLatinTextToDigits(draftText, 24), [draftText]);
  const activeEncoding = useMemo(
    () => (searchedText ? encodeLatinTextToDigits(searchedText, 24) : null),
    [searchedText]
  );

  const searchResult = useMemo(() => {
    if (!digits || !activeEncoding || !activeEncoding.isValid) return null;
    return searchPiWithinScope(digits, activeEncoding.digitString, activeScope, 16);
  }, [activeEncoding, activeScope, digits]);

  const hasValidCompletedSearch = Boolean(
    searchedText && activeEncoding?.isValid && searchResult && !isLoading
  );

  useEffect(() => {
    if (hasValidCompletedSearch && !isCompleted) {
      markCompleted();
    }
  }, [hasValidCompletedSearch, isCompleted, markCompleted]);

  const triggerSearch = (
    textToRun: string,
    scopeToUse = activeScope,
    nextRoll = randomRoll
  ) => {
    setDraftText(textToRun);
    setSceneState({
      text: textToRun,
      searchedText: textToRun,
      scope: scopeToUse,
      randomRoll: nextRoll,
    });
  };

  const handlePickSeededWord = () => {
    const nextRoll = randomRoll + 1;
    const word = pickSeededEnglishWord({
      seed: experiment.seed,
      runNumber: nextRoll,
    });
    triggerSearch(word, activeScope, nextRoll);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSearch(draftText, activeScope);
  };

  return (
    <div data-testid="scene-ch6-hidden-word" className="space-y-6">
      <NarrativePrompt
        eyebrow="فصل ۶ · پیام کوتاه در π"
        title="آیا کلمهٔ من در π پیدا می‌شود؟"
        lead="حالا از همان جدول ثابتِ ۰ تا ۳۹ استفاده می‌کنیم: اول ببین کلمه‌ات دقیقاً چه رشته‌ای از ارقام می‌شود، بعد خودت جستجو را در ارقام واقعی π اجرا کن."
      />

      <section
        aria-label="تبدیل کلمه به کد عددی و جستجوی واقعی در پی"
        className="rounded-2xl stage-surface p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap gap-2">
          {WORD_PRESETS.map((preset) => {
            const active = draftText.trim().toUpperCase() === preset.text;
            return (
              <button
                key={preset.text}
                type="button"
                data-testid={`ch6-word-preset-${preset.text}`}
                aria-pressed={active}
                onClick={() => triggerSearch(preset.text)}
                className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[44px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="block font-mono text-xs sm:text-sm font-bold text-[#F4F1EA]">
                  {preset.text}
                </span>
                <span className="block text-[11px] text-[#939CAD]">{preset.hint}</span>
              </button>
            );
          })}

          <button
            type="button"
            data-testid="ch6-word-seeded-random"
            onClick={handlePickSeededWord}
            className="rounded-xl border border-dashed border-sky-400/60 bg-sky-500/10 px-3 py-2 text-right transition-colors hover:bg-sky-500/20 min-h-[44px]"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200">
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>کلمهٔ تصادفی از Seed</span>
            </span>
            <span className="block text-[11px] text-[#939CAD]">انتخاب بی‌طرف از فهرست</span>
          </button>

          <button
            type="button"
            data-testid={`ch6-word-preset-${CH6_POST_HOC_EXAMPLE.text}`}
            aria-pressed={draftText.trim().toUpperCase() === CH6_POST_HOC_EXAMPLE.text}
            onClick={() => triggerSearch(CH6_POST_HOC_EXAMPLE.text)}
            className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[44px] ${
              draftText.trim().toUpperCase() === CH6_POST_HOC_EXAMPLE.text
                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                : 'border-amber-500/35 bg-amber-500/5 text-[#C7CDD8] hover:border-amber-400/70'
            }`}
          >
            <span dir="ltr" className="block font-mono text-xs sm:text-sm font-bold text-amber-300">
              {CH6_POST_HOC_EXAMPLE.text}
            </span>
            <span className="block text-[11px] text-amber-200/80">
              {CH6_POST_HOC_EXAMPLE.label}
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="ch6-word-input" className="block text-xs text-[#939CAD]">
            یک کلمه یا عبارت کوتاه انگلیسی (حداکثر ۲۴ نویسه، فقط A–Z، فاصله، 0–9 و . , ?):
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="ch6-word-input"
              type="text"
              dir="ltr"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="e.g. HI or PI"
              className="flex-1 rounded-xl border border-slate-700 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 focus:border-sky-400 focus:outline-none min-h-[46px]"
            />
            <button
              type="submit"
              data-testid="ch6-word-search-submit"
              disabled={!previewEncoding.isValid}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors min-h-[46px] shrink-0 whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>جستجو در ارقام π</span>
            </button>
          </div>
        </form>

        {/* Step 1-3: Transparent pre-search conversion inspection */}
        <div
          data-testid="ch6-word-preview-conversion"
          className="rounded-xl stage-well p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
            <span>پیش‌نمایش تبدیل قبل از جستجو:</span>
            {previewEncoding.isValid && (
              <span className="tabular-nums">
                طول رشته: <strong className="text-[#F4F1EA]">{formatFaNumber(previewEncoding.digitLength)} رقم</strong>
              </span>
            )}
          </div>

          {!previewEncoding.isValid ? (
            <div role="alert" className="flex items-start gap-2 text-xs sm:text-sm text-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{previewEncoding.error}</span>
            </div>
          ) : (
            <div className="space-y-2">
              <div dir="ltr" className="flex flex-wrap gap-1.5">
                {previewEncoding.tokens.map((tok, idx) => (
                  <span
                    key={`${tok.char}-${idx}`}
                    className="rounded border border-slate-700 bg-[#0A0E17] px-2 py-1 font-mono text-xs"
                  >
                    <span className="text-[#C7CDD8]">{tok.displayChar}</span>
                    <span className="text-slate-500 mx-1">→</span>
                    <strong className="text-amber-300">{tok.code}</strong>
                  </span>
                ))}
              </div>
              <p className="text-xs text-[#C7CDD8]">
                رشتهٔ عددی نهایی:{' '}
                <strong dir="ltr" className="font-mono text-sky-300 tracking-[0.14em] break-all">
                  {previewEncoding.digitString}
                </strong>
              </p>
            </div>
          )}
        </div>

        {/* Scope selection */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#939CAD]">محدوده بررسی:</span>
          {PI_SEARCH_SCOPES.map((presetScope) => {
            const active = activeScope === presetScope;
            return (
              <button
                key={presetScope}
                type="button"
                onClick={() => triggerSearch(draftText, presetScope)}
                aria-pressed={active}
                className={`rounded-lg border px-2.5 py-1.5 text-xs tabular-nums transition-colors min-h-[38px] ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-sky-200 font-semibold'
                    : 'border-slate-800 bg-[#0A0E17] text-[#939CAD] hover:text-[#F4F1EA]'
                }`}
              >
                {formatFaNumber(presetScope)} رقم
              </button>
            );
          })}
        </div>

        {/* Loading / Error */}
        {isLoading && (
          <div className="rounded-xl stage-well p-4 text-xs text-[#939CAD]">
            در حال بارگذاری ارقام عدد π…
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-xs text-rose-200 flex justify-between items-center">
            <span>{error}</span>
            <button type="button" onClick={retry} className="rounded bg-rose-400 px-3 py-1 font-semibold text-slate-950">
              <RotateCcw className="h-3.5 w-3.5 inline mr-1" /> تلاش دوباره
            </button>
          </div>
        )}

        {/* Verified Search Result */}
        {searchResult && activeEncoding?.isValid && !isLoading && (
          <div
            data-testid="ch6-word-search-result"
            className="rounded-xl border border-slate-800 bg-[#0A0E17] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  searchResult.found ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {searchResult.found ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>
                      کلمهٔ «<span dir="ltr" className="font-mono">{activeEncoding.normalizedText}</span>» در جایگاه{' '}
                      {formatFaNumber(searchResult.firstPosition1Based ?? 0)} پیدا شد!
                    </span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    <span>
                      کلمهٔ «<span dir="ltr" className="font-mono">{activeEncoding.normalizedText}</span>» در{' '}
                      {formatFaNumber(searchResult.searchedDigitsCount)} رقم اول پیدا نشد.
                    </span>
                  </>
                )}
              </span>
              <span className="text-xs text-[#939CAD] tabular-nums">
                محدوده: {formatFaNumber(searchResult.searchedDigitsCount)} رقم
              </span>
            </div>

            {searchResult.found && digits && searchResult.firstIndex0Based !== null ? (
              <div className="space-y-2.5">
                <CenteredDigitRibbon
                  digits={digits}
                  highlightStart={searchResult.firstIndex0Based}
                  highlightLength={activeEncoding.digitLength}
                  showPiIntegerPrefix={searchResult.firstIndex0Based === 0}
                  reducedMotion={reducedMotion}
                />
                <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
                  بله، کد عددیِ{' '}
                  <span dir="ltr" className="font-mono text-amber-300">{activeEncoding.digitString}</span>{' '}
                  واقعاً اینجا قرار دارد — اما این نتیجه به معنای وجود یک «پیام عمدی» برای ما نیست؛ هر رشتهٔ ۴ یا ۶ رقمی در صد هزار رقمِ تصادفی‌نما شانسِ بالایی برای دیده شدن دارد.
                </p>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
                این رشتهٔ {formatFaNumber(activeEncoding.digitLength)} رقمی در محدودهٔ{' '}
                {formatFaNumber(searchResult.searchedDigitsCount)} رقم موجود پیدا نشد. توجه کن هر حرف انگلیسی{' '}
                <strong>۲ رقم</strong> اضافه می‌کند؛ پس با بیشتر شدن طول کلمه، انتظار پیدا شدن در یک برش کوچک به‌سرعت سخت می‌شود.
              </p>
            )}
          </div>
        )}
      </section>

      <ProgressiveReveal show={hasValidCompletedSearch} reducedMotion={reducedMotion} className="space-y-4">
        <DiscoveryHighlight tone="discovery" title="یک کلمهٔ کوتاه هنوز خیلی کوچک است">
          <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            کلمه‌های ۲ یا ۳ حرفی مثل <span dir="ltr" className="font-mono text-amber-300">HI</span>،{' '}
            <span dir="ltr" className="font-mono text-amber-300">PI</span> یا{' '}
            <span dir="ltr" className="font-mono text-amber-300">ONE</span> رشته‌های ۴ تا ۶ رقمی می‌سازند. اما یک جمله چطور؟
          </p>
        </DiscoveryHighlight>

        <ScientificBoundaryNote title="مرز نتیجهٔ کلمهٔ کوتاه و سوگیری انتخاب">
          یافتن یک کلمه با کد ۴ تا ۶ رقمی در ۱۰۰٬۰۰۰ رقم نتیجهٔ طبیعیِ اندازهٔ کوتاه آن است و هیچ اثباتی برای «پیامِ پنهان» یا «نرمال‌بودن π» محسوب نمی‌شود.{' '}
          {activeEncoding?.normalizedText === CH6_POST_HOC_EXAMPLE.text && (
            <span>
              دربارهٔ <span dir="ltr" className="font-mono text-amber-300">NO</span> ({CH6_POST_HOC_EXAMPLE.digits}):{' '}
              {CH6_POST_HOC_EXAMPLE.warningFa}
            </span>
          )}
        </ScientificBoundaryNote>

        <OptionalDeepDive label="چرا کلمه «NO» مثال «انتخاب پس از مشاهده» (سوگیری انتخاب) است؟">
          <p>
            {CH6_POST_HOC_EXAMPLE.warningFa} به‌عبارت دیگر، چون ما می‌دانستیم ۴ رقم اول بعد از ممیز عدد پی <span dir="ltr" className="font-mono">1415</span> است، با قرار دادن <span dir="ltr" className="font-mono">N=14</span> و <span dir="ltr" className="font-mono">O=15</span> کلمهٔ «NO» درست روی خط اول نشست — نه به دلیل طراحی قبلی یا پیام پنهان.
          </p>
        </OptionalDeepDive>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: یک جمله کامل چطور؟'}
          onContinue={() => goNext()}
        />
      </ProgressiveReveal>

      {goPrev && (
        <div>
          <button
            type="button"
            onClick={goPrev}
            className="text-xs sm:text-sm text-[#C7CDD8] hover:text-[#F4F1EA] min-h-[40px]"
          >
            ← قبلی: از عدد به کلمه
          </button>
        </div>
      )}
    </div>
  );
};

export default Ch6HiddenWordScene;
