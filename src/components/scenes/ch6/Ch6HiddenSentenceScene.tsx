import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, HelpCircle, Search } from 'lucide-react';
import { usePiDigits } from '../../../data/usePiDigits';
import type { SceneComponentProps } from '../../../experience/types';
import { compareSentenceWordsVsWhole } from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  SceneContinue,
  ScientificBoundaryNote,
} from '../../stage';

interface Ch6SentenceState {
  sentence: string;
  tested: boolean;
}

const SENTENCE_PRESETS: readonly { text: string; faGloss: string }[] = [
  { text: 'WE ARE ONE', faGloss: 'هر سه کلمه جداگانه هستند' },
  { text: 'HI PI', faGloss: 'دو کلمهٔ دوتایی' },
  { text: 'I GO', faGloss: 'کوتاه‌ترین جملهٔ آزمایشی' },
];

const Ch6HiddenSentenceScene: React.FC<SceneComponentProps<Ch6SentenceState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const { digits, isLoading } = usePiDigits({ enabled: true });

  const activeSentence = sceneState?.sentence ?? 'WE ARE ONE';
  const tested = sceneState?.tested ?? true;
  const [draft, setDraft] = useState(activeSentence);

  useEffect(() => {
    setDraft(activeSentence);
  }, [activeSentence]);

  const comparison = useMemo(() => {
    if (!digits) return null;
    return compareSentenceWordsVsWhole(digits, activeSentence, 100_000);
  }, [activeSentence, digits]);

  useEffect(() => {
    if (tested && comparison?.sentenceEncoding.isValid && !isCompleted) {
      markCompleted();
    }
  }, [comparison, isCompleted, markCompleted, tested]);

  const runSentence = (nextSentence: string) => {
    setDraft(nextSentence);
    setSceneState({ sentence: nextSentence, tested: true });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSentence(draft);
  };

  return (
    <div data-testid="scene-ch6-hidden-sentence" className="space-y-6">
      <NarrativePrompt
        eyebrow="فصل ۶ · از کلمه به جمله"
        title="یک جملهٔ کامل چطور؟"
        lead="ممکن است کلمه‌های «من»، «تو» و «دوست» هر کدام در گوشه‌ای از ارقام π پیدا شوند؛ اما آیا این یعنی جملهٔ «من تو را دوست دارم» هم آنجاست؟ بیایید همین را با ارقام واقعی امتحان کنیم."
      />

      <section
        aria-label="مقایسه جستجوی کلمات جداگانه با جستجوی جمله کامل پیوسته"
        className="rounded-2xl stage-surface p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap gap-2">
          {SENTENCE_PRESETS.map((preset) => {
            const active = activeSentence.trim().toUpperCase() === preset.text;
            return (
              <button
                key={preset.text}
                type="button"
                data-testid={`ch6-sentence-preset-${preset.text}`}
                aria-pressed={active}
                onClick={() => runSentence(preset.text)}
                className={`rounded-xl border px-3.5 py-2 text-right transition-colors min-h-[44px] ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                }`}
              >
                <span dir="ltr" className="block font-mono text-xs sm:text-sm font-bold text-[#F4F1EA]">
                  {preset.text}
                </span>
                <span className="block text-[11px] text-[#939CAD]">{preset.faGloss}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            dir="ltr"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a short English sentence, e.g. WE ARE ONE"
            aria-label="جمله کوتاه انگلیسی برای مقایسه کلمه به کلمه و پیوسته"
            className="flex-1 rounded-xl border border-slate-700 bg-[#070A12] px-4 py-2.5 font-mono text-sm sm:text-base text-[#F4F1EA] placeholder:text-slate-500 focus:border-sky-400 focus:outline-none min-h-[46px]"
          />
          <button
            type="submit"
            data-testid="ch6-sentence-submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[46px] shrink-0 whitespace-nowrap"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>مقایسه کن</span>
          </button>
        </form>

        {isLoading && (
          <div className="rounded-xl stage-well p-4 text-xs text-[#939CAD]">
            در حال بررسی در ۱۰۰٬۰۰۰ رقم واقعی π…
          </div>
        )}

        {comparison && !isLoading && (
          <div className="space-y-4">
            {!comparison.sentenceEncoding.isValid ? (
              <div
                role="alert"
                className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-amber-200"
              >
                <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{comparison.sentenceEncoding.error}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {/* Column 1: Words individually */}
                <div
                  data-testid="ch6-sentence-words-panel"
                  className="rounded-xl stage-well p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
                      ۱. جستجوی تک‌تک کلمه‌ها (پراکنده)
                    </h3>
                    <span className="text-[11px] text-[#939CAD] tabular-nums">
                      {formatFaNumber(comparison.wordResults.length)} کلمه
                    </span>
                  </div>

                  <div className="space-y-2">
                    {comparison.wordResults.map((entry, idx) => (
                      <div
                        key={`${entry.word}-${idx}`}
                        className="rounded-lg border border-slate-800 bg-[#0A0E17] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span dir="ltr" className="font-mono font-bold text-[#F4F1EA]">
                            {entry.word}
                          </span>
                          <span dir="ltr" className="font-mono text-[11px] text-[#939CAD] ml-2">
                            ({entry.encoding.digitString})
                          </span>
                        </div>
                        {entry.search.found ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-medium shrink-0 tabular-nums">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>جایگاه {formatFaNumber(entry.search.firstPosition1Based ?? 0)}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-300 shrink-0">
                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>در ۱۰۰k نبود</span>
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 2: Full sentence continuously */}
                <div
                  data-testid="ch6-sentence-whole-panel"
                  className="rounded-xl stage-well p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
                      ۲. جستجوی کل جملهٔ پیوسته (با فاصلهٔ <span dir="ltr" className="font-mono">00</span>)
                    </h3>
                    <span className="text-[11px] text-[#939CAD] tabular-nums">
                      {formatFaNumber(comparison.sentenceEncoding.digitLength)} رقم
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-[#0A0E17] p-3 space-y-2">
                    <p className="text-[11px] text-[#939CAD]">رشتهٔ کامل و پشت‌سرهم:</p>
                    <p
                      dir="ltr"
                      className="font-mono text-xs sm:text-sm text-amber-300 tracking-wider break-all"
                    >
                      {comparison.sentenceEncoding.digitString}
                    </p>
                  </div>

                  <div
                    className={`rounded-lg border p-3 text-xs sm:text-sm ${
                      comparison.wholeSearch?.found
                        ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                        : 'border-amber-400/35 bg-amber-500/8 text-amber-100'
                    }`}
                  >
                    {comparison.wholeSearch?.found ? (
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Check className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                        <span>
                          کل جمله به‌صورت پیوسته در جایگاه{' '}
                          {formatFaNumber(comparison.wholeSearch.firstPosition1Based ?? 0)} پیدا شد.
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-start gap-1.5">
                        <HelpCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          جملهٔ کامل در <strong className="text-[#F4F1EA]">۱۰۰٬۰۰۰ رقم اول</strong> به‌صورت پیوسته پیدا نشد — حتی اگر همهٔ کلمه‌هایش در جایگاه‌های جداگانه دیده شده باشند!
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <ProgressiveReveal
        show={Boolean(comparison?.sentenceEncoding.isValid)}
        reducedMotion={reducedMotion}
        className="space-y-4"
      >
        <DiscoveryHighlight tone="discovery" title="تفاوت کلمه‌های پراکنده با یک جملهٔ واقعی">
          <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            پیدا کردن چند کلمهٔ جداگانه در بخش‌های مختلف π مثل پیدا کردن چند لغتِ پراکنده در یک فرهنگ‌لغت است؛ برای اینکه بگوییم یک{' '}
            <strong className="text-[#F4F1EA]">جملهٔ کامل</strong> وجود دارد، کل رشتهٔ عددیِ آن (با ترتیب دقیق و فاصله‌های کد <span dir="ltr" className="font-mono text-amber-300">00</span>) باید پشت‌سرهم و بدون گسستگی ظاهر شود.
          </p>
        </DiscoveryHighlight>

        <ScientificBoundaryNote title="رشد سریع طول رشته در جمله‌ها">
          تبدیل جملهٔ «WE ARE ONE» به یک رشتهٔ ۲۰ رقمی نشان می‌دهد چقدر سریع با افزودن فاصله و کلمهٔ جدید، طول رشته از توان یک جستجوی کوچک فراتر می‌رود.
        </ScientificBoundaryNote>

        <OptionalDeepDive label="اگر جمله پیدا نشود، یعنی هیچ‌وقت نیست؟">
          <p>
            نه؛ اینجا فقط ۱۰۰٬۰۰۰ رقم اول بعد از ممیز را بررسی کردیم. اما تفاوت اصلی این صفحه چیز دیگری است: حتی در جاهایی که سه کلمهٔ جدا را پیدا کردیم، بدون پیوستگیِ کامل ادعای «پیدا شدن جمله» نادرست است.
          </p>
        </OptionalDeepDive>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: آیا مکالمه هم پیدا می‌شود؟'}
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
            ← قبلی: پیام من در π
          </button>
        </div>
      )}
    </div>
  );
};

export default Ch6HiddenSentenceScene;
