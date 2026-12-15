import { describe, expect, it } from 'vitest';
import { carriedKeyframes, collisionKeyframes, packetPlan, pathTrip, queueTimeline, queueWalk, REDE_MOTION } from './motion';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('Era 5 motion: the queue moment by moment', () => {
  it('waits ρ ÷ (1 − ρ) requests on average, as in the formula', () => {
    for (const rho of [0.3, 0.6, 0.85]) {
      const walk = queueWalk(rho, 400_000);
      const expected = rho / (1 - rho);
      expect(Math.abs(mean(walk) - expected) / expected, `ρ ${rho}`).toBeLessThan(0.12);
    }
  });

  it('keeps the server busy (one or more waiting) ρ of the time', () => {
    for (const rho of [0.3, 0.7]) {
      const busy = queueWalk(rho, 80_000).filter((n) => n >= 1).length / 80_000;
      expect(busy).toBeCloseTo(rho, 1);
    }
  });

  it('grows and shrinks a little at a time, and loops with no jump', () => {
    const cycle = queueTimeline(0.8);
    expect(cycle).toHaveLength(REDE_MOTION.slots);
    for (let i = 1; i < cycle.length; i++) expect(Math.abs(cycle[i] - cycle[i - 1])).toBeLessThanOrEqual(REDE_MOTION.eventsPerSlot);
    expect(Math.abs(cycle[0] - cycle.at(-1)!)).toBeLessThanOrEqual(REDE_MOTION.eventsPerSlot);
  });

  it('has no queue when idle, and a long but finite one when overloaded', () => {
    expect(queueTimeline(0)).toEqual(Array(REDE_MOTION.slots).fill(0));
    const full = queueWalk(3, 5000);
    expect(full.every((n) => n <= 50)).toBe(true);
    expect(mean(full.slice(-1000))).toBeGreaterThan(10 * mean(queueWalk(0.5, 5000)));
  });

  it('is the same sequence every time (no Math.random)', () => {
    expect(queueTimeline(0.6)).toEqual(queueTimeline(0.6));
  });
});

describe('Era 5 motion: packets on the cables', () => {
  it('times a trip by distance: one keyframe per corner, offsets from 0 to 1', () => {
    const trip = pathTrip(
      [
        [0, 0],
        [0, 30],
        [90, 30],
      ],
      60,
    );
    expect(trip.seconds).toBeCloseTo(2);
    expect(trip.keyframes.map((k) => k.offset)).toEqual([0, 0.25, 1]);
    expect(trip.keyframes.at(-1)!.transform).toBe('translate(90px, 30px)');
  });

  it('stands at the end for a while, where a collision shows its ✕', () => {
    const trip = pathTrip(
      [
        [0, 0],
        [60, 0],
      ],
      60,
      1,
    );
    expect(trip.seconds).toBeCloseTo(2);
    expect(trip.arrive).toBeCloseTo(0.5);
    expect(trip.keyframes.map((k) => k.offset)).toEqual([0, 0.5, 1]);
    const cross = collisionKeyframes(trip.arrive);
    expect(cross[1]).toMatchObject({ offset: 0.5, opacity: 0 });
    expect(cross[3]).toMatchObject({ opacity: 1 });
  });

  it('draws more packets for more computers, up to a limit, spread over the desks', () => {
    expect(packetPlan(2, true, 0)).toHaveLength(1);
    expect(packetPlan(32, false, 0)).toHaveLength(REDE_MOTION.maxPackets);
    const desks = packetPlan(32, false, 0).map((p) => p.desk);
    expect(new Set(desks).size).toBe(desks.length);
    expect(Math.max(...desks)).toBeLessThan(32);
  });

  it('collides only on a shared cable, more the busier it is', () => {
    const lost = (shared: boolean, busy: number) => packetPlan(24, shared, busy).filter((p) => p.collides).length;
    expect(lost(false, 0.9)).toBe(0);
    expect(lost(true, 0)).toBe(0);
    expect(lost(true, 0.8)).toBeGreaterThan(lost(true, 0.1));
  });

  it('carries a request by hand in an arc, from the desk to the server', () => {
    const frames = carriedKeyframes([10, 50], [200, 40]);
    expect(frames[0].transform).toBe('translate(10px, 50px)');
    expect(frames.at(-1)!.transform).toBe('translate(200px, 40px)');
    expect(frames.at(-1)!.opacity).toBe(0);
  });
});
