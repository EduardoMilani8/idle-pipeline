// Timing of the Era 3 animations, derived from the real stats:
//
// - Words travel on the bus from the CPU to the level that has them and back.
//   Where each one goes follows the real miss rates: with a good L1 almost
//   all of them turn back at the L1, and only a rare one goes to the RAM.
// - Each trip waits at its level for that level's latency (longer for the
//   RAM), and the bus gets faster with the memory clock.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { CACHES, type Cache } from './balance';

export type Level = Cache | 'ram';

export const MEMORIA_MOTION = {
  /** Words on the bus at once. */
  words: 10,
  /** Bus speed in px/s at 1 Hz, and how much faster per decade of clock, up to a limit. */
  baseSpeed: 260,
  speedPerDecade: 0.35,
  maxSpeed: 1100,
  /** Seconds a word waits at each cache, and the RAM's range. */
  cacheDwell: { l1: 0.05, l2: 0.15, l3: 0.3 },
  ramDwell: { min: 0.4, max: 1.4 },
} as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Where each of `count` words is found, by the real miss rates: word i takes
 * the level where the share of accesses served so far passes (i + 0.5) / count.
 * Caches not built are skipped (their accesses go on).
 */
export function wordDestinations(missRate: Record<Cache, number>, built: Record<Cache, boolean>, count: number): Level[] {
  const served: { level: Level; upTo: number }[] = [];
  let reaching = 1;
  let total = 0;
  for (const cache of CACHES) {
    if (!built[cache]) continue;
    total += reaching * (1 - missRate[cache]);
    served.push({ level: cache, upTo: total });
    reaching *= missRate[cache];
  }
  served.push({ level: 'ram', upTo: 1 });
  return Array.from({ length: count }, (_, i) => served.find((s) => (i + 0.5) / count <= s.upTo + 1e-9)!.level);
}

/** Bus speed in px/s: faster with the memory clock, within a limit. */
export function busSpeed(clockHz: number): number {
  const { baseSpeed, speedPerDecade, maxSpeed } = MEMORIA_MOTION;
  return Math.min(maxSpeed, baseSpeed * (1 + speedPerDecade * Math.log10(Math.max(1, clockHz))));
}

/** Seconds a word waits at its level: a few for a cache, more for the RAM (more cycles, longer). */
export function dwellSeconds(level: Level, ramCycles: number): number {
  if (level !== 'ram') return MEMORIA_MOTION.cacheDwell[level];
  const { min, max } = MEMORIA_MOTION.ramDwell;
  return clamp(min + 0.12 * Math.log2(Math.max(1, ramCycles)), min, max);
}

/** One trip: out to the level, wait there, come back. `distance` in px. */
export function tripTiming(distance: number, dwell: number, speed: number): { seconds: number; keyframes: Keyframe[] } {
  const travel = distance / speed;
  const seconds = 2 * travel + dwell;
  const out = travel / seconds;
  return {
    seconds,
    keyframes: [
      { offset: 0, transform: 'translateX(0px)', opacity: 0 },
      { offset: Math.min(0.04, out / 2), opacity: 1 },
      { offset: out, transform: `translateX(${distance}px)` },
      { offset: 1 - out, transform: `translateX(${distance}px)` },
      { offset: Math.max(1 - Math.min(0.04, out / 2), 1 - out), opacity: 1 },
      { offset: 1, transform: 'translateX(0px)', opacity: 0 },
    ],
  };
}

/** A word carried by hand, from the RAM to the CPU (a click). `distance` in px, leftwards. */
export function carriedKeyframes(distance: number): Keyframe[] {
  return [
    { transform: 'translate(0px, 0px)', opacity: 1 },
    { transform: `translate(${-distance / 2}px, -26px)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${-distance}px, 0px)`, opacity: 1, offset: 0.92 },
    { transform: `translate(${-distance}px, 0px)`, opacity: 0 },
  ];
}
