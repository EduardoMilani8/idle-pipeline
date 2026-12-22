import { describe, expect, it } from 'vitest';
import { MAP, MOONS, orbitKeyframes, PLANETS, VOYAGE } from './motion';

const pointOf = (frame: Keyframe) => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(frame.transform))!.slice(1).map(Number) as [number, number];

describe('the map of the worlds', () => {
  it('keeps every orbit on its circle, and closes the loop', () => {
    for (const orbit of [...Object.values(PLANETS), ...Object.values(MOONS)]) {
      const frames = orbitKeyframes(orbit);
      for (const frame of frames) expect(Math.hypot(...pointOf(frame))).toBeCloseTo(orbit.radius, 1);
      expect(frames.at(-1)!.transform).toBe(frames[0].transform);
    }
  });

  it('turns counterclockwise (up first, from the right)', () => {
    const [, y] = pointOf(orbitKeyframes({ radius: 100, phase: 0 })[1]);
    expect(y).toBeLessThan(0);
  });

  it('gives longer years farther from the Sun, and never lets two orbits touch', () => {
    const { mercurio, terra, marte, jupiter } = PLANETS;
    const order = [mercurio, terra, marte, jupiter];
    for (let i = 1; i < order.length; i++) {
      expect(order[i].years).toBeGreaterThan(order[i - 1].years);
      expect(order[i].radius - order[i - 1].radius).toBeGreaterThan(30);
    }
    expect(jupiter.radius + 15).toBeLessThan(MAP.cy);
  });

  it('covers the screen well before the voyage ends', () => {
    expect(VOYAGE.coveredMs).toBeLessThan(VOYAGE.totalMs / 4);
  });
});
