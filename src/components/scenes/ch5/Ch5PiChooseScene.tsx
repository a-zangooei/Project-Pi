import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Shuffle } from 'lucide-react';
import type { SceneComponentProps } from '../../../experience/types';
import {
  InstructionHint,
  NarrativePrompt,
  OptionalDeepDive,
} from '../../stage/NarrativeBlock';
import { validateDigitQuery } from '../../../lib/piSearch';
import {
  generateSeededPiCandidate,
  PI_OPENING_DIGITS,
  PI_PATTERN_PRESETS,
} from '../../../lib/investigationLab';
import {
  buildDatePatternFormats,
  getJalaliMonthDays,
  JALALI_MONTHS,
} from '../../../lib/patterns';
import { formatFaNumber } from '../../../lib/persianFormat';

interface Ch5ChooseState {
  draft: string;
  randomRoll: number;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
}

const DEFAULT_YEAR = 1380;
const DEFAULT_MONTH = 1;
const DEFAULT_DAY = 2;

const Ch5PiChooseScene: React.FC<SceneComponentProps<Ch5ChooseState>> = ({
  experiment,
  experimentActions,
  sceneState,
  setSceneState,
  markCompleted,
  goToScene,
}) => {
  const draft = sceneState?.draft ?? experiment.piSearchQuery ?? '800102';
  const randomRoll = sceneState?.randomRoll ?? 0;
  const jalaliYear = sceneState?.jalaliYear ?? DEFAULT_YEAR;
  const jalaliMonth = sceneState?.jalaliMonth ?? DEFAULT_MONTH;
  const jalaliDay = sceneState?.jalaliDay ?? DEFAULT_DAY;
  const [showValidation, setShowValidation] = useState(false);

  const patchState = (partial: Partial<Ch5ChooseState>) => {
    setSceneState((prev) => ({
      draft: prev?.draft ?? draft,
      randomRoll: prev?.randomRoll ?? randomRoll,
      jalaliYear: prev?.jalaliYear ?? jalaliYear,
      jalaliMonth: prev?.jalaliMonth ?? jalaliMonth,
      jalaliDay: prev?.jalaliDay ?? jalaliDay,
      ...partial,
    }));
  };

  const validation = useMemo(() => validateDigitQuery(draft, 24), [draft]);
  const maxDaysInMonth = getJalaliMonthDays(jalaliYear, jalaliMonth);
  const safeDay = Math.min(jalaliDay, maxDaysInMonth);
  const dateFormats = useMemo(
    () => buildDatePatternFormats(safeDay, jalaliMonth, jalaliYear),
    [safeDay, jalaliMonth, jalaliYear]
  );

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = 1404; y >= 1330; y -= 1) years.push(y);
    return years;
  }, []);

  const handleSelectPreset = (query: string) => {
    setShowValidation(false);
    patchState({ draft: query });
    experimentActions.setPiSearchQuery(query);
  };

  const handlePickSeededRandom = () => {
    const nextRoll = randomRoll + 1;
    const candidate = generateSeededPiCandidate(experiment.seed, nextRoll);
    setShowValidation(false);
    patchState({ draft: candidate, randomRoll: nextRoll });
    experimentActions.setPiSearchQuery(candidate);
  };

  const handleStartSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid) {
      setShowValidation(true);
      return;
    }
    experimentActions.setPiSearchQuery(validation.query);
    markCompleted();
    goToScene('ch5-pi-scan');
  };

  const shouldShowError = showValidation && !validation.isValid;

  return (
    <div className="space-y-5">
      {/* Subtle genuine Pi opening motif + circle geometry hint */}
      <div
        dir="ltr"
        className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-[#0D1322]/80 px-4 py-2.5 overflow-hidden"
      >
        <div className="shrink-0 text-sky-400" aria-hidden="true">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            direction="ltr"
          >
            <circle cx="14" cy="14" r="10.5" stroke="currentColor" strokeWidth="1.75" />
            <line
              x1="3.5"
              y1="14"
              x2="24.5"
              y2="14"
              stroke="#FBBF24"
              strokeWidth="1.5"
              strokeDasharray="2.5 2"
            />
          </svg>
        </div>
        <div
          className="min-w-0 flex-1 overflow-hidden whitespace-nowrap font-mono text-xs sm:text-sm tracking-[0.14em] text-[#939CAD] [mask-image:linear-gradient(to_right,black_70%,transparent)]"
          aria-label="رقم‌های آغازین واقعی عدد پی: سه ممیز یک چهار یک پنج نه دو شش پنج سه پنج"
        >
          <span className="text-sky-300 font-bold">3.</span>
          <span className="text-[#F4F1EA]/90">{PI_OPENING_DIGITS.slice(0, 12)}</span>
          <span>{PI_OPENING_DIGITS.slice(12)}</span>
        </div>
      </div>

      <NarrativePrompt
        eyebrow="پرونده عدد پی"
        title="دوست داری چه عددی را درون عدد π پیدا کنی؟"
        lead={
          <>
            تا اینجا با دنباله‌های تصادفیِ شبیه‌سازی‌شده بازی کردیم. اما{' '}
            <strong className="text-[#F4F1EA] font-semibold">عدد π</strong>{' '}
            تصادفی نیست؛ عددی ثابت و واقعی است که از نسبتِ محیط هر دایره به قطر آن به دست می‌آید. یک الگو انتخاب کن تا خودمان در{' '}
            <strong className="text-[#F4F1EA] font-semibold">۱۰۰٬۰۰۰ رقم اول</strong>{' '}
            آن بگردیم.
          </>
        }
      />

      <form onSubmit={handleStartSearch} noValidate className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="pi-pattern-input"
            className="block text-sm font-medium text-[#F4F1EA]"
          >
            دنباله ارقام موردنظرت
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="pi-pattern-input"
              data-testid="ch5-pattern-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              value={draft}
              onChange={(e) => {
                const value = e.target.value;
                patchState({ draft: value });
                if (showValidation) setShowValidation(true);
              }}
              placeholder="مثلاً 800102"
              aria-invalid={shouldShowError}
              aria-describedby="pi-pattern-help"
              className={`flex-1 rounded-xl border bg-[#070A12] px-4 py-3.5 text-center font-mono text-xl sm:text-2xl tracking-[0.22em] text-[#F4F1EA] placeholder:text-slate-600 placeholder:tracking-normal placeholder:font-sans placeholder:text-base transition-colors min-h-[54px] focus-visible:outline-none focus-visible:ring-2 ${
                shouldShowError
                  ? 'border-rose-400/80 focus-visible:ring-rose-400'
                  : 'border-slate-700/90 focus:border-sky-400 focus-visible:ring-sky-400'
              }`}
            />
            <button
              type="submit"
              data-testid="ch5-start-search-btn"
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-950 hover:bg-sky-300 transition-colors min-h-[54px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <span>جستجو در عدد π</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div id="pi-pattern-help" aria-live="polite" className="min-h-[22px]">
            {shouldShowError ? (
              <p
                data-testid="ch5-validation-error"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validation.error}</span>
              </p>
            ) : (
              <InstructionHint>
                ارقام فارسی و انگلیسی هر دو پذیرفته می‌شوند (حداکثر ۲۴ رقم). همه‌چیز فقط روی مرورگر خودت بررسی می‌شود.
              </InstructionHint>
            )}
          </div>
        </div>

        {/* Example preset choices */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#939CAD]">
            یا یکی از این مثال‌های ازپیش‌تعیین‌شده را امتحان کن:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PI_PATTERN_PRESETS.map((preset) => {
              const isSelected = validation.isValid && validation.query === preset.query;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.query)}
                  aria-pressed={isSelected}
                  className={`rounded-xl border px-3.5 py-2.5 text-right transition-colors min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isSelected
                      ? 'border-sky-400/80 bg-sky-500/12 text-[#F4F1EA]'
                      : 'border-slate-800 bg-[#111726]/75 text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="block type-mono-num text-sm sm:text-base font-semibold tracking-wider text-amber-300">
                    {preset.query}
                  </span>
                  <span className="block text-xs text-[#C7CDD8] leading-snug mt-0.5">
                    {preset.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handlePickSeededRandom}
              className="rounded-xl border border-dashed border-slate-700 bg-[#0D1322]/70 px-3.5 py-2.5 text-right text-[#C7CDD8] hover:border-sky-400/70 hover:text-[#F4F1EA] transition-colors min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-sky-300">
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>عدد ۵ رقمی تازه</span>
              </span>
              <span className="block text-xs text-[#939CAD] mt-0.5">
                ساخته با بذر فعلی
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Discreet optional local birthday helper */}
      <OptionalDeepDive label="تاریخ تولد شمسی را به عدد تبدیل کنم؟">
        <p>
          این تاریخ هیچ‌جا ذخیره یا ارسال نمی‌شود؛ فقط به دو قالبِ رایجِ ۶ و ۸ رقمی تبدیل می‌شود:
        </p>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <label className="space-y-1 text-xs text-[#939CAD]">
            <span>روز</span>
            <select
              value={safeDay}
              onChange={(e) => patchState({ jalaliDay: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-700 bg-[#070A12] px-2.5 py-2 text-sm text-[#F4F1EA] min-h-[42px]"
            >
              {Array.from({ length: maxDaysInMonth }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {formatFaNumber(d)}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs text-[#939CAD]">
            <span>ماه</span>
            <select
              value={jalaliMonth}
              onChange={(e) => patchState({ jalaliMonth: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-700 bg-[#070A12] px-2.5 py-2 text-sm text-[#F4F1EA] min-h-[42px]"
            >
              {JALALI_MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs text-[#939CAD]">
            <span>سال</span>
            <select
              value={jalaliYear}
              onChange={(e) => patchState({ jalaliYear: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-700 bg-[#070A12] px-2.5 py-2 text-sm text-[#F4F1EA] min-h-[42px]"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {formatFaNumber(y)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => handleSelectPreset(dateFormats.yymmdd)}
            className="rounded-lg border border-slate-700 bg-[#111726] px-3 py-2 text-xs text-[#F4F1EA] hover:border-sky-400 transition-colors min-h-[40px]"
          >
            قالب ۶ رقمی:{' '}
            <span className="type-mono-num text-amber-300 font-semibold">
              {dateFormats.yymmdd}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset(dateFormats.yyyymmdd)}
            className="rounded-lg border border-slate-700 bg-[#111726] px-3 py-2 text-xs text-[#F4F1EA] hover:border-sky-400 transition-colors min-h-[40px]"
          >
            قالب ۸ رقمی:{' '}
            <span className="type-mono-num text-amber-300 font-semibold">
              {dateFormats.yyyymmdd}
            </span>
          </button>
        </div>
      </OptionalDeepDive>
    </div>
  );
};

export default Ch5PiChooseScene;
