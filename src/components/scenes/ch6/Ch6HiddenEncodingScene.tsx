import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import {
  CH6_LATIN_CODEBOOK,
  encodeLatinTextToDigits,
} from '../../../lib/investigationLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import {
  DiscoveryHighlight,
  NarrativePrompt,
  OptionalDeepDive,
  ProgressiveReveal,
  SceneContinue,
} from '../../stage';

interface Ch6EncodingState {
  sampleText: string;
  testedCount: number;
}

const SAMPLE_WORDS: readonly { text: string; note: string }[] = [
  { text: 'CAT', note: 'سه حرف (ازپیش‌تعیین‌شده)' },
  { text: 'HI PI', note: 'با فاصله' },
  { text: 'HI?', note: 'با علامت سؤال' },
  { text: 'سلام', note: 'آزمون حروف فارسی (رد صریح)' },
];

const Ch6HiddenEncodingScene: React.FC<SceneComponentProps<Ch6EncodingState>> = ({
  sceneMeta,
  sceneState,
  setSceneState,
  isCompleted,
  markCompleted,
  goNext,
  goPrev,
  reducedMotion,
}) => {
  const activeSample = sceneState?.sampleText ?? 'CAT';
  const testedCount = sceneState?.testedCount ?? 0;
  const [inputText, setInputText] = useState(activeSample);
  const [showFullTable, setShowFullTable] = useState(false);

  useEffect(() => {
    setInputText(activeSample);
  }, [activeSample]);

  useEffect(() => {
    if (testedCount >= 1 && !isCompleted) {
      markCompleted();
    }
  }, [isCompleted, markCompleted, testedCount]);

  const encoded = useMemo(() => encodeLatinTextToDigits(inputText, 40), [inputText]);

  const letterEntries = useMemo(
    () => CH6_LATIN_CODEBOOK.filter((e) => e.group === 'letter'),
    []
  );
  const otherEntries = useMemo(
    () => CH6_LATIN_CODEBOOK.filter((e) => e.group !== 'letter'),
    []
  );

  const selectSample = (text: string) => {
    setInputText(text);
    setSceneState({
      sampleText: text,
      testedCount: testedCount + 1,
    });
  };

  const handleManualChange = (nextVal: string) => {
    setInputText(nextVal);
    setSceneState({
      sampleText: nextVal,
      testedCount: Math.max(1, testedCount + 1),
    });
  };

  return (
    <div data-testid="scene-ch6-hidden-encoding" className="space-y-6">
      <NarrativePrompt
        eyebrow="فصل ۶ · از عدد به کلمه"
        title="کامپیوتر چطور در عدد دنبال کلمه می‌گردد؟"
        lead="در ارقام عدد π هیچ حرفی نوشته نشده است؛ فقط رقم‌های ۰ تا ۹ وجود دارند. پس برای اینکه بفهمیم یک کلمه آنجاست یا نه، اول باید هر نویسه را با یک قانونِ ثابت و شفاف به عدد تبدیل کنیم."
      />

      <section
        aria-label="تبدیل شفاف متن به رشته عددی با جدول ثابت"
        className="rounded-2xl stage-surface p-4 sm:p-6 space-y-4"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#C7CDD8]">
              یک نمونه را امتحان کن یا حروف انگلیسی خودت را بنویس:
            </span>
            <button
              type="button"
              data-testid="ch6-toggle-codebook"
              onClick={() => setShowFullTable((v) => !v)}
              className="rounded-lg border border-slate-700 bg-[#0A0E17] px-3 py-1.5 text-xs text-sky-300 hover:border-sky-400/60 min-h-[38px]"
            >
              {showFullTable ? 'بستن جدول کامل کدها' : 'مشاهده کل جدول ثابت (00 تا 39)'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {SAMPLE_WORDS.map((item) => {
              const active = inputText.trim().toUpperCase() === item.text.toUpperCase();
              return (
                <button
                  key={item.text}
                  type="button"
                  data-testid={`ch6-encoding-sample-${item.text}`}
                  aria-pressed={active}
                  onClick={() => selectSample(item.text)}
                  className={`rounded-xl border px-3 py-2 text-right transition-colors min-h-[42px] ${
                    active
                      ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                      : 'border-slate-700 bg-[#0A0E17] text-[#C7CDD8] hover:border-slate-500'
                  }`}
                >
                  <span dir="ltr" className="font-mono text-xs sm:text-sm font-bold text-[#F4F1EA]">
                    {item.text}
                  </span>
                  <span className="text-[11px] text-[#939CAD] mr-2">{item.note}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ch6-encoding-tester"
            className="block text-xs text-[#939CAD]"
          >
            متن آزمایشی (فقط حروف انگلیسی A–Z، فاصله، 0–9 و . , ?):
          </label>
          <input
            id="ch6-encoding-tester"
            type="text"
            dir="ltr"
            value={inputText}
            onChange={(e) => handleManualChange(e.target.value)}
            placeholder="Type e.g. CAT or HI PI"
            className="w-full rounded-xl border border-slate-700 bg-[#070A12] px-4 py-2.5 font-mono text-base text-[#F4F1EA] placeholder:text-slate-500 focus:border-sky-400 focus:outline-none min-h-[46px]"
          />
        </div>

        {/* Live character-by-character token output */}
        <div
          data-testid="ch6-encoding-output"
          className="rounded-xl stage-well p-4 space-y-3"
        >
          {!encoded.isValid ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-200 leading-relaxed"
            >
              <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">این متن با جدولِ فعلی کدگذاری نمی‌شود</p>
                <p className="text-[#C7CDD8]">{encoded.error}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#939CAD]">
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تبدیل با جدول ثابت (بدون تغییر مخفی)</span>
                </span>
                <span className="tabular-nums">
                  طول کد حاصل: <strong className="text-[#F4F1EA]">{formatFaNumber(encoded.digitLength)} رقم</strong>
                </span>
              </div>

              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-1.5"
                aria-label="تفکیک حرف به کد دو رقمی"
              >
                {encoded.tokens.map((tok, i) => (
                  <div
                    key={`${tok.char}-${i}`}
                    className="rounded-lg border border-slate-700 bg-[#0A0E17] px-2.5 py-1.5 text-center font-mono"
                  >
                    <span className="block text-xs text-[#F4F1EA] font-semibold">
                      {tok.displayChar}
                    </span>
                    <span className="block text-[11px] text-amber-300 tabular-nums">
                      {tok.code}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-800/80 pt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#939CAD]">رشته عددیِ آماده برای جستجو:</span>
                <span
                  dir="ltr"
                  className="font-mono text-sm sm:text-base font-bold text-sky-300 tracking-[0.14em] break-all"
                >
                  {encoded.digitString}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Transparent fixed rule summary (always readable, expandable for full A..Z) */}
        <div className="rounded-xl border border-slate-800 bg-[#0A0E17] p-3.5 space-y-2 text-xs text-[#C7CDD8]">
          <p className="font-semibold text-[#F4F1EA]">قانونِ ثابت این فصل:</p>
          <ul className="space-y-1 leading-relaxed">
            <li>• حروف کوچک و بزرگ انگلیسی یکسان در نظر گرفته می‌شوند و از <span dir="ltr" className="font-mono text-amber-300">A = 01</span> تا <span dir="ltr" className="font-mono text-amber-300">Z = 26</span> کد دودقمی می‌گیرند.</li>
            <li>• فاصله بین کلمات حذف نمی‌شود؛ کد مشخصِ <span dir="ltr" className="font-mono text-amber-300">00</span> می‌گیرد.</li>
            <li>• نشانه‌ها تکلیف روشن دارند: نقطه <span dir="ltr" className="font-mono text-amber-300">37</span>، ویرگول <span dir="ltr" className="font-mono text-amber-300">38</span>، سؤال <span dir="ltr" className="font-mono text-amber-300">39</span> و ارقام 0–9 کد <span dir="ltr" className="font-mono text-amber-300">27–36</span>.</li>
            <li>• از الفبای فارسی و عربی پشتیبانی نمی‌شود؛ هر نویسهٔ دیگر با اخطار صریح متوقف می‌شود.</li>
          </ul>

          {showFullTable && (
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <div dir="ltr" className="grid grid-cols-5 sm:grid-cols-9 gap-1.5 font-mono text-xs">
                {letterEntries.map((entry) => (
                  <div
                    key={entry.code}
                    className="rounded border border-slate-800 bg-[#070A12] px-2 py-1 text-center"
                  >
                    <span className="text-[#F4F1EA] font-bold">{entry.char}</span>{' '}
                    <span className="text-amber-300">{entry.code}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono" dir="ltr">
                {otherEntries.map((entry) => (
                  <span
                    key={entry.code}
                    className="rounded border border-slate-800 bg-[#070A12] px-2 py-1 text-[#C7CDD8]"
                  >
                    {entry.displayChar}: <strong className="text-amber-300">{entry.code}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <ProgressiveReveal show={testedCount >= 1} reducedMotion={reducedMotion} className="space-y-4">
        <DiscoveryHighlight tone="discovery" title="یک قانون ثابت برای همهٔ متن‌ها">
          <p className="text-xs sm:text-sm text-[#C7CDD8] leading-relaxed">
            نکتهٔ علمی این است: <strong className="text-[#F4F1EA]">حق نداریم وسط راه کدها را عوض کنیم</strong> تا نتیجه‌مان جالب‌تر شود! اگر کسی برای هر کلمه کد جدیدی بسازد، تقریباً همه‌چیز را می‌شود در رقم‌ها جا داد.
          </p>
        </DiscoveryHighlight>

        <OptionalDeepDive label="چرا حروف فارسی یا نشانه‌های دیگر را حذف نکردیم؟">
          <p>
            اگر یک سیستم حروف ناشناخته را بی‌صدا حذف کند یا فقط بخش انگلیسی را نگه دارد، کاربر فکر می‌کند متن کاملش جستجو شده در حالی که اطلاعات عوض شده‌اند. نمایش اخطار صریح باعث می‌شود تبدیل ۱۰۰٪ بازتولیدپذیر و صادقانه بماند.
          </p>
        </OptionalDeepDive>

        <SceneContinue
          label={sceneMeta.continueLabel ?? 'مرحلهٔ بعد: جستجوی کلمه در π'}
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
            ← قبلی: آیا شمارهٔ من در π هست؟
          </button>
        </div>
      )}
    </div>
  );
};

export default Ch6HiddenEncodingScene;
