import { describe, expect, it } from 'vitest';
import { amdahl } from './logic';
import { DATACENTER_MOTION, drawnPhase, serialKeyframes, serialPhase } from './motion';

describe('Era 6 motion: the room waiting for the sequential part', () => {
  it('spends s × the speedup of each round on the sequential part', () => {
    expect(serialPhase(0.05, 1024)).toBeCloseTo(0.05 * amdahl(0.05, 1024));
    expect(serialPhase(0.05, 1024)).toBeGreaterThan(0.95); // the room waits almost all the time
    expect(serialPhase(0.0002, 4096)).toBeLessThan(0.5); // with a tiny sequential part, it mostly works
    expect(serialPhase(0.5, 1)).toBe(0.5); // one server: half and half, nobody waits
  });

  it('is 1 − the efficiency, near enough, for many servers', () => {
    const s = 0.01;
    const n = 4096;
    const efficiency = amdahl(s, n) / n;
    expect(serialPhase(s, n)).toBeCloseTo(1 - efficiency, 1);
  });

  it('keeps both phases visible, even when one is tiny', () => {
    expect(drawnPhase(0.0001)).toBe(DATACENTER_MOTION.minPhase);
    expect(drawnPhase(0.9999)).toBe(1 - DATACENTER_MOTION.minPhase);
    expect(drawnPhase(0.4)).toBe(0.4);
  });

  it('shows the waiting from the start of the round to the end of the sequential part', () => {
    const frames = serialKeyframes(0.25);
    expect(frames.map((f) => [f.offset, f.opacity])).toEqual([
      [0, 1],
      [0.25, 0],
      [1, 0],
    ]);
  });
});
