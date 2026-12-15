// The loss × compute chart of the AI era, as pure numbers (no DOM): where a
// training run sits, and the frontier of each architecture. Both axes are
// logarithmic. The y axis is the part of the loss a model can still learn
// (loss − floor), so each power law is a straight line and the end of the
// era, where the loss creeps toward the floor, is not squeezed at the bottom.
import { IA_BALANCE as B } from './balance';

/** Operations of a training run, 10¹⁴ … 10²⁶ (the first model is 1,2 × 10¹⁴). */
export const OPS_RANGE = { minLog: 14, maxLog: 26 } as const;
/** The reducible loss, 0,1 … 20 (the first model is about 15). */
export const REDUCIBLE_RANGE = { min: 0.1, max: 20 } as const;

/** 0 … 1 along the x axis. */
export function xOf(ops: number): number {
  const x = (Math.log10(Math.max(ops, 1)) - OPS_RANGE.minLog) / (OPS_RANGE.maxLog - OPS_RANGE.minLog);
  return Math.min(1, Math.max(0, x));
}

/** 0 (bottom, the floor) … 1 (top) along the y axis. */
export function yOf(loss: number): number {
  const reducible = Math.min(REDUCIBLE_RANGE.max, Math.max(REDUCIBLE_RANGE.min, loss - B.law.floor));
  const lo = Math.log10(REDUCIBLE_RANGE.min);
  return (Math.log10(reducible) - lo) / (Math.log10(REDUCIBLE_RANGE.max) - lo);
}

/** The loss of a model of P parameters trained on D tokens, with an architecture's factor. */
export function lossOf(params: number, tokens: number, architectureFactor: number): number {
  const law = B.law;
  return law.floor + architectureFactor * (law.a / params ** law.alpha + law.b / tokens ** law.beta);
}

/**
 * The frontier of an architecture: for each budget of operations, the loss
 * with 20 tokens per parameter (6 × P × 20P = ops). Points as [ops, loss].
 */
export function frontier(architectureFactor: number, points = 41): [number, number][] {
  return Array.from({ length: points }, (_, i) => {
    const ops = 10 ** (OPS_RANGE.minLog + (i / (points - 1)) * (OPS_RANGE.maxLog - OPS_RANGE.minLog));
    const params = Math.sqrt(ops / 120);
    return [ops, lossOf(params, 20 * params, architectureFactor)];
  });
}

/** The y ticks: losses worth labelling. */
export const LOSS_TICKS = [17, 10, 5, 3, 2.5, 2] as const;
/** The x ticks: powers of ten of the operations. */
export const OPS_TICKS = [14, 17, 20, 23, 26] as const;
