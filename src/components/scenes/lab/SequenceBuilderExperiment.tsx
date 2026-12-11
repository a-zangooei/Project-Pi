import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  BUILDER_LENGTH_PRESETS,
  BUILDER_PATTERN_PRESETS,
  BUILDER_TYPE_LABELS,
  BUILDER_UNIT_PRESETS,
  DEFAULT_BUILDER_LENGTH,
  inspectCustomSequence,
  MAX_BUILDER_LENGTH,
  MIN_BUILDER_LENGTH,
  type BuilderSequenceType,
  type FinalLabSessionSnapshots,
} from '../../../lib/finalLab';
import { formatFaNumber } from '../../../lib/persianFormat';
import { CenteredDigitRibbon, ScientificBoundaryNote } from '../../stage';

interface SequenceBuilderExperimentProps {
  seed: string;
  reducedMotion: boolean;
  onSnapshot: (snapshot: NonNullable<FinalLabSessionSnapshots['sequenceBuilder']>) => void;
}

const SEQUENCE_TYPES: readonly BuilderSequenceType[] = ['constant', 'repeating', 'random'];
const CONSTANT_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export const SequenceBuilderExperiment: React.FC<SequenceBuilderExperimentProps> = ({
  seed,
  reducedMotion,
  onSnapshot,
}) => {
  const unitInputId = useId();
  const patternInputId = useId();
  const lengthSliderId = useId();

  const [sequenceType, setSequenceType] = useState<BuilderSequenceType>('repeating');
  const [constantDigit, setConstantDigit] = useState('1');
  const [repeatingUnit, setRepeatingUnit] = useState('10');
  const [length, setLength] = useState<number>(DEFAULT_BUILDER_LENGTH);
  const [rawPattern, setRawPattern] = useState('1010');
  const [runNumber, setRunNumber] = useState(1);
  const [matchCursor, setMatchCursor] = useState(0);

  const activeUnit = sequenceType === 'constant' ? constantDigit : repeatingUnit;

  const inspection = useMemo(
    () =>
      inspectCustomSequence({
        seed,
        sequenceType,
        rawUnit: activeUnit,
        length,
        rawPattern,
        runNumber,
      }),
    [seed, sequenceType, activeUnit, length, rawPattern, runNumber]
  );

  useEffect(() => {
    setMatchCursor(0);
  }, [sequenceType, activeUnit, length, rawPattern, runNumber, seed]);

  useEffect(() => {
    if (!inspection.isValid) return;
    onSnapshot({
      sequenceType: inspection.sequenceType,
      sequenceLabelFa: inspection.sequenceLabelFa,
      pattern: inspection.pattern,
      found: inspection.found,
      firstPosition1Based: inspection.firstPosition1Based,
      totalMatches: inspection.totalMatches,
      examinedLength: inspection.examinedLength,
    });
  }, [
    inspection.isValid,
    inspection.sequenceType,
    inspection.sequenceLabelFa,
    inspection.pattern,
    inspection.found,
    inspection.firstPosition1Based,
    inspection.totalMatches,
    inspection.examinedLength,
    onSnapshot,
  ]);

  const handleReset = () => {
    setSequenceType('repeating');
    setConstantDigit('1');
    setRepeatingUnit('10');
    setLength(DEFAULT_BUILDER_LENGTH);
    setRawPattern('1010');
    setRunNumber(1);
    setMatchCursor(0);
  };

  const matchCount = inspection.matchIndices.length;
  const safeCursor = matchCount > 0 ? Math.min(matchCursor, matchCount - 1) : 0;
  const currentMatchStart =
    inspection.found && matchCount > 0 ? inspection.matchIndices[safeCursor] : null;

  return (
    <div
      data-testid="lab-exp-sequence-builder"
      className="rounded-2xl border border-slate-800/85 bg-[#111726]/70 p-5 sm:p-7 space-y-6"
    >
      {/* Header row with single Reset control */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA]">
            دنبالهٔ خودت را بساز
          </h2>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            نوع دنباله و طول آن را تعیین کن و ببین الگوی عددیِ دلخواهت در آن ظاهر می‌شود یا نه.
          </p>
        </div>

        <button
          type="button"
          data-testid="lab-builder-reset"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0A0E17] px-3.5 py-2 text-xs font-medium text-[#C7CDD8] hover:border-slate-600 hover:text-[#F4F1EA] transition-colors min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>شروع دوباره</span>
        </button>
      </div>

      {/* Controls */}
      <div className="space-y-5 border-t border-slate-800/70 pt-5">
        {/* Sequence type segmented control */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#939CAD]">۱. نوع دنباله</span>
          <div
            role="group"
            aria-label="انتخاب نوع دنباله"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#070A12] p-1.5"
          >
            {SEQUENCE_TYPES.map((type) => {
              const active = sequenceType === type;
              return (
                <button
                  key={type}
                  type="button"
                  data-testid={`lab-builder-type-${type}`}
                  aria-pressed={active}
                  onClick={() => setSequenceType(type)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'text-[#C7CDD8] hover:text-[#F4F1EA]'
                  }`}
                >
                  {BUILDER_TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rule detail matching active sequence type */}
        {sequenceType === 'constant' && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#939CAD]">
              رقمِ تکراریِ ثابت (۰ تا ۹)
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="انتخاب رقم ثابت">
              {CONSTANT_DIGITS.map((digit) => {
                const active = constantDigit === digit;
                return (
                  <button
                    key={digit}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setConstantDigit(digit)}
                    className={`h-11 w-11 rounded-lg border font-mono text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-[#F4F1EA] font-bold'
                        : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                    }`}
                  >
                    {digit}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sequenceType === 'repeating' && (
          <div className="space-y-2.5">
            <label htmlFor={unitInputId} className="block text-xs font-medium text-[#939CAD]">
              بخش تکراری (۱ تا ۱۲ رقم)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={unitInputId}
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                data-testid="lab-builder-unit-input"
                value={repeatingUnit}
                onChange={(e) => setRepeatingUnit(e.target.value)}
                placeholder="مثلاً 10 یا 123"
                className="w-44 rounded-xl border border-slate-700/90 bg-[#070A12] px-3.5 py-2.5 font-mono text-base text-[#F4F1EA] text-left min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              />
              {BUILDER_UNIT_PRESETS.map((preset) => {
                const active = repeatingUnit.trim() === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRepeatingUnit(preset)}
                    className={`rounded-lg border px-3 py-2 font-mono text-xs tabular-nums transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                        : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sequenceType === 'random' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#070A12] px-4 py-3 text-xs sm:text-sm text-[#C7CDD8]">
            <span>
              دنبالهٔ تصادفیِ مستقل و یکنواخت از رقم‌های ۰ تا ۹ ·{' '}
              <strong className="text-[#F4F1EA] tabular-nums">
                اجرای {formatFaNumber(runNumber)}
              </strong>{' '}
              (بذر{' '}
              <span dir="ltr" className="font-mono text-sky-300">
                {seed}
              </span>
              )
            </span>
            <button
              type="button"
              data-testid="lab-builder-new-random"
              onClick={() => setRunNumber((r) => r + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/12 px-3.5 py-2 text-xs font-medium text-sky-100 hover:bg-sky-500/20 transition-colors min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تولید اجرای تصادفی تازه</span>
            </button>
          </div>
        )}

        {/* Sequence length & target pattern */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor={lengthSliderId} className="font-medium text-[#939CAD]">
                ۲. طول دنبالهٔ بررسی‌شده
              </label>
              <span className="font-semibold text-[#F4F1EA] tabular-nums">
                {formatFaNumber(length)} رقم
              </span>
            </div>
            <input
              id={lengthSliderId}
              type="range"
              dir="ltr"
              min={MIN_BUILDER_LENGTH}
              max={MAX_BUILDER_LENGTH}
              step={10}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer h-2"
            />
            <div className="flex flex-wrap gap-1.5">
              {BUILDER_LENGTH_PRESETS.map((preset) => {
                const active = length === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`lab-builder-len-${preset}`}
                    aria-pressed={active}
                    onClick={() => setLength(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs tabular-nums transition-colors min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? 'border-sky-400/80 bg-sky-500/15 text-[#F4F1EA] font-semibold'
                        : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                    }`}
                  >
                    {formatFaNumber(preset)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label htmlFor={patternInputId} className="block text-xs font-medium text-[#939CAD]">
              ۳. الگوی موردنظر برای جست‌وجو (تا ۱۶ رقم)
            </label>
            <input
              id={patternInputId}
              type="text"
              inputMode="numeric"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              data-testid="lab-builder-pattern-input"
              value={rawPattern}
              onChange={(e) => setRawPattern(e.target.value)}
              placeholder="مثلاً 111 یا 1010 یا 77"
              className="w-full rounded-xl border border-slate-700/90 bg-[#070A12] px-3.5 py-2.5 font-mono text-base text-[#F4F1EA] text-left min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            />
            <div className="flex flex-wrap gap-1.5">
              {BUILDER_PATTERN_PRESETS.map((preset) => {
                const active = inspection.isValid && inspection.pattern === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRawPattern(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-semibold'
                        : 'border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Output */}
      <div className="space-y-4 border-t border-slate-800/70 pt-5">
        {!inspection.isValid ? (
          <div
            role="alert"
            data-testid="lab-builder-error"
            className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-400/35 px-4 py-3 text-sm text-rose-100"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{inspection.validationError}</span>
          </div>
        ) : (
          <>
            <CenteredDigitRibbon
              digits={inspection.digits}
              highlightStart={currentMatchStart}
              highlightLength={inspection.pattern.length}
              cursorIndex={currentMatchStart === null ? 0 : undefined}
              highlightTone="discovery"
              reducedMotion={reducedMotion}
              testId="lab-builder-ribbon"
            />

            {matchCount > 1 && (
              <div className="flex items-center justify-between gap-2 text-xs text-[#939CAD]">
                <span className="tabular-nums">
                  تطابق نمایش‌داده‌شده در جایگاه{' '}
                  <strong className="text-[#F4F1EA]">
                    {formatFaNumber((currentMatchStart ?? 0) + 1)}
                  </strong>
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="تطابق قبلی"
                    onClick={() =>
                      setMatchCursor((c) => (c - 1 + matchCount) % matchCount)
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="px-1.5 tabular-nums text-[#C7CDD8]">
                    {formatFaNumber(safeCursor + 1)} از {formatFaNumber(matchCount)}
                  </span>
                  <button
                    type="button"
                    aria-label="تطابق بعدی"
                    onClick={() => setMatchCursor((c) => (c + 1) % matchCount)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070A12] text-[#C7CDD8] hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Required 5 structured readout fields (unboxed hairline definition grid) */}
            <dl
              data-testid="lab-builder-result"
              className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-3 border-y border-slate-800/70 py-4 text-xs sm:text-sm"
            >
              <div className="space-y-1">
                <dt className="text-[#939CAD]">نوع دنباله</dt>
                <dd className="font-semibold text-[#F4F1EA]">{inspection.sequenceLabelFa}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#939CAD]">الگوی موردنظر</dt>
                <dd dir="ltr" className="font-mono font-bold text-amber-300 text-right tabular-nums">
                  {inspection.pattern}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#939CAD]">وضعیت</dt>
                <dd
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    inspection.found ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {inspection.found ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>پیدا شد</span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>پیدا نشد</span>
                    </>
                  )}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#939CAD]">محل وقوع</dt>
                <dd className="font-semibold text-[#F4F1EA] tabular-nums">
                  {inspection.found && inspection.firstPosition1Based !== null
                    ? `جایگاه ${formatFaNumber(inspection.firstPosition1Based)} (${formatFaNumber(inspection.totalMatches)} بار)`
                    : '—'}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[#939CAD]">طول بررسی‌شده</dt>
                <dd className="font-semibold text-[#F4F1EA] tabular-nums">
                  {formatFaNumber(inspection.examinedLength)} رقم
                </dd>
              </div>
            </dl>

            <p className="text-sm text-[#C7CDD8] leading-relaxed">{inspection.ruleNoteFa}</p>
          </>
        )}

        <ScientificBoundaryNote title="محدودهٔ این آزمایش">
          در دنباله‌های ثابت و تکراری می‌توان از روی قاعده دربارهٔ کل دنبالهٔ بی‌نهایت هم حکم داد؛ اما در دنبالهٔ تصادفی، نتیجه فقط مربوط به همین پیشوند محدود و همین اجرای مشخص است.
        </ScientificBoundaryNote>
      </div>
    </div>
  );
};
