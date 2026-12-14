import { describe, expect, it } from 'vitest';
import { busyShare, cpuBusy, noise, schedule, slotKeyframes } from './motion';

describe('Era 4 motion: the scheduler', () => {
  it('keeps the CPU busy about 1 − pⁿ of the time, like the formula', () => {
    for (const [p, n] of [
      [0.8, 1],
      [0.8, 4],
      [0.6, 3],
      [0.4, 2],
      [0.15, 2],
    ]) {
      expect(busyShare(schedule(p, n, 4000)), `p ${p}, n ${n}`).toBeCloseTo(1 - p ** n, 1);
    }
  });

  it('runs at most one program per slot, and only a ready one', () => {
    const states = schedule(0.5, 4, 200);
    for (let slot = 0; slot < 200; slot++) {
      expect(states.filter((row) => row[slot] === 'running').length).toBeLessThanOrEqual(1);
    }
    // a ready program waits only while another one runs
    for (let slot = 0; slot < 200; slot++) {
      if (states.some((row) => row[slot] === 'ready')) expect(cpuBusy(states)[slot]).toBe(true);
    }
  });

  it('takes turns (round robin) when several are ready', () => {
    const states = schedule(0, 3, 6); // never waits: everyone is always ready
    expect(states.map((row) => row.filter((s) => s === 'running').length)).toEqual([2, 2, 2]);
  });

  it('draws the same schedule every time', () => {
    expect(schedule(0.6, 3)).toEqual(schedule(0.6, 3));
    expect(noise(1, 2)).toBe(noise(1, 2));
    expect(noise(1, 2)).not.toBe(noise(2, 1));
  });

  it('jumps from slot to slot and loops back to the first', () => {
    const frames = slotKeyframes([true, false, false, true]);
    expect(frames.map((f) => f.opacity)).toEqual([1, 0, 0, 1, 1]);
    expect(frames.at(-1)!.offset).toBe(1);
  });
});
