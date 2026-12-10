import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Infinity as InfinityIcon,
} from 'lucide-react';
import { createPrng } from '../../lib/prng';
import { findAllMatchIndices, normalizeDigitInput } from '../../lib/piSearch';
import {
  buildLengthProbabilityCurve,
  buildSmoothLogProbabilityCurve,
  singlePositionProbability,
} from '../../lib/probability';
import {
  buildDatePatternFormats,
  getGregorianMonthDays,
  getJalaliMonthDays,
  gregorianToJalali,
  jalaliToGregorian,
} from '../../lib/patterns';
import { formatFaNumber, formatPercentFa, formatScientificProbability } from '../../lib/persianFormat';
import { DigitHighlighter } from '../DigitHighlighter';
import { LearnMore } from '../LearnMore';

interface Lesson4InfiniteRandomDigitsProps {
  seed: string;
  resetNonce: number;
  onTestInPiSearch: (pattern: string) => void;
  onCompleteStep: () => void;
}

const LENGTH_TIERS = [10, 100, 1000, 10000] as const;
const MAX_STREAM_LENGTH = 5000;
const PATTERN_PRESETS = ['123', '777', '4242'] as const;

type PatternKind = 'birthday' | 'phone' | 'custom';
type CalendarType = 'jalali' | 'gregorian';
type DateFormatId = 'ddmmyyyy' | 'yyyymmdd' | 'ddmmyy' | 'yymmdd';

export const LOCAL_OPT_IN_KEY = 'pi_lab_optin_pattern';

interface SavedPatternState {
  kind: PatternKind;
  calendarType: CalendarType;
  dayInput: string;
  monthInput: string;
  yearInput: string;
  selectedFormat: DateFormatId;
  phoneInput: string;
  customInput: string;
}

const DEFAULT_PATTERN_STATE: SavedPatternState = {
  kind: 'birthday',
  calendarType: 'jalali',
  dayInput: '2',
  monthInput: '1',
  yearInput: '1380',
  selectedFormat: 'yymmdd',
  phoneInput: '091234',
  customInput: '1379',
};

function loadSavedOptInState(): { saved: SavedPatternState; hasSaved: boolean } {
  try {
    const raw = localStorage.getItem(LOCAL_OPT_IN_KEY);
    if (!raw) return { saved: DEFAULT_PATTERN_STATE, hasSaved: false };
    const parsed = JSON.parse(raw) as Partial<SavedPatternState>;
    if (parsed && typeof parsed === 'object' && typeof parsed.kind === 'string') {
      return {
        hasSaved: true,
        saved: {
          kind: (['birthday', 'phone', 'custom'].includes(parsed.kind)
            ? parsed.kind
            : 'birthday') as PatternKind,
          calendarType: parsed.calendarType === 'gregorian' ? 'gregorian' : 'jalali',
          dayInput: typeof parsed.dayInput === 'string' ? parsed.dayInput : DEFAULT_PATTERN_STATE.dayInput,
          monthInput: typeof parsed.monthInput === 'string' ? parsed.monthInput : DEFAULT_PATTERN_STATE.monthInput,
          yearInput: typeof parsed.yearInput === 'string' ? parsed.yearInput : DEFAULT_PATTERN_STATE.yearInput,
          selectedFormat: (['ddmmyyyy', 'yyyymmdd', 'ddmmyy', 'yymmdd'].includes(
            String(parsed.selectedFormat)
          )
            ? parsed.selectedFormat
            : DEFAULT_PATTERN_STATE.selectedFormat) as DateFormatId,
          phoneInput: typeof parsed.phoneInput === 'string' ? parsed.phoneInput : DEFAULT_PATTERN_STATE.phoneInput,
          customInput: typeof parsed.customInput === 'string' ? parsed.customInput : DEFAULT_PATTERN_STATE.customInput,
        },
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return { saved: DEFAULT_PATTERN_STATE, hasSaved: false };
}

export const Lesson4InfiniteRandomDigits: React.FC<Lesson4InfiniteRandomDigitsProps> = ({
  seed,
  resetNonce,
  onTestInPiSearch,
  onCompleteStep,
}) => {
  const [tierIndex, setTierIndex] = useState<number>(2); // 1,000 digits default
  const [scalePattern, setScalePattern] = useState<string>('123');
  const [streamLen, setStreamLen] = useState<number>(180);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);

  // Personal digit pattern creator (strictly local)
  const initialLoaded = loadSavedOptInState();
  const [kind, setKind] = useState<PatternKind>(initialLoaded.saved.kind);
  const [calendarType, setCalendarType] = useState<CalendarType>(initialLoaded.saved.calendarType);
  const [dayInput, setDayInput] = useState<string>(initialLoaded.saved.dayInput);
  const [monthInput, setMonthInput] = useState<string>(initialLoaded.saved.monthInput);
  const [yearInput, setYearInput] = useState<string>(initialLoaded.saved.yearInput);
  const [selectedFormat, setSelectedFormat] = useState<DateFormatId>(initialLoaded.saved.selectedFormat);
  const [phoneInput, setPhoneInput] = useState<string>(initialLoaded.saved.phoneInput);
  const [customInput, setCustomInput] = useState<string>(initialLoaded.saved.customInput);
  const [keepLocally, setKeepLocally] = useState<boolean>(initialLoaded.hasSaved);

  useEffect(() => {
    if (resetNonce === 0) return;
    setKind(DEFAULT_PATTERN_STATE.kind);
    setCalendarType(DEFAULT_PATTERN_STATE.calendarType);
    setDayInput(DEFAULT_PATTERN_STATE.dayInput);
    setMonthInput(DEFAULT_PATTERN_STATE.monthInput);
    setYearInput(DEFAULT_PATTERN_STATE.yearInput);
    setSelectedFormat(DEFAULT_PATTERN_STATE.selectedFormat);
    setPhoneInput(DEFAULT_PATTERN_STATE.phoneInput);
    setCustomInput(DEFAULT_PATTERN_STATE.customInput);
    setKeepLocally(false);
    try {
      localStorage.removeItem(LOCAL_OPT_IN_KEY);
    } catch {
      // Ignore storage error
    }
  }, [resetNonce]);

  useEffect(() => {
    try {
      if (keepLocally) {
        const snapshot: SavedPatternState = {
          kind,
          calendarType,
          dayInput,
          monthInput,
          yearInput,
          selectedFormat,
          phoneInput,
          customInput,
        };
        localStorage.setItem(LOCAL_OPT_IN_KEY, JSON.stringify(snapshot));
      } else {
        localStorage.removeItem(LOCAL_OPT_IN_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [keepLocally, kind, calendarType, dayInput, monthInput, yearInput, selectedFormat, phoneInput, customInput]);

  useEffect(() => {
    if (!isStreaming) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStreamLen(MAX_STREAM_LENGTH);
      setIsStreaming(false);
      return;
    }

    const timer = window.setInterval(() => {
      setStreamLen((prev) => {
        if (prev >= MAX_STREAM_LENGTH) {
          setIsStreaming(false);
          return MAX_STREAM_LENGTH;
        }
        return Math.min(MAX_STREAM_LENGTH, prev + 200);
      });
    }, 180);

    return () => window.clearInterval(timer);
  }, [isStreaming]);

  const activeScalePattern = useMemo(() => {
    const cleaned = normalizeDigitInput(scalePattern);
    return /^[0-9]{1,5}$/.test(cleaned) ? cleaned : '123';
  }, [scalePattern]);

  const master10k = useMemo(() => {
    const rng = createPrng(seed, 'lesson4-master-10000');
    return rng.nextDigits(10000);
  }, [seed]);

  const tierResults = useMemo(() => {
    return LENGTH_TIERS.map((len) => {
      const slice = master10k.slice(0, len);
      return {
        length: len,
        slice,
        matches: findAllMatchIndices(slice, activeScalePattern),
      };
    });
  }, [master10k, activeScalePattern]);

  const tierCurve = useMemo(
    () => buildLengthProbabilityCurve(activeScalePattern, LENGTH_TIERS),
    [activeScalePattern]
  );

  const smoothCurve = useMemo(
    () => buildSmoothLogProbabilityCurve(activeScalePattern, 10, 10000, 48, LENGTH_TIERS),
    [activeScalePattern]
  );

  const selectedTier = tierResults[tierIndex];
  const selectedCurvePt = tierCurve[tierIndex];
  const singlePosChance = singlePositionProbability(activeScalePattern.length);

  // Live growing tape
  const visibleStream = master10k.slice(0, streamLen);
  const streamMatches = useMemo(
    () => findAllMatchIndices(visibleStream, activeScalePattern),
    [visibleStream, activeScalePattern]
  );
  const previewWindowStart = Math.max(0, visibleStream.length - 360);
  const previewSlice = visibleStream.slice(previewWindowStart);
  const previewMatches = streamMatches
    .filter((idx) => idx >= previewWindowStart)
    .map((idx) => idx - previewWindowStart);

  // Birthday / Pattern Builder math
  const parsedDay = Number(normalizeDigitInput(dayInput));
  const parsedMonth = Number(normalizeDigitInput(monthInput));
  const parsedYear = Number(normalizeDigitInput(yearInput));
  const isMonthValid =
    normalizeDigitInput(monthInput) !== '' &&
    Number.isInteger(parsedMonth) &&
    parsedMonth >= 1 &&
    parsedMonth <= 12;
  const isYearValid =
    normalizeDigitInput(yearInput) !== '' &&
    Number.isInteger(parsedYear) &&
    parsedYear >= 1000 &&
    parsedYear <= 9999;
  const maxDayForMonth =
    isMonthValid && isYearValid
      ? calendarType === 'jalali'
        ? getJalaliMonthDays(parsedYear, parsedMonth)
        : getGregorianMonthDays(parsedYear, parsedMonth)
      : 31;
  const isDayValid =
    normalizeDigitInput(dayInput) !== '' &&
    Number.isInteger(parsedDay) &&
    parsedDay >= 1 &&
    parsedDay <= maxDayForMonth;
  const isBirthdayValid = isDayValid && isMonthValid && isYearValid;
  const dateFormats = isBirthdayValid
    ? buildDatePatternFormats(parsedDay, parsedMonth, parsedYear)
    : null;

  const builtPattern = (() => {
    switch (kind) {
      case 'birthday':
        return dateFormats ? dateFormats[selectedFormat] : '';
      case 'phone':
        return normalizeDigitInput(phoneInput);
      case 'custom':
        return normalizeDigitInput(customInput);
    }
  })();
  const isBuiltPatternReady =
    builtPattern.length > 0 &&
    /^[0-9]+$/.test(builtPattern) &&
    (kind !== 'birthday' || isBirthdayValid);

  const handleToggleCalendar = (nextCal: CalendarType) => {
    onCompleteStep();
    if (nextCal === calendarType) return;
    if (isBirthdayValid) {
      const converted =
        nextCal === 'gregorian'
          ? jalaliToGregorian(parsedYear, parsedMonth, parsedDay)
          : gregorianToJalali(parsedYear, parsedMonth, parsedDay);
      setYearInput(String(converted.year));
      setMonthInput(String(converted.month));
      setDayInput(String(converted.day));
    } else if (nextCal === 'gregorian') {
      setYearInput('2001');
      setMonthInput('3');
      setDayInput('22');
    } else {
      setYearInput('1380');
      setMonthInput('1');
      setDayInput('2');
    }
    setCalendarType(nextCal);
  };

  // Chart inside LearnMore
  const chartW = 380;
  const chartH = 200;
  const padL = 52;
  const padR = 22;
  const padT = 18;
  const padB = 38;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const logMin = Math.log10(10);
  const logMax = Math.log10(10000);
  const xForLen = (len: number) =>
    padL + ((Math.log10(Math.max(10, Math.min(10000, len))) - logMin) / (logMax - logMin)) * plotW;
  const yForProb = (p: number) => padT + (1 - Math.max(0, Math.min(1, p))) * plotH;
  const pathD = smoothCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xForLen(pt.sequenceLength).toFixed(1)} ${yForProb(pt.exactProbability).toFixed(1)}`)
    .join(' ');

  return (
    <article className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          اگر یک ماشین تا ابد رقمِ تصادفی بیرون بدهد چه می‌شود؟
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          دو ایده قبلی را کنار هم می‌گذاریم: دنباله‌ای از رقم‌های ۰ تا ۹ که هر کدام مستقل و هم‌شانس‌اند، و صفحه‌شماری که هیچ‌وقت متوقف نمی‌شود.
        </p>
      </header>

      {/* Beat 1: Interactive Live Growing Stream + Three-Stage Visual Contrast */}
      <section className="rounded-2xl border border-slate-800 bg-[#080D1A] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">یک الگو انتخاب کن یا بنویس (۱ تا ۵ رقم):</span>
            <div className="flex flex-wrap items-center gap-2">
              {PATTERN_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setScalePattern(preset);
                    onCompleteStep();
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-mono font-bold transition-colors min-h-[40px] ${
                    activeScalePattern === preset
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-700 bg-[#10182B] text-sky-300 hover:border-slate-500'
                  }`}
                >
                  <span dir="ltr">{preset}</span>
                </button>
              ))}
              <input
                aria-label="الگوی آزمایش ۱ تا ۵ رقم"
                type="text"
                dir="ltr"
                maxLength={5}
                value={scalePattern}
                onChange={(e) => {
                  setScalePattern(e.target.value.replace(/[^0-9]/g, ''));
                  onCompleteStep();
                }}
                className="w-28 rounded-xl border border-slate-700 bg-[#10182B] px-3 py-2 text-sm font-mono text-amber-300 min-h-[40px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (streamLen >= MAX_STREAM_LENGTH) setStreamLen(120);
                setIsStreaming((p) => !p);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors min-h-[40px]"
            >
              {isStreaming ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              <span>{isStreaming ? 'توقف تولید رقم‌ها' : 'رشد زنده دنباله'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsStreaming(false);
                setStreamLen((c) => Math.min(MAX_STREAM_LENGTH, c + 300));
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#10182B] px-3 py-2 text-xs text-slate-200 hover:border-slate-500 min-h-[40px]"
            >
              <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+{formatFaNumber(300)} رقم</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsStreaming(false);
                setStreamLen(180);
                onCompleteStep();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-transparent px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ابتدا</span>
            </button>
          </div>
        </div>

        {/* Live Growing Digit Strip */}
        <div className="rounded-xl border border-slate-800 bg-[#0D1528] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-slate-200">
              دنباله فعلی روی صفحه: <strong className="text-sky-300 tabular-nums">{formatFaNumber(streamLen)}</strong> از {formatFaNumber(MAX_STREAM_LENGTH)} رقمِ نمایشی
            </span>
            {streamMatches.length > 0 ? (
              <span className="text-emerald-300 font-semibold">
                <span dir="ltr" className="font-mono text-white mx-1">{activeScalePattern}</span>
                {formatFaNumber(streamMatches.length)} بار پیدا شد (نخستین بار در رقم {formatFaNumber(streamMatches[0] + 1)})
              </span>
            ) : (
              <span className="text-amber-300 font-medium">
                تا رقم {formatFaNumber(streamLen)} هنوز دیده نشده — جلوتر برو!
              </span>
            )}
          </div>

          <DigitHighlighter
            digits={previewSlice}
            pattern={activeScalePattern}
            matchIndices={previewMatches}
            maxDisplayChars={360}
            startPosition1Based={previewWindowStart + 1}
          />
        </div>

        {/* Visual Contrast: Short Finite -> Large Finite -> Unbounded Infinite */}
        <div className="space-y-2.5">
          <div className="text-xs font-medium text-slate-300">
            مقایسه برای همین الگوی <span dir="ltr" className="font-mono text-amber-300">{activeScalePattern}</span> در طول‌های مختلف:
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            {tierResults.map((item, idx) => {
              const prob = tierCurve[idx].exactProbability;
              const active = idx === tierIndex;
              return (
                <button
                  key={item.length}
                  type="button"
                  onClick={() => {
                    setTierIndex(idx);
                    onCompleteStep();
                  }}
                  className={`text-right rounded-xl border p-3 space-y-1.5 transition-colors min-h-[96px] ${
                    active
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-slate-800 bg-[#10182B] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-slate-100 tabular-nums">
                      {formatFaNumber(item.length)} رقم
                    </span>
                    <span className="text-sky-300 font-medium tabular-nums">
                      {prob > 0.999 ? '> ۹۹٫۹٪' : formatPercentFa(prob, 1)}
                    </span>
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {item.matches.length > 0 ? (
                      <span className="text-emerald-300">{formatFaNumber(item.matches.length)} رخداد</span>
                    ) : (
                      <span className="text-slate-400">دیده نشد</span>
                    )}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full transition-all"
                      style={{ width: `${Math.max(2, Math.round(prob * 100))}%` }}
                    />
                  </div>
                </button>
              );
            })}

            {/* Distinct Unbounded Infinity Box */}
            <div className="col-span-2 lg:col-span-1 rounded-xl border border-dashed border-sky-400/60 bg-sky-500/10 p-3 flex flex-col justify-between min-h-[96px]">
              <div className="flex items-center justify-between gap-1 text-xs text-sky-300 font-bold">
                <span>دنباله بی‌نهایت</span>
                <InfinityIcon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-xs text-slate-100 leading-snug">
                احتمال ۱ («تقریباً به‌طور قطع» بالاخره ظاهر می‌شود)
              </div>
            </div>
          </div>
        </div>

        {/* Scientific Honesty Boundary Callout */}
        <div className="rounded-xl border border-sky-500/35 bg-[#10182B] p-4 space-y-2 text-sm text-slate-200 leading-relaxed">
          <div className="font-bold text-sky-300">دو مرز مهم که نباید قاطی شوند</div>
          <p>
            در یک دنباله نامتناهی با ارقام مستقل و هم‌شانس، <strong className="text-white">هر الگوی محدودی</strong> (از ۳ رقم تا تاریخ تولد ۸ رقمی) بالاخره با احتمال ۱ پدیدار می‌شود — بدون آنکه زمان مشخصی را تضمین کند.
          </p>
          <p className="text-xs sm:text-sm text-amber-200">
            توجه: هیچ آزمایشی روی صفحه نمایش نمی‌تواند «بی‌نهایت» را اجرا کند؛ هر صفحه متناهی است. این نتیجه یک <strong>حکم ریاضی درباره دنباله تصادفیِ بی‌انتها</strong> است و به‌خودی‌خود برای هر عدد بی‌نهایتِ دلخواه ثابت‌شده محسوب نمی‌شود.
          </p>
        </div>
      </section>

      {/* Beat 2: Local Personal Pattern Encoder */}
      <section className="rounded-2xl border border-slate-800 bg-[#10182B] p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-50">
            تاریخ تولد یا عدد دلخواه خودت را به الگو تبدیل کن
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            بیایید یک تاریخ یا عدد واقعی بسازیم تا در گام بعدی آن را درون ارقام واقعی عدد <span dir="ltr" className="font-mono text-sky-300">π</span> آزمایش کنیم.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'birthday' as const, label: 'تاریخ تولد' },
            { id: 'phone' as const, label: 'چند رقم پایانی شماره' },
            { id: 'custom' as const, label: 'الگوی دلخواه' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setKind(tab.id);
                onCompleteStep();
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                kind === tab.id
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {kind === 'birthday' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-300">نوع تقویم:</span>
              <div className="inline-flex rounded-lg border border-slate-700 bg-[#0B1120] p-1">
                <button
                  type="button"
                  aria-pressed={calendarType === 'jalali'}
                  onClick={() => handleToggleCalendar('jalali')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                    calendarType === 'jalali'
                      ? 'bg-sky-500/25 text-white border border-sky-400/50'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  شمسی
                </button>
                <button
                  type="button"
                  aria-pressed={calendarType === 'gregorian'}
                  onClick={() => handleToggleCalendar('gregorian')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                    calendarType === 'gregorian'
                      ? 'bg-sky-500/25 text-white border border-sky-400/50'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  میلادی
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="l4-day" className="block text-xs text-slate-300">
                  روز (۱ تا {formatFaNumber(maxDayForMonth)})
                </label>
                <input
                  id="l4-day"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={2}
                  value={dayInput}
                  onChange={(e) => {
                    setDayInput(e.target.value);
                    onCompleteStep();
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-slate-100 min-h-[44px]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="l4-month" className="block text-xs text-slate-300">
                  ماه (۱ تا ۱۲)
                </label>
                <input
                  id="l4-month"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={2}
                  value={monthInput}
                  onChange={(e) => {
                    setMonthInput(e.target.value);
                    onCompleteStep();
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-slate-100 min-h-[44px]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="l4-year" className="block text-xs text-slate-300">
                  سال (۴ رقم)
                </label>
                <input
                  id="l4-year"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={4}
                  value={yearInput}
                  onChange={(e) => {
                    setYearInput(e.target.value);
                    onCompleteStep();
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-slate-100 min-h-[44px]"
                />
              </div>
            </div>

            {!isBirthdayValid && (
              <div
                role="alert"
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 flex items-center gap-2 text-xs text-amber-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>تاریخ واردشده معتبر نیست؛ روز، ماه و سال ۴ رقمی را اصلاح کنید.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { id: 'yymmdd', label: 'کوتاه ۶ رقمی (سال-ماه-روز)', val: dateFormats?.yymmdd ?? '—' },
                { id: 'ddmmyy', label: 'کوتاه ۶ رقمی (روز-ماه-سال)', val: dateFormats?.ddmmyy ?? '—' },
                { id: 'yyyymmdd', label: 'کامل ۸ رقمی (سال-ماه-روز)', val: dateFormats?.yyyymmdd ?? '—' },
                { id: 'ddmmyyyy', label: 'کامل ۸ رقمی (روز-ماه-سال)', val: dateFormats?.ddmmyyyy ?? '—' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    setSelectedFormat(fmt.id as DateFormatId);
                    onCompleteStep();
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors min-h-[44px] ${
                    selectedFormat === fmt.id
                      ? 'border-sky-400 bg-sky-500/15 text-white'
                      : 'border-slate-800 bg-[#0B1120] text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <span>{fmt.label}</span>
                  <span dir="ltr" className="font-mono text-sky-300 font-semibold text-sm">
                    {fmt.val}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {kind === 'phone' && (
          <div className="space-y-1.5">
            <label htmlFor="l4-phone" className="block text-xs text-slate-300">
              چند رقم از یک شماره فرضی:
            </label>
            <input
              id="l4-phone"
              type="text"
              dir="ltr"
              maxLength={12}
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                onCompleteStep();
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200 min-h-[44px]"
            />
          </div>
        )}

        {kind === 'custom' && (
          <div className="space-y-1.5">
            <label htmlFor="l4-custom" className="block text-xs text-slate-300">
              هر دنباله عددی کوتاه دلخواه:
            </label>
            <input
              id="l4-custom"
              type="text"
              dir="ltr"
              maxLength={12}
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                onCompleteStep();
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200 min-h-[44px]"
            />
          </div>
        )}

        <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-xs text-slate-300">
              الگوی آماده ({formatFaNumber(builtPattern.length)} رقم):
            </span>
            <div dir="ltr" className="text-xl font-mono font-bold text-slate-50">
              {isBuiltPatternReady ? builtPattern : '—'}
            </div>
          </div>

          <button
            type="button"
            disabled={!isBuiltPatternReady}
            onClick={() => {
              onCompleteStep();
              onTestInPiSearch(builtPattern);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 transition-colors min-h-[44px]"
          >
            <span>امتحان همین الگو در عدد پی</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
            <input
              type="checkbox"
              checked={keepLocally}
              onChange={(e) => {
                setKeepLocally(e.target.checked);
                onCompleteStep();
              }}
              className="h-4 w-4 rounded border-slate-500 bg-[#0B1120] accent-sky-400"
            />
            <span>نگهداری موقت در مرورگر خودتان</span>
          </label>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>تمام ارقام فقط در همین مرورگر می‌مانند</span>
          </span>
        </div>
      </section>

      <LearnMore title="پشت صحنه ریاضی: نمودار رشد از ۱۰ تا ۱۰٬۰۰۰ رقم و فرق ۶ رقم با ۸ رقم">
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          برای الگوی <span dir="ltr" className="font-mono text-amber-300">{activeScalePattern}</span>، شانس هر تک‌جایگاه برابر{' '}
          <strong className="text-slate-100">{formatScientificProbability(singlePosChance)}</strong> است و در طول{' '}
          <strong className="text-sky-300">{formatFaNumber(selectedTier.length)}</strong> رقم انتخابی بالا، احتمال کلی به{' '}
          <strong className="text-emerald-300">
            {selectedCurvePt.exactProbability > 0.999 ? 'بیش از ۹۹٫۹٪' : formatPercentFa(selectedCurvePt.exactProbability, 2)}
          </strong>{' '}
          می‌رسد. به همین دلیل، تاریخ ۶ رقمی (<span dir="ltr" className="font-mono">800102</span>) یک از ۱ میلیون است و تاریخ ۸ رقمی (<span dir="ltr" className="font-mono">13800102</span>) ۱۰۰ برابر سخت‌تر دیده می‌شود.
        </p>
        <div dir="ltr" className="pt-2">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto max-w-md mx-auto" role="img" aria-label="رشد احتمال با طول دنباله">
            {[0, 0.5, 1].map((tick) => {
              const y = yForProb(tick);
              return (
                <g key={tick}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                  <text x={padL - 8} y={y + 5} textAnchor="end" fill="#CBD5E1" fontSize="13">
                    {formatFaNumber(Math.round(tick * 100))}٪
                  </text>
                </g>
              );
            })}
            {LENGTH_TIERS.map((len, idx) => (
              <text
                key={len}
                x={xForLen(len)}
                y={chartH - 12}
                textAnchor="middle"
                fill={idx === tierIndex ? '#38BDF8' : '#CBD5E1'}
                fontSize="13"
                fontWeight={idx === tierIndex ? '700' : '400'}
              >
                {formatFaNumber(len)}
              </text>
            ))}
            <path d={pathD} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />
            {tierCurve.map((pt, idx) => (
              <circle
                key={pt.sequenceLength}
                cx={xForLen(pt.sequenceLength)}
                cy={yForProb(pt.exactProbability)}
                r={idx === tierIndex ? 6.5 : 4.5}
                fill={idx === tierIndex ? '#10B981' : '#38BDF8'}
                stroke="#0B1120"
                strokeWidth="2"
              />
            ))}
          </svg>
        </div>
      </LearnMore>
    </article>
  );
};
