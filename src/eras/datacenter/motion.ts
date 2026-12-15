// Timing of the Era 6 animations, derived from the real stats: one cycle is
// one round of the job. First the sequential part: one server works (gold)
// and every other server waits (magenta). Then the parallel part: they all
// work (teal). The sequential part takes s ÷ (s + (1 − s) ÷ N) of the time,
// which is s × the speedup: with 1.024 servers and 5% sequential, 98% of the
// time the room waits for one server. That share is the waste Amdahl's law
// measures (1 − the efficiency, when N is large).
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { amdahl } from './logic';

export const DATACENTER_MOTION = {
  /** Seconds per round of the job. */
  cycleSeconds: 3,
  /** The shortest phase drawn, as a share of the cycle, so a tiny one still shows as a blink. */
  minPhase: 0.03,
} as const;

/** Share of a round spent on the sequential part: s × the speedup. */
export function serialPhase(serialShare: number, servers: number): number {
  return Math.min(1, serialShare * amdahl(serialShare, servers));
}

/** The same share, kept between a blink and the whole cycle so both phases show. */
export function drawnPhase(share: number): number {
  const { minPhase } = DATACENTER_MOTION;
  return Math.min(1 - minPhase, Math.max(minPhase, share));
}

/** Shown during the sequential part (from the start of the round), hidden during the parallel part. */
export function serialKeyframes(share: number): Keyframe[] {
  const phase = drawnPhase(share);
  return [
    { offset: 0, opacity: 1, easing: 'steps(1, end)' },
    { offset: phase, opacity: 0, easing: 'steps(1, end)' },
    { offset: 1, opacity: 0 },
  ];
}

/** A cable plugged by hand (a click): it shows up and fades. */
export const PLUG: Keyframe[] = [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }];
