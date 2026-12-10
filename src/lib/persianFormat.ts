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
  if (pct === 0) {
    return `${formatFaNumber(0)}٪`;
  }
  if (pct > 0 && pct < 0.01) {
    const small = new Intl.NumberFormat('fa-IR', {
      maximumSignificantDigits: 2,
    }).format(pct);
    return `${small}٪`;
  }
  const formatted = new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(pct);
  return `${formatted}٪`;
}

export function formatScientificProbability(probability: number): string {
  if (probability <= 0) return formatFaNumber(0);
  if (probability >= 0.001) {
    return formatPercentFa(probability, 2);
  }
  const denom = Math.round(1 / probability);
  if (denom > 0 && Math.abs(1 / denom - probability) < probability * 1e-6) {
    return `۱ در ${formatFaNumber(denom)}`;
  }
  const pct = probability * 100;
  return `${new Intl.NumberFormat('fa-IR', { maximumSignificantDigits: 2 }).format(pct)}٪`;
}
