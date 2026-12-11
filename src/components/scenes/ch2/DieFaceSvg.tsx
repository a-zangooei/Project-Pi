import React from 'react';

interface DieFaceSvgProps {
  value: number;
  highlightSix?: boolean;
  size?: 'md' | 'lg';
  reducedMotion?: boolean;
}

const PIP_POSITIONS: Record<number, readonly [number, number][]> = {
  1: [[48, 48]],
  2: [
    [28, 28],
    [68, 68],
  ],
  3: [
    [28, 28],
    [48, 48],
    [68, 68],
  ],
  4: [
    [28, 28],
    [68, 28],
    [28, 68],
    [68, 68],
  ],
  5: [
    [28, 28],
    [68, 28],
    [48, 48],
    [28, 68],
    [68, 68],
  ],
  6: [
    [28, 26],
    [68, 26],
    [28, 48],
    [68, 48],
    [28, 70],
    [68, 70],
  ],
};

/**
 * Tactile rounded SVG die face with standard pip geometry.
 * Warmly highlights face 6 so hits stand out at a glance.
 */
export const DieFaceSvg: React.FC<DieFaceSvgProps> = ({
  value,
  highlightSix = true,
  size = 'lg',
  reducedMotion = false,
}) => {
  const safeValue = Math.max(1, Math.min(6, Math.round(value)));
  const isSix = highlightSix && safeValue === 6;
  const pips = PIP_POSITIONS[safeValue] ?? PIP_POSITIONS[1];
  const dims = size === 'lg' ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-16 w-16';

  return (
    <svg
      viewBox="0 0 96 96"
      role="img"
      aria-label={`وجه تاس برابر با ${safeValue}`}
      className={`${dims} shrink-0 select-none ${
        reducedMotion ? '' : 'transition-transform duration-200'
      }`}
    >
      <rect
        x="4"
        y="4"
        width="88"
        height="88"
        rx="20"
        fill={isSix ? '#1F1A0D' : '#121A2B'}
        stroke={isSix ? '#FBBF24' : '#38BDF8'}
        strokeOpacity={isSix ? 0.9 : 0.45}
        strokeWidth="3"
      />
      <rect
        x="9"
        y="9"
        width="78"
        height="78"
        rx="16"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.07"
        strokeWidth="1.5"
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={isSix ? 7.8 : 7.4}
          fill={isSix ? '#FBBF24' : '#F4F1EA'}
        />
      ))}
    </svg>
  );
};
