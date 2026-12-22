// Timing of the Era 11 animations: Kepler, slowed down and sped up.
//
// - Satellites go around faster the lower they are (Kepler's third law: the
//   period grows with the radius to the 1,5). The geostationary ones turn
//   with the Earth, always over the same place.
// - A rocket leaves for its destination on half an ellipse (the Hohmann
//   transfer), fast near the Earth and slow up there (Kepler's second law).
// - On the pad the rocket leaves, and with reuse the booster comes back.
// - Radiation flips bits of a memory word; the code turns them back.
import { noise } from '../shared-motion';
import { ORBITA_LAYOUT } from './layout';

export const ORBITA_MOTION = {
  /** Seconds of a turn of the Earth, and of a geostationary satellite. */
  daySeconds: 24,
  /** Seconds a trip takes, by destination: low orbit, geostationary, the Moon. */
  tripSeconds: [2.4, 5, 8],
  /** Seconds of a launch on the pad. */
  padSeconds: 4,
  /** Seconds and slots of the memory word's loop. */
  word: { seconds: 6, slots: 12 },
} as const;

const SKY = ORBITA_LAYOUT.sky;

/** Seconds of a turn at a radius, by Kepler's third law from the geostationary orbit. The Moon is capped. */
export function periodAt(radius: number): number {
  const geostationary = SKY.orbits[1];
  return Math.min(90, ORBITA_MOTION.daySeconds * (radius / geostationary) ** 1.5);
}

/** A turn, counterclockwise as seen from the north. */
export const TURN: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }];

/** Satellites drawn in low orbit: more with a bigger assembly line. */
export const lowSatellites = (line: number) => Math.min(9, 2 + Math.floor(line / 2));
/** Rockets on their way at once. */
export const rocketsOnTheWay = (line: number) => Math.min(4, 1 + Math.floor(line / 5));

/**
 * Half an ellipse from the Earth's surface to the orbit of the destination,
 * timed by Kepler's second law. The points are in the frame that turns with
 * the target (a satellite, the Moon), which sits at (radius, 0): the rocket
 * leaves early enough to meet it there.
 */
export function transferKeyframes(destination: number): Keyframe[] {
  const from = SKY.earth;
  const to = SKY.orbits[Math.min(destination, SKY.orbits.length - 1)];
  const a = (from + to) / 2;
  const e = (to - from) / (to + from);
  // how much the target turns during the trip
  const turned = (2 * Math.PI * ORBITA_MOTION.tripSeconds[destination]) / periodAt(to);
  const steps = 20;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const anomaly = (Math.PI * i) / steps;
    const time = (anomaly - e * Math.sin(anomaly)) / Math.PI;
    const radius = a * (1 - e * Math.cos(anomaly));
    const angle = i === steps ? Math.PI : 2 * Math.atan(Math.sqrt((1 + e) / (1 - e)) * Math.tan(anomaly / 2));
    const relative = angle - Math.PI + turned * (1 - time);
    return {
      offset: time,
      transform: `translate(${(radius * Math.cos(relative)).toFixed(1)}px, ${(-radius * Math.sin(relative)).toFixed(1)}px)`,
      opacity: i === steps ? 0 : 1,
    };
  });
}

const GONE = -(ORBITA_LAYOUT.pad.height + 30);
/** The rocket on the pad: it waits, leaves, and the next one is rolled in. */
export const LIFTOFF: Keyframe[] = [
  { offset: 0, transform: 'translateY(0px)', easing: 'ease-in' },
  { offset: 0.12, transform: 'translateY(0px)', easing: 'ease-in' },
  { offset: 0.45, transform: `translateY(${GONE}px)` },
  { offset: 1, transform: `translateY(${GONE}px)` },
];
/** With reuse, the booster comes back to the same pad. */
export const LANDING: Keyframe[] = [
  { offset: 0, transform: `translateY(${GONE}px)` },
  { offset: 0.5, transform: `translateY(${GONE}px)`, easing: 'ease-out' },
  { offset: 0.94, transform: 'translateY(0px)' },
  { offset: 1, transform: 'translateY(0px)' },
];
/** The fire under the rocket. */
export const FLAME: Keyframe[] = [
  { transform: 'scaleY(0.7)', opacity: 0.7 },
  { transform: 'scaleY(1.15)', opacity: 1 },
  { transform: 'scaleY(0.7)', opacity: 0.7 },
];
/** A click: one rocket goes up, once. */
export const CLICK_LIFTOFF: Keyframe[] = [
  { offset: 0, transform: 'translateY(0px)', opacity: 1, easing: 'ease-in' },
  { offset: 0.95, transform: `translateY(${GONE}px)`, opacity: 1 },
  { offset: 1, transform: `translateY(${GONE}px)`, opacity: 0 },
];
export const CLICK_SECONDS = 0.9;

export interface Bit {
  /** The code turns this one back at once. */
  corrected: boolean;
  /** Slots of the loop in which it is flipped. */
  flips: boolean[];
}

/**
 * The 72 bits of a word and when radiation flips them. `radiation` is the
 * share lost without a code, `left` the share of the flips the code misses.
 */
export function bitsOf(radiation: number, left: number): Bit[] {
  const { columns, rows } = ORBITA_LAYOUT.word;
  return Array.from({ length: columns * rows }, (_, i) => ({
    corrected: noise(i, 41) >= left,
    flips: Array.from({ length: ORBITA_MOTION.word.slots }, (_, slot) => noise(i, slot + 7) < radiation * 0.3),
  }));
}
