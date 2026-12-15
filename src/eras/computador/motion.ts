// Timing of the Era 4 animations: the scheduler at work.
//
// A cycle is a row of time slots. In each slot, every program in memory is
// either ready (its data came from the disk) or still waiting for the disk,
// ready with chance 1 − p; the CPU runs the next ready program, round robin,
// or sits idle when none is. On average the CPU is busy 1 − pⁿ of the slots:
// the same number as the formula, drawn as it happens.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { noise, slotKeyframes } from '../shared-motion';

export { noise, slotKeyframes };

export const COMPUTADOR_MOTION = {
  /** Time slots in one cycle of the animation, and seconds per slot. */
  slots: 24,
  slotSeconds: 0.35,
} as const;

export type ProgramState = 'running' | 'ready' | 'disk';

/** Each program's state in each slot: states[program][slot]. */
export function schedule(waitShare: number, programs: number, slots: number = COMPUTADOR_MOTION.slots): ProgramState[][] {
  const states: ProgramState[][] = Array.from({ length: programs }, () => []);
  let next = 0;
  for (let slot = 0; slot < slots; slot++) {
    const ready = Array.from({ length: programs }, (_, i) => noise(i, slot) >= waitShare);
    let running = -1;
    for (let k = 0; k < programs; k++) {
      const candidate = (next + k) % programs;
      if (ready[candidate]) {
        running = candidate;
        break;
      }
    }
    if (running >= 0) next = (running + 1) % programs;
    for (let i = 0; i < programs; i++) states[i].push(i === running ? 'running' : ready[i] ? 'ready' : 'disk');
  }
  return states;
}

/** Share of the slots in which the CPU ran something. */
export function busyShare(states: ProgramState[][]): number {
  const slots = states[0]?.length ?? 0;
  if (slots === 0) return 0;
  let busy = 0;
  for (let slot = 0; slot < slots; slot++) if (states.some((row) => row[slot] === 'running')) busy++;
  return busy / slots;
}

/** The CPU is busy in a slot if some program runs in it. */
export function cpuBusy(states: ProgramState[][]): boolean[] {
  const slots = states[0]?.length ?? 0;
  return Array.from({ length: slots }, (_, slot) => states.some((row) => row[slot] === 'running'));
}

/** A tape reel or a platter turning. */
export const SPIN: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];

/** The hard disk's arm seeking. */
export const SEEK: Keyframe[] = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-8deg)', offset: 0.3 },
  { transform: 'rotate(4deg)', offset: 0.65 },
  { transform: 'rotate(0deg)' },
];

/** A flash chip blinking (SSD). */
export const BLINK: Keyframe[] = [{ opacity: 1 }, { opacity: 0.3, offset: 0.5 }, { opacity: 1 }];

/** A key pressed by a click. */
export const KEY_PRESS: Keyframe[] = [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }];
