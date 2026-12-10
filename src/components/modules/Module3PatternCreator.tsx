import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, Dices, AlertCircle } from 'lucide-react';
import {
  buildDatePatternFormats,
  generateSeededSixDigitPattern,
  getGregorianMonthDays,
  getJalaliMonthDays,
  gregorianToJalali,
  jalaliToGregorian,
} from '../../lib/patterns';
import { normalizeDigitInput } from '../../lib/piSearch';
import { formatFaNumber } from '../../lib/persianFormat';
import { LearnMore } from '../LearnMore';

interface Module3PatternCreatorProps {
  seed: string;
  resetNonce: number;
  onTestInPiSearch: (pattern: string) => void;
  onCompleteStep: () => void;
}

type PatternKind = 'birthday' | 'phone' | 'student' | 'seeded6' | 'custom';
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
  studentInput: string;
  customInput: string;
}

const DEFAULT_PATTERN_STATE: SavedPatternState = {
  kind: 'birthday',
  calendarType: 'jalali',
  dayInput: '2',
  monthInput: '1',
  yearInput: '1380',
  selectedFormat: 'yymmdd',
  phoneInput: '0912345678',
  studentInput: '9912345',
  customInput: '137905',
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
          kind: (['birthday', 'phone', 'student', 'seeded6', 'custom'].includes(parsed.kind)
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
          studentInput:
            typeof parsed.studentInput === 'string' ? parsed.studentInput : DEFAULT_PATTERN_STATE.studentInput,
          customInput:
            typeof parsed.customInput === 'string' ? parsed.customInput : DEFAULT_PATTERN_STATE.customInput,
        },
      };
    }
  } catch {
    // Ignore malformed stored JSON
  }
  return { saved: DEFAULT_PATTERN_STATE, hasSaved: false };
}

export const Module3PatternCreator: React.FC<Module3PatternCreatorProps> = ({
  seed,
  resetNonce,
  onTestInPiSearch,
  onCompleteStep,
}) => {
  const initialLoaded = loadSavedOptInState();

  const [kind, setKind] = useState<PatternKind>(initialLoaded.saved.kind);
  const [calendarType, setCalendarType] = useState<CalendarType>(initialLoaded.saved.calendarType);
  const [dayInput, setDayInput] = useState<string>(initialLoaded.saved.dayInput);
  const [monthInput, setMonthInput] = useState<string>(initialLoaded.saved.monthInput);
  const [yearInput, setYearInput] = useState<string>(initialLoaded.saved.yearInput);
  const [selectedFormat, setSelectedFormat] = useState<DateFormatId>(initialLoaded.saved.selectedFormat);
  const [phoneInput, setPhoneInput] = useState<string>(initialLoaded.saved.phoneInput);
  const [studentInput, setStudentInput] = useState<string>(initialLoaded.saved.studentInput);
  const [customInput, setCustomInput] = useState<string>(initialLoaded.saved.customInput);
  const [keepLocally, setKeepLocally] = useState<boolean>(initialLoaded.hasSaved);

  // Clear local opt-in state and reset inputs when global Reset is clicked
  useEffect(() => {
    if (resetNonce === 0) return;
    setKind(DEFAULT_PATTERN_STATE.kind);
    setCalendarType(DEFAULT_PATTERN_STATE.calendarType);
    setDayInput(DEFAULT_PATTERN_STATE.dayInput);
    setMonthInput(DEFAULT_PATTERN_STATE.monthInput);
    setYearInput(DEFAULT_PATTERN_STATE.yearInput);
    setSelectedFormat(DEFAULT_PATTERN_STATE.selectedFormat);
    setPhoneInput(DEFAULT_PATTERN_STATE.phoneInput);
    setStudentInput(DEFAULT_PATTERN_STATE.studentInput);
    setCustomInput(DEFAULT_PATTERN_STATE.customInput);
    setKeepLocally(false);
    try {
      localStorage.removeItem(LOCAL_OPT_IN_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [resetNonce]);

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
  const seeded6 = generateSeededSixDigitPattern(seed, 'module3-example');

  const activePattern = (() => {
    switch (kind) {
      case 'birthday':
        return dateFormats ? dateFormats[selectedFormat] : '';
      case 'phone':
        return normalizeDigitInput(phoneInput);
      case 'student':
        return normalizeDigitInput(studentInput);
      case 'seeded6':
        return seeded6;
      case 'custom':
        return normalizeDigitInput(customInput);
    }
  })();

  const isPatternReady =
    activePattern.length > 0 &&
    /^[0-9]+$/.test(activePattern) &&
    (kind !== 'birthday' || isBirthdayValid);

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
          studentInput,
          customInput,
        };
        localStorage.setItem(LOCAL_OPT_IN_KEY, JSON.stringify(snapshot));
      } else {
        localStorage.removeItem(LOCAL_OPT_IN_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [
    keepLocally,
    kind,
    calendarType,
    dayInput,
    monthInput,
    yearInput,
    selectedFormat,
    phoneInput,
    studentInput,
    customInput,
  ]);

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

  const exampleComparison = buildDatePatternFormats(2, 1, 1380);

  return (
    <div className="space-y-5">
      {/* 1. Short question */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-sky-300">بخش ۳ از ۸ · ساخت و مقایسه الگوها</div>
        <h1 className="text-xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          چطور تاریخ تولد یا شماره شما به یک الگوی ۶ یا ۸ رقمی تبدیل می‌شود؟
        </h1>
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
          تاریخ یا عدد خودتان را بسازید و ببینید تغییر قالب نوشتار چطور طول الگو را عوض می‌کند.
        </p>
      </div>

      {/* 2. Main interaction */}
      <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-4 sm:p-5 space-y-5">
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-200 block">نوع الگو:</span>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'birthday', label: 'تاریخ تولد' },
              { id: 'phone', label: 'شبه شماره تلفن' },
              { id: 'student', label: 'شماره دانشجویی' },
              { id: 'seeded6', label: 'عدد ۶ رقمی تصادفی' },
              { id: 'custom', label: 'دنباله دلخواه' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setKind(tab.id as PatternKind);
                  onCompleteStep();
                }}
                className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                  kind === tab.id
                    ? 'bg-sky-500/20 text-sky-100 border border-sky-400/70'
                    : 'bg-[#0B1120] text-slate-200 border border-slate-800 hover:border-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {kind === 'birthday' && (
          <div className="space-y-4">
            {/* Jalali (default) / Gregorian toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-200">نوع تقویم:</span>
              <div className="inline-flex rounded-lg border border-slate-700 bg-[#0B1120] p-1">
                <button
                  type="button"
                  aria-pressed={calendarType === 'jalali'}
                  onClick={() => handleToggleCalendar('jalali')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                    calendarType === 'jalali'
                      ? 'bg-sky-500/25 text-sky-100 border border-sky-400/50'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  تقویم شمسی
                </button>
                <button
                  type="button"
                  aria-pressed={calendarType === 'gregorian'}
                  onClick={() => handleToggleCalendar('gregorian')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                    calendarType === 'gregorian'
                      ? 'bg-sky-500/25 text-sky-100 border border-sky-400/50'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  تقویم میلادی
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="bday-day" className="block text-xs text-slate-200">
                  روز (۱ تا {formatFaNumber(maxDayForMonth)})
                </label>
                <input
                  id="bday-day"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={2}
                  value={dayInput}
                  onChange={(e) => {
                    setDayInput(e.target.value);
                    onCompleteStep();
                  }}
                  placeholder={calendarType === 'jalali' ? '2' : '22'}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-slate-100 min-h-[44px]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="bday-month" className="block text-xs text-slate-200">
                  ماه (۱ تا ۱۲)
                </label>
                <input
                  id="bday-month"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={2}
                  value={monthInput}
                  onChange={(e) => {
                    setMonthInput(e.target.value);
                    onCompleteStep();
                  }}
                  placeholder={calendarType === 'jalali' ? '1' : '3'}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm font-mono text-slate-100 min-h-[44px]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="bday-year" className="block text-xs text-slate-200">
                  سال (۴ رقمی)
                </label>
                <input
                  id="bday-year"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={4}
                  value={yearInput}
                  onChange={(e) => {
                    setYearInput(e.target.value);
                    onCompleteStep();
                  }}
                  placeholder={calendarType === 'jalali' ? '1380' : '2001'}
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
                <span>
                  لطفاً روز (۱ تا {formatFaNumber(maxDayForMonth)})، ماه (۱ تا ۱۲) و سال ۴ رقمی (۱۰۰۰ تا ۹۹۹۹) را به‌درستی وارد کنید.
                </span>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs text-slate-200">قالب چینش ارقام تاریخ:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'yymmdd', label: 'سال-ماه-روز کوتاه (۶ رقمی)', val: dateFormats?.yymmdd ?? '—' },
                  { id: 'ddmmyy', label: 'روز-ماه-سال کوتاه (۶ رقمی)', val: dateFormats?.ddmmyy ?? '—' },
                  { id: 'yyyymmdd', label: 'سال-ماه-روز کامل (۸ رقمی)', val: dateFormats?.yyyymmdd ?? '—' },
                  { id: 'ddmmyyyy', label: 'روز-ماه-سال کامل (۸ رقمی)', val: dateFormats?.ddmmyyyy ?? '—' },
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
                        ? 'border-indigo-400 bg-indigo-500/20 text-slate-50'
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
          </div>
        )}

        {kind === 'phone' && (
          <div className="space-y-2">
            <label htmlFor="phone-pattern-input" className="block text-xs text-slate-200">
              نمونه شماره فرضی یا چند رقم پایانی شماره:
            </label>
            <input
              id="phone-pattern-input"
              type="text"
              dir="ltr"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                onCompleteStep();
              }}
              maxLength={14}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200 min-h-[44px]"
            />
          </div>
        )}

        {kind === 'student' && (
          <div className="space-y-2">
            <label htmlFor="student-pattern-input" className="block text-xs text-slate-200">
              شماره دانشجویی یا کد عددی نمونه:
            </label>
            <input
              id="student-pattern-input"
              type="text"
              dir="ltr"
              value={studentInput}
              onChange={(e) => {
                setStudentInput(e.target.value);
                onCompleteStep();
              }}
              maxLength={14}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200 min-h-[44px]"
            />
          </div>
        )}

        {kind === 'seeded6' && (
          <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs text-indigo-300">
              <Dices className="h-4 w-4" aria-hidden="true" />
              <span>
                عدد ۶ رقمی ساخته‌شده با کد آزمایش <span dir="ltr" className="font-mono">{seed}</span>:
              </span>
            </div>
            <div dir="ltr" className="text-2xl font-mono font-bold text-sky-300 tracking-widest">
              {seeded6}
            </div>
          </div>
        )}

        {kind === 'custom' && (
          <div className="space-y-2">
            <label htmlFor="custom-pattern-input" className="block text-xs text-slate-200">
              دنباله عددی دلخواه خود را بنویسید:
            </label>
            <input
              id="custom-pattern-input"
              type="text"
              dir="ltr"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                onCompleteStep();
              }}
              maxLength={16}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200 min-h-[44px]"
            />
          </div>
        )}

        <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs text-slate-200">
              الگوی خروجی ({formatFaNumber(activePattern.length)} رقم):
            </span>
            <div dir="ltr" className="text-xl font-mono font-bold text-slate-50">
              {isPatternReady ? activePattern : '—'}
            </div>
          </div>

          <button
            type="button"
            disabled={!isPatternReady}
            onClick={() => {
              onCompleteStep();
              onTestInPiSearch(activePattern);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition-colors min-h-[44px]"
          >
            <span>جستجوی این الگو در پی</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs text-slate-300">
          <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
            <input
              type="checkbox"
              checked={keepLocally}
              onChange={(e) => {
                setKeepLocally(e.target.checked);
                onCompleteStep();
              }}
              className="h-4 w-4 rounded border-slate-500 bg-[#0B1120] accent-sky-400"
            />
            <span>نگهداری موقت در حافظه این مرورگر</span>
          </label>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>پردازش کاملاً محلی و بدون ارسال داده</span>
          </span>
        </div>
      </div>

      {/* 3. One takeaway sentence */}
      <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-sm text-slate-100 leading-relaxed">
        <strong className="text-sky-300">نکته کلیدی: </strong>
        هر رقم اضافه در تاریخ یا شماره، تعداد حالت‌های هم‌طول را ۱۰ برابر می‌کند؛ پس قالب ۶ رقمی بسیار آسان‌تر از ۸ رقمی پیدا می‌شود.
      </div>

      {/* 4. Learn more */}
      <LearnMore title="بیشتر بدانید: مقایسه شانس قالب‌های ۶ و ۸ رقمی و حریم خصوصی">
        <p>
          برای مثال تاریخ <strong className="text-slate-50">۲ فروردین ۱۳۸۰</strong> را با قالب‌های مختلف بنویسید:
        </p>
        <div className="space-y-2 text-xs">
          {[
            { title: 'قالب ۸ رقمی کامل', code: exampleComparison.ddmmyyyy, odds: '۱ در ۱۰۰٬۰۰۰٬۰۰۰ در هر جایگاه' },
            { title: 'قالب ۶ رقمی کوتاه', code: exampleComparison.yymmdd, odds: '۱ در ۱٬۰۰۰٬۰۰۰ (۱۰۰ برابر آسان‌تر!)' },
          ].map((row) => (
            <div
              key={row.code}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2.5"
            >
              <div>
                <div className="text-slate-100 font-medium">{row.title}</div>
                <div className="text-slate-300 mt-0.5">{row.odds}</div>
              </div>
              <span dir="ltr" className="font-mono text-sm font-semibold text-sky-300">
                {row.code}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-300">
          تمام اعداد واردشده فقط درون مرورگر خودتان محاسبه می‌شوند و هیچ‌گاه در نشانی اشتراک‌گذاری آزمایش قرار نمی‌گیرند.
        </p>
      </LearnMore>
    </div>
  );
};
