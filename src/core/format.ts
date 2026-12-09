// Number formatting in the pt-BR style (decimal comma) with computing
// prefixes: k, M, G, T, P, E, Z, Y, R, Q. Past Q we switch to scientific
// notation ("1,23e33").
//
// Balances are TRUNCATED by default, never rounded up, so the counter never
// shows more than the player has. Rates (per second) and effects use
// `{ round: true }`, so 0,1999998 per second reads "0,2" and not "0,1".
import { D, type DecimalSource } from './decimal';

export const SI_PREFIXES = ['', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q'] as const;

const DECIMAL_SEPARATOR = ',';

export interface FormatOptions {
  /** Round to the nearest instead of truncating (for rates and effects). */
  round?: boolean;
}

/** Truncates or rounds `value` to `digits` decimals, tolerant of float noise (1.15 * 100 = 114.999…). */
function cut(value: number, digits: number, round: boolean): number {
  const factor = 10 ** digits;
  return round ? Math.round(value * factor) / factor : Math.floor(value * factor + 1e-9) / factor;
}

function withComma(value: number, digits: number, round: boolean): string {
  return cut(value, digits, round).toFixed(digits).replace('.', DECIMAL_SEPARATOR);
}

/**
 * Digits after the comma for a mantissa in [1, 1000).
 * Below 1000 (group 0): "0,2", "9,9", "5", "512". With a prefix: "1,25 k", "96,4 k", "512 k".
 */
function digitsFor(mantissa: number, group: number): number {
  if (group === 0) return mantissa < 10 ? 1 : 0;
  if (mantissa < 10) return 2;
  if (mantissa < 100) return 1;
  return 0;
}

/** Formats a mantissa, re-picking the digits when rounding crosses 10 or 100 (9,996 → "10,0"). */
function formatMantissa(mantissa: number, group: number, round: boolean): string {
  const digits = digitsFor(cut(mantissa, digitsFor(mantissa, group), round), group);
  const text = withComma(mantissa, digits, round);
  // Whole numbers below 10 read "5", not "5,0" (but "5,2" keeps its decimal).
  return group === 0 && text.endsWith(`${DECIMAL_SEPARATOR}0`) ? text.slice(0, -2) : text;
}

export interface FormattedParts {
  /** The number itself, e.g. "1,25". */
  value: string;
  /** SI prefix ("", "k", "M", …). Empty in scientific notation. */
  prefix: string;
}

/**
 * Splits a number into value and prefix, so callers can append units
 * ("1,25 MHz") or use the plain form ("1,25 M").
 */
export function formatParts(input: DecimalSource, options: FormatOptions = {}): FormattedParts {
  const round = options.round === true;
  let d = D(input);
  if (Number.isNaN(d.mantissa) || Number.isNaN(d.exponent)) return { value: '?', prefix: '' };

  const negative = d.sign() < 0;
  if (negative) d = d.neg();
  const sign = negative ? '−' : '';

  if (d.eq(0)) return { value: '0', prefix: '' };

  // Below 1000 there is no prefix (and small numbers have negative exponents).
  let group = d.exponent < 3 ? 0 : Math.floor(d.exponent / 3);
  let mantissa = group === 0 ? d.toNumber() : d.mantissa * 10 ** (d.exponent - group * 3);
  // Rounding (or float noise) can push the mantissa into the next group: 999,96 → "1,00 k".
  if (cut(mantissa, digitsFor(mantissa, group), round) >= 1000) {
    mantissa /= 1000;
    group += 1;
  }

  if (group >= SI_PREFIXES.length) {
    return { value: `${sign}${withComma(d.mantissa, 2, round)}e${d.exponent}`, prefix: '' };
  }

  return { value: sign + formatMantissa(mantissa, group, round), prefix: SI_PREFIXES[group] };
}

/** "96,4 k", "1,25 M", "512", "0,2", "1,00e33". */
export function formatNumber(input: DecimalSource, options: FormatOptions = {}): string {
  const { value, prefix } = formatParts(input, options);
  return prefix ? `${value} ${prefix}` : value;
}

/** Appends a unit after the prefix: formatUnit(1.25e6, 'Hz') → "1,25 MHz". */
export function formatUnit(input: DecimalSource, unit: string, options: FormatOptions = {}): string {
  const { value, prefix } = formatParts(input, options);
  return `${value} ${prefix}${unit}`;
}

/** A plain decimal with a comma, rounded: formatDecimal(0.45, 2) → "0,45"; trailing zeros dropped ("0,8"). */
export function formatDecimal(value: number, maxDigits = 2): string {
  const rounded = Number(value.toFixed(maxDigits));
  return String(rounded).replace('.', DECIMAL_SEPARATOR);
}

/**
 * Small quantities keep two significant digits ("0,0047"), so the datasheet
 * shows that a tiny wait is not zero. From 1 on, like formatNumber with rounding.
 */
export function formatSmall(value: number): string {
  if (value === 0) return '0';
  if (Math.abs(value) >= 1) return formatNumber(value, { round: true });
  return String(Number(value.toPrecision(2))).replace('.', DECIMAL_SEPARATOR);
}

/**
 * Mass from grams: "850 g", "3,4 kg", then tonnes with prefixes ("12 t",
 * "1,25 kt", "3,00 Mt"…), the way the industry writes big masses.
 */
export function formatMass(grams: DecimalSource, options: FormatOptions = {}): string {
  const g = D(grams);
  if (g.lt(1000)) return `${formatNumber(g, options)} g`;
  if (g.lt(1e6)) return `${formatNumber(g.div(1000), options)} kg`;
  return formatUnit(g.div(1e6), 't', options);
}

/** Frequencies are rounded: 1,6 Hz × 1,6 = "2,6 Hz". */
export function formatHz(hz: DecimalSource): string {
  return formatUnit(hz, 'Hz', { round: true });
}

/** 0.594 → "59%". Rounded, so 0.999999 reads "100%". */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/** Durations for the offline report: "45 s", "3 min 20 s", "1 h 05 min". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')} min`;
  if (minutes > 0) return `${minutes} min ${String(seconds).padStart(2, '0')} s`;
  return `${seconds} s`;
}
