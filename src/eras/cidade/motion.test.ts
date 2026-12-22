import { describe, expect, it } from 'vitest';
import { runDay } from './day';
import { BLOCKS, cellKind, cityBlocks } from './layout';
import { chargeKeyframes, CIDADE_MOTION, darkSlots, groupIsDark, lightSlots, lightsOn, nightAt, nightKeyframes, roundTrip, tripSeconds } from './motion';

const groups = Array.from({ length: CIDADE_MOTION.groups }, (_, i) => i);
const short = runDay({ averageMw: 1, flex: 0, plantsMw: 1, storageMwh: 0, efficiency: 0.9 });
const plenty = runDay({ averageMw: 1, flex: 0, plantsMw: 3, storageMwh: 2, efficiency: 0.9 });

describe('the city map', () => {
  it('grows from the center, block by block, until every block is taken', () => {
    expect(BLOCKS.length).toBe(119);
    for (const block of BLOCKS) expect(cellKind(block.row, block.column)).toBe('block');
    expect(cityBlocks(500)).toEqual({ count: 4, perBlock: 125 });
    expect(cityBlocks(1000).count).toBe(8);
    const million = cityBlocks(1_024_000);
    expect(million.count).toBe(BLOCKS.length);
    expect(million.perBlock * million.count).toBeCloseTo(1_024_000);
  });
});

describe('the day in motion', () => {
  it('is dark at night, bright at noon, and the loop has no jump at midnight', () => {
    expect(nightAt(12)).toBe(0);
    expect(nightAt(22)).toBe(1);
    expect(nightAt(0)).toBe(nightAt(24));
    const frames = nightKeyframes(0.5);
    expect(frames[0].opacity).toBe(frames.at(-1)!.opacity);
    for (const frame of frames) expect(frame.opacity as number).toBeLessThanOrEqual(0.5);
  });

  it('has every home lit at the evening peak and none at noon', () => {
    for (const group of groups) {
      expect(lightsOn(group, 20)).toBe(true);
      expect(lightsOn(group, 12)).toBe(false);
    }
  });

  it('puts in the dark the share of the city the rules say, taking turns', () => {
    for (const hour of [18, 19, 20]) {
      const out = groups.filter((group) => groupIsDark(group, hour, short[hour].dark)).length;
      expect(Math.abs(out / groups.length - short[hour].dark)).toBeLessThanOrEqual(0.5 / groups.length + 1e-9);
    }
    const at19 = groups.filter((group) => groupIsDark(group, 19, 0.3));
    const at20 = groups.filter((group) => groupIsDark(group, 20, 0.3));
    expect(at19).not.toEqual(at20);
  });

  it('shows no blackout when there is power for everyone, and no light in the dark', () => {
    for (const group of groups) {
      expect(darkSlots(group, plenty)).not.toContain(true);
      const lights = lightSlots(group, short);
      darkSlots(group, short).forEach((dark, h) => {
        if (dark) expect(lights[h * 2] || lights[h * 2 + 1]).toBe(false);
      });
    }
  });

  it('fills the batteries at dawn and empties them at the peak', () => {
    const hours = runDay({ averageMw: 1, flex: 0, plantsMw: 1.2, storageMwh: 4, efficiency: 0.9 });
    const frames = chargeKeyframes(hours);
    expect(frames).toHaveLength(25);
    expect(frames[0].transform).toBe(frames.at(-1)!.transform);
    expect(hours[10].charge).toBe(1);
    expect(hours[21].charge).toBeLessThan(0.6);
  });

  it('takes longer trips with more latency, there and back to where it started', () => {
    expect(tripSeconds(80)).toBeGreaterThan(tripSeconds(4) * 4);
    const frames = roundTrip([[0, 0], [100, 0], [100, 50]]);
    expect(frames[0].transform).toBe(frames.at(-1)!.transform);
    expect(frames.at(-1)!.offset).toBe(1);
    expect(frames[2]).toMatchObject({ offset: 0.5, transform: 'translate(100px, 50px)' });
  });
});
