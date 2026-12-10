/**
 * Formatting utilities for Persian RTL + LTR numbers and scientific probabilities
 */

export function formatFaNumber(value: number, maxFractionDigits = 0): string {
  return new Intl.NumberFormat('fa-IR', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatPercentFa(probability: number, decimals = 2): string {
  const pct = probability * 100;
  if (pct > 0 && pct < 0.01) {
    return `${pct.toExponential(2)}%`;
  }
  return `${pct.toFixed(decimals)}%`;
}

export function formatScientificProbability(probability: number): string {
  if (probability === 0) return '0';
  if (probability >= 0.001) {
    return `${(probability * 100).toFixed(3)}%`;
  }
  const exp = Math.floor(Math.log10(probability));
  const mantissa = probability / Math.pow(10, exp);
  return `${mantissa.toFixed(2)} × 10^(${exp})`;
}
