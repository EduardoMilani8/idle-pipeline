import { describe, expect, it } from 'vitest';
import { ORBITA_BALANCE as B } from './balance';
import { chartX, chartY, ORBITA_LAYOUT as L } from './layout';
import { bitsOf, LANDING, LIFTOFF, lowSatellites, ORBITA_MOTION, periodAt, rocketsOnTheWay, transferKeyframes } from './motion';

const pointOf = (frame: Keyframe) => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(frame.transform))!.slice(1).map(Number);

describe('orbits', () => {
  it("follows Kepler's third law, and the geostationary orbit turns with the Earth", () => {
    expect(periodAt(L.sky.orbits[1])).toBe(ORBITA_MOTION.daySeconds);
    expect(periodAt(L.sky.orbits[0])).toBeLessThan(8);
    expect(periodAt(L.sky.orbits[2])).toBeGreaterThan(ORBITA_MOTION.daySeconds * 2);
    // T² ∝ r³
    const ratio = (r: number) => periodAt(r) ** 2 / r ** 3;
    expect(ratio(58)).toBeCloseTo(ratio(138), 8);
  });

  it('sends each rocket from the ground to meet its target', () => {
    for (const destination of [0, 1, 2]) {
      const frames = transferKeyframes(destination);
      const radii = frames.map((frame) => Math.hypot(...(pointOf(frame) as [number, number])));
      expect(radii[0]).toBeCloseTo(L.sky.earth, 0);
      expect(radii.at(-1)).toBeCloseTo(L.sky.orbits[destination], 0);
      // the target sits at (radius, 0) in the turning frame
      expect(pointOf(frames.at(-1)!)[1]).toBeCloseTo(0, 0);
      for (let i = 1; i < radii.length; i++) expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    }
  });

  it("goes slower far from the Earth (Kepler's second law)", () => {
    const offsets = transferKeyframes(2).map((frame) => frame.offset as number);
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(1);
    expect(offsets[1] - offsets[0]).toBeLessThan((offsets.at(-1)! - offsets.at(-2)!) / 3);
  });

  it('draws more satellites and rockets with a bigger assembly line, up to a limit', () => {
    expect(lowSatellites(0)).toBe(2);
    expect(lowSatellites(40)).toBe(9);
    expect(rocketsOnTheWay(0)).toBe(1);
    expect(rocketsOnTheWay(40)).toBe(4);
  });
});

describe('the pad and the memory word', () => {
  it('lands the booster only after the rocket is gone', () => {
    const gone = LIFTOFF[2].offset!;
    expect(LANDING[1].offset!).toBeGreaterThan(gone);
    expect(LANDING.at(-1)!.transform).toBe('translateY(0px)');
  });

  it('has 72 bits, flips more with more radiation and corrects more with a better code', () => {
    const count = (radiation: number) => bitsOf(radiation, 1).reduce((sum, bit) => sum + bit.flips.filter(Boolean).length, 0);
    expect(bitsOf(0.2, 1)).toHaveLength(72);
    expect(count(0.6)).toBeGreaterThan(count(0.2) * 2);
    expect(bitsOf(0.5, 1).some((bit) => bit.corrected)).toBe(false);
    const share = bitsOf(0.5, B.ecc.left[1]).filter((bit) => !bit.corrected).length / 72;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.55);
  });

  it('keeps the chart inside its axes', () => {
    expect(chartX(8)).toBe(L.chart.x);
    expect(chartX(99)).toBe(L.chart.x + L.chart.width);
    expect(chartY(1)).toBe(L.chart.y);
    expect(chartY(0)).toBe(L.chart.y + L.chart.height);
  });
});
