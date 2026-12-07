// Thin wrapper around break_infinity.js so the rest of the code imports
// big numbers from a single place.
import Decimal from 'break_infinity.js';

export { Decimal };

/** Anything that can be turned into a Decimal. */
export type DecimalSource = Decimal | number | string;

/** Shorthand constructor: `D(10)`, `D('1e50')`, `D(other)`. */
export function D(value: DecimalSource): Decimal {
  return value instanceof Decimal ? value : new Decimal(value);
}

export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);
