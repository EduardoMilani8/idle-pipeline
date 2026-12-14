import { describe, expect, it } from 'vitest';
import { busSpeed, carriedKeyframes, dwellSeconds, MEMORIA_MOTION, tripTiming, wordDestinations } from './motion';

const none = { l1: false, l2: false, l3: false };
const all = { l1: true, l2: true, l3: true };

describe('Era 3 motion', () => {
  it('sends every word to the RAM when there is no cache', () => {
    expect(wordDestinations({ l1: 1, l2: 1, l3: 1 }, none, 10)).toEqual(Array(10).fill('ram'));
  });

  it('turns words back where the real miss rates say', () => {
    // L1 hits 70%: 7 words of 10; L2 hits half of the rest; L3 none
    const words = wordDestinations({ l1: 0.3, l2: 0.5, l3: 1 }, all, 10);
    expect(words.filter((w) => w === 'l1')).toHaveLength(7);
    expect(words.filter((w) => w === 'l2').length).toBeGreaterThanOrEqual(1);
    expect(words.at(-1)).toBe('ram');
    // a very good hierarchy: every word of 10 turns back at the L1
    expect(wordDestinations({ l1: 0.04, l2: 0.05, l3: 0.07 }, all, 10)).toEqual(Array(10).fill('l1'));
  });

  it('skips caches that are not built', () => {
    expect(wordDestinations({ l1: 0.5, l2: 0.5, l3: 0.5 }, { l1: true, l2: false, l3: false }, 4)).toEqual(['l1', 'l1', 'ram', 'ram']);
  });

  it('runs the bus faster with the clock, within a limit', () => {
    expect(busSpeed(1)).toBe(MEMORIA_MOTION.baseSpeed);
    expect(busSpeed(1e6)).toBeGreaterThan(busSpeed(1e3));
    expect(busSpeed(1e30)).toBe(MEMORIA_MOTION.maxSpeed);
  });

  it('waits longer at the RAM than at any cache', () => {
    expect(dwellSeconds('ram', 4)).toBeGreaterThan(dwellSeconds('l3', 4));
    expect(dwellSeconds('ram', 500)).toBeGreaterThan(dwellSeconds('ram', 4));
    expect(dwellSeconds('ram', 1e12)).toBe(MEMORIA_MOTION.ramDwell.max);
  });

  it('goes out, waits and comes back', () => {
    const trip = tripTiming(400, 1, 400);
    expect(trip.seconds).toBe(3);
    const offsets = trip.keyframes.map((k) => k.offset as number);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    expect(trip.keyframes.at(-1)!.transform).toBe('translateX(0px)');
    expect(carriedKeyframes(300).at(-2)!.transform).toBe('translate(-300px, 0px)');
  });
});
