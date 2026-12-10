// Computes and cross-verifies 100,000 decimal digits of Pi using BigInt fixed-point arithmetic.
// Primary formula: Störmer's Machin-like formula:
//   pi / 4 = 44 * atan(1/57) + 7 * atan(1/239) - 12 * atan(1/682) + 24 * atan(1/12943)
// Cross-verification formula (for independent check): Machin's formula:
//   pi / 4 = 4 * atan(1/5) - atan(1/239)

import fs from 'node:fs';
import path from 'node:path';

function arccotBigInt(x, unity) {
  const x2 = BigInt(x) * BigInt(x);
  let term = unity / BigInt(x);
  let sum = term;
  let k = 1n;
  while (term !== 0n) {
    term = term / x2;
    if (term === 0n) break;
    const denom = 2n * k + 1n;
    const add = term / denom;
    if (add === 0n) break;
    if (k % 2n === 1n) {
      sum -= add;
    } else {
      sum += add;
    }
    k += 1n;
  }
  return sum;
}

function computePiStormer(digits) {
  const guard = 24;
  const unity = 10n ** BigInt(digits + guard);
  const pi4 =
    44n * arccotBigInt(57, unity) +
    7n * arccotBigInt(239, unity) -
    12n * arccotBigInt(682, unity) +
    24n * arccotBigInt(12943, unity);
  const pi = 4n * pi4;
  const s = pi.toString();
  // s[0] is '3', next `digits` characters are decimals
  return s.slice(1, 1 + digits);
}

function computePiMachin(digits) {
  const guard = 24;
  const unity = 10n ** BigInt(digits + guard);
  const pi4 = 4n * arccotBigInt(5, unity) - arccotBigInt(239, unity);
  const pi = 4n * pi4;
  const s = pi.toString();
  return s.slice(1, 1 + digits);
}

const TARGET_DIGITS = 100000;
console.log(`Computing ${TARGET_DIGITS} decimal digits of Pi via Störmer's formula...`);
const t0 = Date.now();
const stormerDecimals = computePiStormer(TARGET_DIGITS);
console.log(`Störmer finished in ${Date.now() - t0}ms`);

// Cross-check first 2,000 digits with Machin's formula
const machin2k = computePiMachin(2000);
if (stormerDecimals.slice(0, 2000) !== machin2k) {
  throw new Error('Cross-check mismatch between Störmer and Machin formulas!');
}

// Known checkpoints
const expectedFirst50 = '14159265358979323846264338327950288419716939937510';
if (stormerDecimals.slice(0, 50) !== expectedFirst50) {
  throw new Error('First 50 digits verification failed!');
}
// Feynman point: 999999 starts at 1-based decimal position 762 (0-based index 761)
if (stormerDecimals.slice(761, 767) !== '999999') {
  throw new Error('Feynman point verification failed!');
}
// Cross-check last 100 digits by computing 100,000 digits via Machin too (takes ~2s)
console.log('Cross-verifying all 100,000 digits with Machin formula...');
const t1 = Date.now();
const machinFull = computePiMachin(TARGET_DIGITS);
console.log(`Machin finished in ${Date.now() - t1}ms`);
if (stormerDecimals !== machinFull) {
  throw new Error('Full 100,000-digit cross-verification mismatch!');
}

const outPath = path.resolve(process.cwd(), 'src/data/piDigits.ts');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const fileContent = `// Genuine decimal digits of Pi (excluding the leading "3.")
// Length: ${TARGET_DIGITS} decimal digits.
// Computed and cross-verified independently with Störmer's and Machin's arctan formulas (BigInt fixed-point).
// Note: Position 1 corresponds to the first decimal digit ('1' in 3.14159...).

export const PI_DIGITS_COUNT = ${TARGET_DIGITS};
export const PI_DATASET_SOURCE = 'محاسبه دقیق ریاضی با فرمول‌های مستقل استورمر و ماشین (۱۰۰٬۰۰۰ رقم اعشار)';
export const PI_DECIMAL_DIGITS = ${JSON.stringify(stormerDecimals)};
`;

fs.writeFileSync(outPath, fileContent, 'utf8');
console.log(`Successfully wrote verified ${TARGET_DIGITS} digits to ${outPath}`);
