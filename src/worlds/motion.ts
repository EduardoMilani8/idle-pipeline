// Timing of the map of the worlds and of the voyage between them.
//
// The planets go around the Sun with their real years in proportion
// (Mercury four times an Earth year, Jupiter one every twelve). The distances
// are not to scale. Every point is a translation, not a rotation, so the
// names stay upright.
import type { WorldId } from './worlds';

export const MAP = { width: 600, height: 430, cx: 300, cy: 215 } as const;

/** Seconds of an Earth year on the map. */
export const YEAR_SECONDS = 60;

export interface Orbit {
  radius: number;
  /** In Earth years. */
  years: number;
  /** Where it starts, as a share of the turn (0: to the right). */
  phase: number;
}

export const PLANETS: Record<'mercurio' | 'terra' | 'marte' | 'jupiter', Orbit> = {
  mercurio: { radius: 60, years: 0.24, phase: 0.42 },
  terra: { radius: 108, years: 1, phase: 0.1 },
  marte: { radius: 152, years: 1.88, phase: 0.62 },
  jupiter: { radius: 196, years: 11.86, phase: 0.87 },
};

/** The two moons go around their planets. Europa's real turn (3,5 days) would be a blur: it is slowed down. */
export const MOONS: Record<'lua' | 'europa', Orbit & { planet: 'terra' | 'jupiter' }> = {
  lua: { planet: 'terra', radius: 24, years: 27.3 / 365, phase: 0.2 },
  europa: { planet: 'jupiter', radius: 30, years: 0.1, phase: 0.6 },
};

const STEPS = 48;

/** One turn around the origin, counterclockwise (as seen from the north). */
export function orbitKeyframes({ radius, phase }: Pick<Orbit, 'radius' | 'phase'>): Keyframe[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const angle = 2 * Math.PI * (phase + i / STEPS);
    return { transform: `translate(${(radius * Math.cos(angle)).toFixed(2)}px, ${(-radius * Math.sin(angle)).toFixed(2)}px)` };
  });
}

/** A colony's radio waves: a ring that grows and fades. */
export const RADIO: Keyframe[] = [
  { transform: 'scale(0.3)', opacity: 0.9 },
  { transform: 'scale(1)', opacity: 0 },
];
export const RADIO_SECONDS = 3;

/** The voyage's screen, in milliseconds: when it covers everything, and when it is over. */
export const VOYAGE = { coveredMs: 700, totalMs: 5200 } as const;

/** Size of each world's disc on the voyage, in pixels (not to scale either). */
export const DISC_RADIUS: Record<WorldId, number> = { terra: 120, lua: 70, marte: 95, europa: 72, mercurio: 78 };
