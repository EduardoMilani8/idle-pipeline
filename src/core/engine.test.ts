import { describe, expect, it } from 'vitest';
import { CPU_BALANCE } from '../eras/cpu/balance';
import { CPU, CPU_FLAGS, createCpuLogic } from '../eras/cpu/logic';
import { CLICK_PRODUCTION_SECONDS, OFFLINE_CAP_SECONDS } from './constants';
import { D } from './decimal';
import {
  applyOffline,
  buyUpgrade,
  click,
  allBoughtFlag,
  allUpgradesBought,
  clickGain,
  computeOffline,
  computeStats,
  isManual,
  nextUpgrade,
  normalizeState,
  tick,
  upgradeCost,
} from './engine';
import type { EraResults } from './era';
import { createInitialState, type GameState } from './state';
import { baseCpuStats, deriveCpuStats, type CpuStats } from '../eras/cpu/stats';

const phases = [createCpuLogic()];
/** The processor era's own stats (the core only knows the common part). */
const cpuStats = (state: GameState): CpuStats => computeStats(state, phases) as CpuStats;

function stateWith(levels: Record<string, number>, instructions = 0): GameState {
  const state = createInitialState(0);
  state.levels = { [CPU.oscillator]: 1, ...levels };
  state.balance = D(instructions);
  return state;
}

describe('production formula', () => {
  it('multiplies frequency, IPC, memory efficiency and multiplier', () => {
    const stats = deriveCpuStats({
      ...baseCpuStats(),
      clockHz: 1e6,
      ipc: 0.5,
      memAccessesPerInstruction: 1,
      memLatencySeconds: 1e-6,
      multiplier: D(4),
    });
    // 1 MHz × 1 µs = 1 wait cycle per access → efficiency 1 / (1 + 1) = 50%.
    expect(stats.waitCycles).toBeCloseTo(1);
    expect(stats.memEfficiency).toBeCloseTo(0.5);
    expect(stats.production.toNumber()).toBeCloseTo(1e6 * 0.5 * 0.5 * 4);
  });

  it('produces nothing without an automatic clock', () => {
    const stats = cpuStats(createInitialState(0));
    expect(stats.clockHz).toBe(0);
    expect(stats.production.toNumber()).toBe(0);
  });

  it('starts the oscillator at 1 Hz with the 1-stage IPC', () => {
    const stats = cpuStats(stateWith({}));
    expect(stats.clockHz).toBe(1);
    expect(stats.ipc).toBeCloseTo(0.2);
    expect(stats.memEfficiency).toBeGreaterThan(0.999);
  });

  it('stacks pipeline, predictor and superscalar into the IPC', () => {
    const stats = cpuStats(stateWith({ [CPU.pipeline]: 4, [CPU.predictor]: 2, [CPU.superscalar]: 2 }));
    expect(stats.ipc).toBeCloseTo(0.8 * 1.3 * 3.2);
  });

  it('doubles production for each data-width level', () => {
    const narrow = cpuStats(stateWith({})).production.toNumber();
    const wide = cpuStats(stateWith({ [CPU.width]: 4 })).production.toNumber();
    expect(wide / narrow).toBeCloseTo(16);
  });
});

describe('memory wall', () => {
  const efficiencyAt = (clockLevel: number, registers = 0) =>
    cpuStats(stateWith({ [CPU.clock]: clockLevel, [CPU.registers]: registers })).memEfficiency;
  const levelForHz = (hz: number) => Math.round(Math.log(hz) / Math.log(CPU_BALANCE.clock.hzMultiplier));

  it('is negligible while the clock is slow (Hz and kHz)', () => {
    expect(efficiencyAt(levelForHz(10))).toBeGreaterThan(0.9999);
    expect(efficiencyAt(levelForHz(10e3))).toBeGreaterThan(0.98);
  });

  it('becomes the bottleneck in the MHz range', () => {
    const mhz = levelForHz(1e6);
    expect(efficiencyAt(mhz)).toBeLessThan(0.6);
    expect(efficiencyAt(levelForHz(5e6))).toBeLessThan(0.2);
  });

  it('is softened by registers (fewer memory accesses per instruction)', () => {
    const mhz = levelForHz(1e6);
    expect(efficiencyAt(mhz, 5)).toBeGreaterThan(efficiencyAt(mhz, 0));
  });

  it('caps IPS: past the wall, a faster clock barely helps', () => {
    const ipsAt = (level: number) =>
      cpuStats(stateWith({ [CPU.clock]: level, [CPU.registers]: 5 })).production.toNumber();
    const lowGain = ipsAt(11) / ipsAt(10); // ~100 Hz → ~170 Hz
    const highGain = ipsAt(41) / ipsAt(40); // hundreds of MHz
    expect(lowGain).toBeCloseTo(CPU_BALANCE.clock.hzMultiplier, 2);
    expect(highGain).toBeLessThan(1.01);
  });
});

describe('upgrades', () => {
  it('grows costs geometrically', () => {
    const clock = phases[0].upgrades.find((u) => u.id === CPU.clock)!;
    const { baseCost, costGrowth } = CPU_BALANCE.clock;
    expect(upgradeCost(clock, 0).toNumber()).toBeCloseTo(baseCost);
    expect(upgradeCost(clock, 3).toNumber()).toBeCloseTo(baseCost * costGrowth ** 3);
  });

  it('buys when affordable, charging the cost and raising the level', () => {
    const state = stateWith({}, 100);
    expect(buyUpgrade(state, phases, CPU.clock)).toBe('bought');
    expect(state.levels[CPU.clock]).toBe(1);
    expect(state.balance.toNumber()).toBeCloseTo(100 - CPU_BALANCE.clock.baseCost);
  });

  it('refuses purchases without enough instructions', () => {
    const state = stateWith({}, 0);
    expect(buyUpgrade(state, phases, CPU.clock)).toBe('insufficient');
    expect(state.levels[CPU.clock]).toBeUndefined();
  });

  it('refuses purchases past the max level', () => {
    const state = stateWith({ [CPU.pipeline]: 4 }, 1e30);
    expect(buyUpgrade(state, phases, CPU.pipeline)).toBe('maxed');
  });

  it('enforces requirements: predictor needs 5 stages, superscalar needs the predictor', () => {
    const rich = 1e30;
    expect(buyUpgrade(stateWith({ [CPU.pipeline]: 3 }, rich), phases, CPU.predictor)).toBe('locked');
    expect(buyUpgrade(stateWith({ [CPU.pipeline]: 4 }, rich), phases, CPU.predictor)).toBe('bought');
    expect(buyUpgrade(stateWith({ [CPU.pipeline]: 4 }, rich), phases, CPU.superscalar)).toBe('locked');
    expect(buyUpgrade(stateWith({ [CPU.pipeline]: 4, [CPU.predictor]: 1 }, rich), phases, CPU.superscalar)).toBe(
      'bought',
    );
  });

  it('needs the oscillator before the clock can be upgraded', () => {
    const state = createInitialState(0);
    state.balance = D(1e6);
    expect(buyUpgrade(state, phases, CPU.clock)).toBe('locked');
  });

  it('returns "unknown" for an id that does not exist', () => {
    expect(buyUpgrade(stateWith({}, 1e9), phases, 'cpu.nope')).toBe('unknown');
  });

  it('points the mini window at the cheapest piece still to buy', () => {
    expect(nextUpgrade(createInitialState(0), phases)?.def.id).toBe(CPU.oscillator);
    // After the oscillator: clock (1,5) is cheaper than pipeline (30) and width (2,5 k).
    expect(nextUpgrade(stateWith({}), phases)?.def.id).toBe(CPU.clock);
    // Locked pieces (predictor needs 5 stages) are skipped: width (2,5 k) beats pipeline (6,75 k).
    const midGame = stateWith({ [CPU.clock]: 40, [CPU.pipeline]: 2 });
    expect(nextUpgrade(midGame, phases)?.def.id).toBe(CPU.width);
    // Nothing left when every piece is at its max.
    const done = stateWith({
      [CPU.clock]: 45,
      [CPU.pipeline]: 4,
      [CPU.width]: 4,
      [CPU.registers]: 5,
      [CPU.predictor]: 2,
      [CPU.superscalar]: 2,
    });
    expect(nextUpgrade(done, phases)).toBeNull();
  });

  it('clamps saved levels that exceed the current max', () => {
    const state = stateWith({ [CPU.pipeline]: 99, [CPU.clock]: -3 });
    normalizeState(state, phases);
    expect(state.levels[CPU.pipeline]).toBe(4);
    expect(state.levels[CPU.clock]).toBe(0);
  });
});

describe('progress flags', () => {
  it('reveals registers, then the "?" card, then completes the phase as efficiency drops', () => {
    const state = stateWith({}, 1e40);
    expect(state.flags[CPU_FLAGS.registersRevealed]).toBeUndefined();

    let guard = 0;
    while (!state.flags[CPU_FLAGS.complete] && guard++ < 100) buyUpgrade(state, phases, CPU.clock);

    expect(state.flags[CPU_FLAGS.registersRevealed]).toBe(true);
    expect(state.flags[CPU_FLAGS.cacheTeaser]).toBe(true);
    expect(phases[0].isComplete(state)).toBe(true);
  });

  it('marks the phase when every piece but the endless clock is maxed', () => {
    const state = stateWith({ [CPU.pipeline]: 4, [CPU.width]: 4, [CPU.registers]: 5, [CPU.predictor]: 2 }, 1e40);
    expect(allUpgradesBought(state, phases[0])).toBe(false);
    state.levels[CPU.superscalar] = 1;
    expect(buyUpgrade(state, phases, CPU.superscalar)).toBe('bought');
    expect(allUpgradesBought(state, phases[0])).toBe(true);
    expect(state.flags[allBoughtFlag('cpu')]).toBe(true);
    expect(state.levels[CPU.clock] ?? 0).toBeLessThan(45);
  });

  it('keeps flags once set, even if efficiency recovers', () => {
    const state = stateWith({ [CPU.clock]: 30 }, 1e40);
    buyUpgrade(state, phases, CPU.clock);
    expect(state.flags[CPU_FLAGS.cacheTeaser]).toBe(true);
    for (let i = 0; i < 5; i++) buyUpgrade(state, phases, CPU.registers);
    expect(state.flags[CPU_FLAGS.cacheTeaser]).toBe(true);
  });
});

describe('manual clock and ticks', () => {
  it('lets the player be the clock until the oscillator is bought', () => {
    const state = createInitialState(0);
    expect(isManual(state, phases)).toBe(true);
    expect(click(state, phases).toNumber()).toBe(1);
    expect(state.balance.toNumber()).toBe(1);

    state.balance = D(CPU_BALANCE.oscillator.baseCost);
    expect(buyUpgrade(state, phases, CPU.oscillator)).toBe('bought');
    expect(isManual(state, phases)).toBe(false);
  });

  it('keeps clicks useful after the oscillator: 1 or 0,1 s of production', () => {
    const early = stateWith({});
    expect(click(early, phases).toNumber()).toBe(1);

    const late = stateWith({ [CPU.clock]: 25, [CPU.pipeline]: 4, [CPU.width]: 3 });
    const ips = cpuStats(late).production.toNumber();
    expect(clickGain(late, phases).toNumber()).toBeCloseTo(ips * CLICK_PRODUCTION_SECONDS, 3);
    const before = late.balance.toNumber();
    click(late, phases);
    expect(late.balance.toNumber() - before).toBeCloseTo(ips * CLICK_PRODUCTION_SECONDS, 0);
  });

  it('produces IPS × dt per tick and counts play time', () => {
    const state = stateWith({ [CPU.clock]: 10 });
    const ips = cpuStats(state).production.toNumber();
    for (let i = 0; i < 10; i++) tick(state, phases, 0.1);
    expect(state.balance.toNumber()).toBeCloseTo(ips, 6);
    expect(state.eraTotal.toNumber()).toBeCloseTo(ips, 6);
    expect(state.playTimeSeconds).toBeCloseTo(1);
  });
});

describe('offline progress', () => {
  it('credits current IPS × time away, at full production', () => {
    const state = stateWith({ [CPU.clock]: 10 });
    const ips = cpuStats(state).production.toNumber();
    const result = applyOffline(state, phases, 600);
    expect(result.capped).toBe(false);
    expect(result.creditedSeconds).toBe(600);
    expect(state.balance.toNumber()).toBeCloseTo(ips * 600, 3);
  });

  it('caps the credited time at 2 hours', () => {
    const state = stateWith({ [CPU.clock]: 10 });
    const ips = cpuStats(state).production.toNumber();
    const result = computeOffline(state, phases, 5 * 60 * 60);
    expect(OFFLINE_CAP_SECONDS).toBe(7200);
    expect(result.capped).toBe(true);
    expect(result.awaySeconds).toBe(18_000);
    expect(result.creditedSeconds).toBe(7200);
    expect(result.gained.toNumber()).toBeCloseTo(ips * 7200, 3);
  });

  it('takes the limit from the stats, so an upgrade (the No-break) can raise it', () => {
    const cpu = createCpuLogic();
    const withNoBreak = { ...cpu, computeStats: (s: GameState, inputs: EraResults) => ({ ...cpu.computeStats(s, inputs), offlineCapSeconds: 8 * 3600 }) };
    const state = stateWith({ [CPU.clock]: 10 });
    const result = computeOffline(state, [withNoBreak], 5 * 3600);
    expect(result.capSeconds).toBe(8 * 3600);
    expect(result.capped).toBe(false);
    expect(result.creditedSeconds).toBe(5 * 3600);
  });

  it('ignores negative or broken time (clock changed backwards)', () => {
    const state = stateWith({ [CPU.clock]: 10 });
    expect(computeOffline(state, phases, -500).gained.toNumber()).toBe(0);
    expect(computeOffline(state, phases, Number.NaN).gained.toNumber()).toBe(0);
  });
});

describe('clicks per era', () => {
  it('give the era\'s own base value when it has one (a whole word in the memory era)', async () => {
    const { memoriaLogic } = await import('../eras/memoria/logic');
    const state = createInitialState(0, 'memoria');
    expect(clickGain(state, [memoriaLogic]).toNumber()).toBe(8);
  });
});
