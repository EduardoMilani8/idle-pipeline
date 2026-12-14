import { describe, expect, it } from 'vitest';
import { createInitialState } from '../core/state';
import { CPU, cpuLogic } from './cpu/logic';
import { processBonus, readProcess, readWafer, waferBonus } from './pieces';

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

  it('still counts in the processor for saves that skipped Era 1', () => {
    const state = createInitialState(0, 'cpu');
    state.levels[CPU.oscillator] = 1;
    state.levels[CPU.clock] = 5;
    const plain = cpuLogic.computeStats(state, {});
    const better = cpuLogic.computeStats(state, { materia: { nines: 10, waferMm: 450 } });
    expect(better.pieceBonusFrom).toBe('wafer');
    expect(better.pieceBonus).toBeCloseTo(1.25 * 2.25);
    expect(better.production.div(plain.production).toNumber()).toBeCloseTo(1.25 * 2.25);
  });
});

describe('the process from Era 1', () => {
  it('gives nothing extra at the minimum (3 µm), or without a process', () => {
    expect(readProcess({})).toBeNull();
    expect(processBonus(null)).toBe(1);
    expect(processBonus({ featureUm: 3 })).toBe(1);
  });

  it('is worth ×1,25 per lens beyond 3 µm', () => {
    expect(processBonus({ featureUm: 1.5 })).toBeCloseTo(1.25);
    expect(processBonus({ featureUm: 0.8 })).toBeCloseTo(1.25 ** 3);
  });

  it('is what the processor counts once there is one, not the wafer any more', () => {
    const state = createInitialState(0, 'cpu');
    state.levels[CPU.oscillator] = 1;
    state.levels[CPU.clock] = 5;
    const plain = cpuLogic.computeStats(state, {});
    const stats = cpuLogic.computeStats(state, { materia: { nines: 11, waferMm: 450 }, transistor: { featureUm: 1.5 } });
    expect(stats.pieceBonusFrom).toBe('process');
    expect(stats.pieceBonus).toBeCloseTo(1.25);
    expect(stats.production.div(plain.production).toNumber()).toBeCloseTo(1.25);
  });
});
