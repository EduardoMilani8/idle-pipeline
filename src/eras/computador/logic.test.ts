import { describe, expect, it } from 'vitest';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { COMPUTADOR_BALANCE as B } from './balance';
import { COMPUTADOR, COMPUTADOR_FLAGS, computadorLogic, utilization } from './logic';

function machine(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'computador');
  state.levels = { [COMPUTADOR.monitor]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = {}) => computadorLogic.computeStats(state, inputs);

describe('Era 4: multiprogramming', () => {
  it('starts by hand: no production until the batch monitor', () => {
    const state = createInitialState(0, 'computador');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    // one program on tape: busy 20% of the time
    expect(stats(machine()).production.toNumber()).toBeCloseTo(B.speed.base * (1 - B.disk.waitShare[0]));
  });

  it('keeps the CPU busy 1 − pⁿ of the time', () => {
    expect(utilization(0.4, 1)).toBeCloseTo(0.6);
    expect(utilization(0.4, 4)).toBeCloseTo(1 - 0.4 ** 4);
    // it saturates: the first extra program helps far more than the eighth
    expect(utilization(0.8, 2) - utilization(0.8, 1)).toBeGreaterThan(utilization(0.8, 8) - utilization(0.8, 7));
  });

  it('runs as many programs as fit in the RAM, up to what the operating system allows', () => {
    expect(stats(machine()).programs).toBe(1); // batch: one at a time
    expect(stats(machine({ [COMPUTADOR.os]: 2 })).programs).toBe(4); // 64 KB ÷ 16 KB = 4, allowed 4
    expect(stats(machine({ [COMPUTADOR.os]: 3 })).programs).toBe(8); // virtual memory: the RAM looks twice as big
  });

  it('makes programs bigger as they do more (Wirth’s law): fewer fit', () => {
    const before = stats(machine({ [COMPUTADOR.os]: 2 }));
    const after = stats(machine({ [COMPUTADOR.os]: 2, [COMPUTADOR.programs]: 2 }));
    expect(after.programValue).toBeCloseTo(B.programs.valueGrowth ** 2);
    expect(after.programKb).toBeCloseTo(B.programs.baseKb * B.programs.sizeGrowth ** 2);
    expect(after.programs).toBeLessThan(before.programs);
    // more RAM brings them back
    expect(stats(machine({ [COMPUTADOR.os]: 2, [COMPUTADOR.programs]: 2, [COMPUTADOR.ram]: 1 })).programs).toBe(4);
  });

  it('runs at least one program even when it does not fit', () => {
    expect(stats(machine({ [COMPUTADOR.programs]: 20 })).programs).toBe(1);
  });

  it('waits less for a faster disk', () => {
    const tape = stats(machine({ [COMPUTADOR.os]: 1 }));
    const ssd = stats(machine({ [COMPUTADOR.os]: 1, [COMPUTADOR.disk]: 3 }));
    expect(ssd.waitShare).toBe(B.disk.waitShare[3]);
    expect(ssd.utilization).toBeGreaterThan(tape.utilization);
  });

  it('runs faster with the memory from Era 3: × (1,5 ÷ average access time)²', () => {
    const plain = stats(machine());
    const booted = stats(machine(), { memoria: { averageCycles: 1.25 } });
    expect(booted.bootBonus).toBeCloseTo((1.5 / 1.25) ** 2);
    expect(booted.production.div(plain.production).toNumber()).toBeCloseTo((1.5 / 1.25) ** 2);
    expect(stats(machine(), { memoria: { averageCycles: 2 } }).bootBonus).toBe(1); // never below ×1
  });

  it('ends (for now) with the compiler installed and the CPU busy 90% of the time', () => {
    const busyNoCompiler = machine({ [COMPUTADOR.os]: 2, [COMPUTADOR.disk]: 3 });
    computadorLogic.updateProgress(busyNoCompiler, stats(busyNoCompiler));
    expect(hasFlag(busyNoCompiler, COMPUTADOR_FLAGS.complete)).toBe(false);
    const done = machine({ [COMPUTADOR.os]: 3, [COMPUTADOR.disk]: 3, [COMPUTADOR.programs]: 5, [COMPUTADOR.ram]: 3 });
    computadorLogic.updateProgress(done, stats(done));
    expect(computadorLogic.isComplete(done)).toBe(true);
  });
});
