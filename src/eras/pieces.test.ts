import { describe, expect, it } from 'vitest';
import { createInitialState } from '../core/state';
import { CPU, cpuLogic } from './cpu/logic';
import { readWafer, waferBonus } from './pieces';

describe('the wafer from Era 0', () => {
  it('counts as the minimum wafer when there is none', () => {
    expect(readWafer({})).toBeNull();
    expect(waferBonus(null)).toBe(1);
  });

  it('gives nothing extra for the minimum wafer (9 nines, 300 mm)', () => {
    expect(waferBonus(readWafer({ materia: { nines: 9, waferMm: 300 } }))).toBe(1);
  });

  it('multiplies by 1,25 per extra nine and by the wafer area', () => {
    expect(waferBonus({ nines: 10, waferMm: 300 })).toBeCloseTo(1.25);
    expect(waferBonus({ nines: 9, waferMm: 450 })).toBeCloseTo(2.25);
    expect(waferBonus({ nines: 11, waferMm: 450 })).toBeCloseTo(1.25 ** 2 * 2.25);
  });

  it('makes the processor produce more', () => {
    const state = createInitialState(0, 'cpu');
    state.levels[CPU.oscillator] = 1;
    state.levels[CPU.clock] = 5;
    const plain = cpuLogic.computeStats(state, {});
    const better = cpuLogic.computeStats(state, { materia: { nines: 10, waferMm: 450 } });
    expect(better.waferBonus).toBeCloseTo(1.25 * 2.25);
    expect(better.production.div(plain.production).toNumber()).toBeCloseTo(1.25 * 2.25);
  });
});
