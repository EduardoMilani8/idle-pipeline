// Timing of the Era 1 animations, derived from the real stats:
//
// - The UV light flashes at the lamp's real rate while it is slow enough to
//   see (1 exposure/s…), then at a readable pace.
// - Each flash prints one exposure field on the wafer. The field covers more
//   chips as the lens shrinks the transistors (more copies per exposure),
//   and the stepper walks the wafer in a serpentine, like a real one.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).

export const TRANSISTOR_MOTION = {
  /** Seconds between flashes: the real ones, within these limits. */
  minFlashSeconds: 0.3,
  maxFlashSeconds: 1.2,
  /** Chips per side of the exposure field, at most. */
  maxFieldSide: 4,
} as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Seconds between two flashes of the lamp. */
export function flashSeconds(exposuresPerSecond: number): number {
  if (!(exposuresPerSecond > 0)) return TRANSISTOR_MOTION.maxFlashSeconds;
  return clamp(1 / exposuresPerSecond, TRANSISTOR_MOTION.minFlashSeconds, TRANSISTOR_MOTION.maxFlashSeconds);
}

/** Chips per side of one exposure field: about √copies, from 1 to 4. */
export function fieldSide(copies: number): number {
  return clamp(Math.round(Math.sqrt(Math.max(1, copies))), 1, TRANSISTOR_MOTION.maxFieldSide);
}

/**
 * The fields the stepper exposes, in order: rows of `side × side` chips on an
 * `n × n` grid, left to right and then right to left (serpentine). Fields
 * with no chip on the wafer are skipped.
 */
export function stepperPath(n: number, side: number, hasChip: (row: number, col: number) => boolean): { row: number; col: number }[] {
  const path: { row: number; col: number }[] = [];
  const starts = Array.from({ length: Math.ceil(n / side) }, (_, i) => i * side);
  starts.forEach((row, r) => {
    const cols = r % 2 === 0 ? starts : [...starts].reverse();
    for (const col of cols) {
      let any = false;
      for (let dr = 0; dr < side && !any; dr++) for (let dc = 0; dc < side && !any; dc++) any = hasChip(row + dr, col + dc);
      if (any) path.push({ row, col });
    }
  });
  return path;
}

/** The exposure field jumping from one position to the next, one per flash. */
export function stepperKeyframes(points: { x: number; y: number }[]): Keyframe[] {
  if (points.length === 0) return [];
  return [...points, points[0]].map((p, i, all) => ({
    offset: i / (all.length - 1),
    transform: `translate(${p.x}px, ${p.y}px)`,
    easing: 'steps(1, end)',
  }));
}

/** One flash: the light comes on fast and fades. */
export const FLASH: Keyframe[] = [
  { opacity: 0.35 },
  { opacity: 1, offset: 0.08 },
  { opacity: 0.35, offset: 0.45 },
  { opacity: 0.35 },
];

/** The field on the wafer lights up with the flash. */
export const FIELD_FLASH: Keyframe[] = [
  { fillOpacity: 0.15 },
  { fillOpacity: 0.6, offset: 0.08 },
  { fillOpacity: 0.15, offset: 0.5 },
  { fillOpacity: 0.15 },
];

/** A click: the switch lever goes over and back. */
export const LEVER_FLIP: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-60deg)', offset: 0.4 }, { transform: 'rotate(0deg)' }];

/** Dust drifting in the air (each particle with its own delay). */
export const DUST_DRIFT: Keyframe[] = [
  { transform: 'translate(0px, 0px)' },
  { transform: 'translate(7px, -9px)', offset: 0.35 },
  { transform: 'translate(-5px, 5px)', offset: 0.7 },
  { transform: 'translate(0px, 0px)' },
];
