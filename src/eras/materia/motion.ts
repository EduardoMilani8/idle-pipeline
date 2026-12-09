// Timing of the Era 0 animations, derived from the real stats:
//
// - Material rides the conveyor at the line's pace: the more silicon per
//   second, the faster it goes (on a log scale, within readable limits).
// - Material piles up in front of the bottleneck: the faster the stations
//   before it, the bigger the pile. No pile when nothing upstream outpaces it.
// - On its way the material changes: sand, raw silicon, polysilicon.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { STATIONS, type Station } from './balance';

export const MATERIA_MOTION = {
  /** Seconds for one piece to cross the whole conveyor, at `slowAt` g/s and below… */
  slowSeconds: 10,
  slowAt: 1,
  /** …and at `fastAt` g/s and above. */
  fastSeconds: 3,
  fastAt: 1e4,
  /** Pieces on the conveyor at once. */
  pieces: 9,
  /** Grains in front of the bottleneck: per doubling of the upstream surplus, and at most. */
  grainsPerDoubling: 3,
  maxGrains: 12,
} as const;

/** The colours a piece takes after each station (sand, raw silicon, polysilicon). */
export const PIECE_COLORS = {
  sand: '#E2C98F',
  raw: '#6F6A63',
  poly: '#CFCBC3',
} as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How long a piece takes to cross the conveyor. More silicon per second, faster belt. */
export function beltSeconds(gramsPerSecond: number): number {
  const { slowSeconds: slow, fastSeconds: fast, slowAt, fastAt } = MATERIA_MOTION;
  if (!(gramsPerSecond > slowAt)) return slow;
  const progress = clamp(Math.log10(gramsPerSecond / slowAt) / Math.log10(fastAt / slowAt), 0, 1);
  return slow * (fast / slow) ** progress;
}

/**
 * Grains waiting in front of the bottleneck. What reaches it is limited by
 * the slowest station before it; the pile grows with how much faster that is.
 */
export function pileGrains(capacities: Record<Station, number>, bottleneck: Station): number {
  const index = STATIONS.indexOf(bottleneck);
  if (index <= 0) return 0; // extraction: nothing comes before it
  const inflow = Math.min(...STATIONS.slice(0, index).map((s) => capacities[s]));
  const surplus = inflow / capacities[bottleneck];
  if (!(surplus > 1.02)) return 0;
  const { grainsPerDoubling, maxGrains } = MATERIA_MOTION;
  return clamp(Math.round(1 + grainsPerDoubling * Math.log2(surplus)), 1, maxGrains);
}

/**
 * One piece riding the conveyor from `fromX` to `toX`, changing colour as it
 * leaves the furnace (raw silicon) and the purification (polysilicon).
 * `stationX` gives the centre of each station on the same axis.
 */
export function pieceKeyframes(fromX: number, toX: number, stationX: Record<Station, number>): Keyframe[] {
  const at = (x: number) => clamp((x - fromX) / (toX - fromX), 0.05, 0.95);
  const afterFurnace = at(stationX.forno);
  const afterPurification = at(stationX.purificacao);
  return [
    { offset: 0, transform: 'translateX(0px)', opacity: 0, fill: PIECE_COLORS.sand },
    { offset: 0.03, opacity: 1 },
    { offset: afterFurnace - 0.02, fill: PIECE_COLORS.sand },
    { offset: afterFurnace + 0.02, fill: PIECE_COLORS.raw },
    { offset: afterPurification - 0.02, fill: PIECE_COLORS.raw },
    { offset: afterPurification + 0.02, fill: PIECE_COLORS.poly },
    { offset: 0.97, opacity: 1 },
    { offset: 1, transform: `translateX(${toX - fromX}px)`, opacity: 0, fill: PIECE_COLORS.poly },
  ];
}

/** The arc in the furnace: an irregular flicker. */
export const ARC_FLICKER: Keyframe[] = [
  { opacity: 0.35 },
  { opacity: 0.9, offset: 0.12 },
  { opacity: 0.5, offset: 0.3 },
  { opacity: 1, offset: 0.46 },
  { opacity: 0.4, offset: 0.7 },
  { opacity: 0.85, offset: 0.86 },
  { opacity: 0.35 },
];

/** The rods in the purification reactor: a slow glow (they run at ~1100 °C). */
export const ROD_GLOW: Keyframe[] = [{ opacity: 0.25 }, { opacity: 0.75, offset: 0.5 }, { opacity: 0.25 }];

/** The ingot being pulled out of the melt: up a little, then down. */
export const INGOT_PULL: Keyframe[] = [
  { transform: 'translateY(0px)' },
  { transform: 'translateY(-6px)', offset: 0.5 },
  { transform: 'translateY(0px)' },
];

/** The saw wires running: their dashes move along them. */
export const WIRE_RUN: Keyframe[] = [{ strokeDashoffset: 0 }, { strokeDashoffset: -20 }];

/** The shovel digging (rotation around the top of the handle). */
export const SHOVEL_DIG: Keyframe[] = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-9deg)', offset: 0.35 },
  { transform: 'rotate(2deg)', offset: 0.7 },
  { transform: 'rotate(0deg)' },
];

/** A grain thrown by a click: up from the pile, then down onto the belt (dx, peak, dy). */
export function grainKeyframes(dx: number, peak: number, dy: number): Keyframe[] {
  return [
    { offset: 0, transform: 'translate(0px, 0px)', opacity: 1 },
    { offset: 0.4, transform: `translate(${dx * 0.5}px, ${-peak}px)`, opacity: 1 },
    { offset: 0.9, transform: `translate(${dx}px, ${dy}px)`, opacity: 1 },
    { offset: 1, transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
  ];
}
