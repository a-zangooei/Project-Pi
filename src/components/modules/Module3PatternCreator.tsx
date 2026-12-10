import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, Dices } from 'lucide-react';
import { buildDatePatternFormats, generateSeededSixDigitPattern } from '../../lib/patterns';
import { normalizeDigitInput } from '../../lib/piSearch';

interface Module3PatternCreatorProps {
  seed: string;
  onTestInPiSearch: (pattern: string) => void;
  onCompleteStep: () => void;
}

type PatternKind = 'birthday' | 'phone' | 'student' | 'seeded6' | 'custom';

const LOCAL_OPT_IN_KEY = 'pi_lab_optin_pattern';

export const Module3PatternCreator: React.FC<Module3PatternCreatorProps> = ({
  seed,
  onTestInPiSearch,
  onCompleteStep,
}) => {
  const [kind, setKind] = useState<PatternKind>('birthday');
  const [day, setDay] = useState<number>(12);
  const [month, setMonth] = useState<number>(5);
  const [year, setYear] = useState<number>(2005);
  const [selectedFormat, setSelectedFormat] = useState<'ddmmyyyy' | 'yyyymmdd' | 'ddmmyy' | 'yymmdd'>('ddmmyyyy');
  const [phoneInput, setPhoneInput] = useState<string>('0912345678');
  const [studentInput, setStudentInput] = useState<string>('9912345');
  const [customInput, setCustomInput] = useState<string>('137905');
  const [keepLocally, setKeepLocally] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(LOCAL_OPT_IN_KEY));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    onCompleteStep();
  }, [onCompleteStep]);

  const dateFormats = buildDatePatternFormats(day, month, year);
  const seeded6 = generateSeededSixDigitPattern(seed, 'module3-example');

  const activePattern = (() => {
    switch (kind) {
      case 'birthday':
        return dateFormats[selectedFormat];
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

  // Explicit opt-in local storage handling
  useEffect(() => {
    try {
      if (keepLocally && activePattern) {
        localStorage.setItem(LOCAL_OPT_IN_KEY, activePattern);
      } else {
        localStorage.removeItem(LOCAL_OPT_IN_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [keepLocally, activePattern]);

  const exampleComparison = buildDatePatternFormats(12, 5, 2005);

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <span className="text-sky-400 font-medium">بخش سوم</span>
          <span aria-hidden="true">·</span>
          <span>تبدیل اطلاعات روزمره به الگوهای عددی</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug text-balance">
          الگوهای خودتان را بسازید و قالب‌ها را مقایسه کنید
        </h1>
        <p className="text-slate-300 text-base leading-relaxed max-w-3xl">
          یک تاریخ یا شماره مشخص را می‌توان به شکل‌های گوناگونی به رشته رقم تبدیل کرد. هر قالب طول متفاوتی دارد و بنابراین شانس ظاهر شدن آن در پی یا در دنباله‌های تصادفی کاملاً فرق می‌کند.
        </p>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-medium text-emerald-300">حریم خصوصی و پردازش کاملاً محلی</p>
          <p>
            تمامی اعداد و تاریخ‌های واردشده در این بخش فقط در حافظه مرورگر شما پردازش می‌شوند، به هیچ سروری ارسال نمی‌شوند و در نشانی اشتراک‌گذاری آزمایش قرار نمی‌گیرند.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pattern Builder */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-400 block">نوع الگو را انتخاب کنید:</span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'birthday', label: 'تاریخ تولد' },
                { id: 'phone', label: 'شبه شماره تلفن' },
                { id: 'student', label: 'شماره دانشجویی' },
                { id: 'seeded6', label: 'عدد ۶ رقمی با بذر' },
                { id: 'custom', label: 'دنباله دلخواه' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setKind(tab.id as PatternKind)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors min-h-[38px] ${
                    kind === tab.id
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                      : 'bg-[#0B1120] text-slate-300 border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {kind === 'birthday' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="bday-day" className="block text-xs text-slate-400">روز (۱ تا ۳۱)</label>
                  <input
                    id="bday-day"
                    type="number"
                    min={1}
                    max={31}
                    dir="ltr"
                    value={day}
                    onChange={(e) => setDay(Number(e.target.value) || 1)}
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bday-month" className="block text-xs text-slate-400">ماه (۱ تا ۱۲)</label>
                  <input
                    id="bday-month"
                    type="number"
                    min={1}
                    max={12}
                    dir="ltr"
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value) || 1)}
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bday-year" className="block text-xs text-slate-400">سال (۴ رقمی)</label>
                  <input
                    id="bday-year"
                    type="number"
                    min={1000}
                    max={9999}
                    dir="ltr"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value) || 2000)}
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs text-slate-400">قالب چینش ارقام تاریخ:</span>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'ddmmyyyy', label: 'DDMMYYYY (۸ رقمی)', val: dateFormats.ddmmyyyy },
                    { id: 'yyyymmdd', label: 'YYYYMMDD (۸ رقمی)', val: dateFormats.yyyymmdd },
                    { id: 'ddmmyy', label: 'DDMMYY (۶ رقمی)', val: dateFormats.ddmmyy },
                    { id: 'yymmdd', label: 'YYMMDD (۶ رقمی)', val: dateFormats.yymmdd },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setSelectedFormat(fmt.id as typeof selectedFormat)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-colors min-h-[42px] ${
                        selectedFormat === fmt.id
                          ? 'border-indigo-400 bg-indigo-500/15 text-slate-100'
                          : 'border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span>{fmt.label}</span>
                      <span dir="ltr" className="font-mono text-sky-300 font-semibold">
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
              <label htmlFor="phone-pattern-input" className="block text-xs text-slate-400">
                نمونه شماره فرضی یا بخشی از شماره (مثلاً ۶ یا ۸ رقم پایانی):
              </label>
              <input
                id="phone-pattern-input"
                type="text"
                dir="ltr"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                maxLength={14}
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200"
              />
            </div>
          )}

          {kind === 'student' && (
            <div className="space-y-2">
              <label htmlFor="student-pattern-input" className="block text-xs text-slate-400">
                شماره دانشجویی یا کد عددی نمونه:
              </label>
              <input
                id="student-pattern-input"
                type="text"
                dir="ltr"
                value={studentInput}
                onChange={(e) => setStudentInput(e.target.value)}
                maxLength={14}
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200"
              />
            </div>
          )}

          {kind === 'seeded6' && (
            <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs text-indigo-300">
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>الگوی ۶ رقمی بازتولیدشده از بذر <span dir="ltr" className="font-mono">{seed}</span>:</span>
              </div>
              <div dir="ltr" className="text-2xl font-mono font-bold text-sky-300 tracking-widest">
                {seeded6}
              </div>
              <p className="text-xs text-slate-400">
                هر فردی که همین بذر را وارد کند، دقیقاً همین عدد ۶ رقمی را می‌بیند.
              </p>
            </div>
          )}

          {kind === 'custom' && (
            <div className="space-y-2">
              <label htmlFor="custom-pattern-input" className="block text-xs text-slate-400">
                دنباله عددی دلخواه خود را بنویسید:
              </label>
              <input
                id="custom-pattern-input"
                type="text"
                dir="ltr"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                maxLength={16}
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-base font-mono text-sky-200"
              />
            </div>
          )}

          <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs text-slate-400">الگوی خروجی فعلی ({activePattern.length} رقم):</span>
              <div dir="ltr" className="text-xl font-mono font-bold text-slate-100">
                {activePattern || '—'}
              </div>
            </div>

            <button
              type="button"
              disabled={!activePattern || !/^[0-9]+$/.test(activePattern)}
              onClick={() => onTestInPiSearch(activePattern)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition-colors min-h-[42px]"
            >
              <span>جستجوی این الگو در ۱۰۰٬۰۰۰ رقم پی</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-400 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={keepLocally}
              onChange={(e) => setKeepLocally(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-[#0B1120] accent-sky-400"
            />
            <span>نگهداری موقت آخرین الگوی ساخته شده فقط در حافظه این مرورگر (پیش‌فرض خاموش)</span>
          </label>
        </div>

        {/* Educational Explanation Card */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111A2E] p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            چرا یک تاریخ چند شانس مختلف دارد؟
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            تاریخ <strong className="text-slate-100">۱۲ مه ۲۰۰۵</strong> را در نظر بگیرید. بسته به اینکه سال را کامل یا دو رقمی بنویسید و روز یا سال را اول بگذارید، الگوهای کاملاً متفاوتی به‌دست می‌آید:
          </p>

          <div className="space-y-2.5 text-xs">
            {[
              { title: 'روز-ماه-سال کامل (DDMMYYYY)', code: exampleComparison.ddmmyyyy, odds: '۱ در ۱۰۰٬۰۰۰٬۰۰۰ در هر موقعیت' },
              { title: 'سال-ماه-روز کامل (YYYYMMDD)', code: exampleComparison.yyyymmdd, odds: '۱ در ۱۰۰٬۰۰۰٬۰۰۰ در هر موقعیت' },
              { title: 'روز-ماه-سال کوتاه (DDMMYY)', code: exampleComparison.ddmmyy, odds: '۱ در ۱٬۰۰۰٬۰۰۰ (۱۰۰ برابر آسان‌تر!)' },
              { title: 'سال-ماه-روز کوتاه (YYMMDD)', code: exampleComparison.yymmdd, odds: '۱ در ۱٬۰۰۰٬۰۰۰' },
            ].map((row) => (
              <div
                key={row.code}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0B1120] px-3 py-2.5"
              >
                <div>
                  <div className="text-slate-200 font-medium">{row.title}</div>
                  <div className="text-slate-400 mt-0.5">{row.odds}</div>
                </div>
                <span dir="ltr" className="font-mono text-sm font-semibold text-sky-300">
                  {row.code}
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            هر رقم اضافه، تعداد الگوهای هم‌طول ممکن را ۱۰ برابر می‌کند؛ بنابراین کوتاه‌تر نوشتن تاریخ یا جستجوی چند قالب هم‌زمان، شانس دیدن نتیجه را به‌شدت تغییر می‌دهد.
          </p>
        </div>
      </div>
    </div>
  );
};
