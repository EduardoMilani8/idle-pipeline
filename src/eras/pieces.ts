// Frozen pieces: what a finished era hands to the next ones, and how much it
// counts there. Kept apart from both eras so neither imports the other's
// rules (the processor only needs to know what a wafer is worth).
//
// Like a foreign key with a default: if the piece is missing (an old save, or
// a test that starts in the processor), it counts as the minimum one.
import type { EraResult, EraResults } from '../core/era';
import { MATERIA_ERA_ID } from './materia/logic';

/** The wafer from Era 0: the minimum to leave it is 9 nines and 300 mm (it changes nothing). */
export const WAFER = {
  baseNines: 9,
  /** In Era 1, each nine above the minimum multiplies the defects per transistor by this. */
  defectsPerExtraNine: 0.8,
  /** Area grows with the square of the diameter: more copies per exposure in Era 1. */
  baseMm: 300,
  /** Saves that skipped Era 1 (already in the processor): ×1,25 production per extra nine. */
  perNine: 1.25,
} as const;

export interface WaferPiece {
  nines: number;
  waferMm: number;
}

/** The wafer frozen at the end of Era 0, if there is one. */
export function readWafer(results: EraResults): WaferPiece | null {
  const piece: EraResult | undefined = results[MATERIA_ERA_ID];
  if (!piece || !(piece.nines > 0) || !(piece.waferMm > 0)) return null;
  return { nines: piece.nines, waferMm: piece.waferMm };
}

/** What the wafer does in Era 1: fewer defects (purity) and more copies (area). ×1 for the minimum. */
export function waferInFab(piece: WaferPiece | null): { defects: number; copies: number } {
  if (!piece) return { defects: 1, copies: 1 };
  return {
    defects: WAFER.defectsPerExtraNine ** Math.max(0, piece.nines - WAFER.baseNines),
    copies: Math.max(1, (piece.waferMm / WAFER.baseMm) ** 2),
  };
}

/**
 * What a wafer multiplies in the processor when the save skipped Era 1
 * (it reached the processor before v0.3): ×1,25 per extra nine × (diameter ÷ 300)².
 */
export function waferBonus(piece: WaferPiece | null): number {
  if (!piece) return 1;
  const nines = WAFER.perNine ** Math.max(0, piece.nines - WAFER.baseNines);
  const area = Math.max(1, (piece.waferMm / WAFER.baseMm) ** 2);
  return nines * area;
}
