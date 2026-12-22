import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { DATACENTER_BALANCE as B } from './balance';
import { DATACENTER_DEBUG } from './debug';
import { amdahl, DATACENTER, DATACENTER_FLAGS, datacenterLogic } from './logic';

function hall(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'datacenter');
  state.levels = { [DATACENTER.rack]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = {}) => datacenterLogic.computeStats(state, inputs);
// Plenty of power and network, so only the servers bought limit.
const unlimited = { [DATACENTER.power]: 20, [DATACENTER.network]: 3 };

describe('Era 6: Amdahl’s law', () => {
  it('starts by hand: no production until the first rack', () => {
    const state = createInitialState(0, 'datacenter');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(stats(hall()).production.toNumber()).toBeCloseTo(B.tasksPerServer);
  });

  it('speeds up 1 ÷ (s + (1 − s) ÷ N), and never past 1 ÷ s', () => {
    expect(amdahl(0.5, 1)).toBe(1);
    expect(amdahl(0.5, 2)).toBeCloseTo(4 / 3);
    expect(amdahl(0.05, 1_000_000)).toBeCloseTo(20, 1);
    expect(amdahl(0, 64)).toBe(64);
  });

  it('wastes more servers the more there are: the efficiency falls', () => {
    const few = stats(hall({ ...unlimited, [DATACENTER.servers]: 3, [DATACENTER.parallel]: 3 }));
    const many = stats(hall({ ...unlimited, [DATACENTER.servers]: 10, [DATACENTER.parallel]: 3 }));
    expect(many.speedup).toBeGreaterThan(few.speedup);
    expect(many.efficiency).toBeLessThan(few.efficiency);
    expect(many.speedup).toBeLessThan(many.ceiling);
    expect(many.ceiling).toBeCloseTo(1 / B.parallel.serialShare[3]);
  });

  it('raises the ceiling with parallelization', () => {
    const before = stats(hall({ ...unlimited, [DATACENTER.servers]: 10, [DATACENTER.parallel]: 3 }));
    const after = stats(hall({ ...unlimited, [DATACENTER.servers]: 10, [DATACENTER.parallel]: 6 }));
    expect(after.speedup / before.speedup).toBeGreaterThan(4);
  });

  it('runs only the servers the power turns on; a lower PUE turns on more', () => {
    const tight = stats(hall({ [DATACENTER.servers]: 6, [DATACENTER.network]: 3 }));
    expect(tight.serversBought).toBe(64);
    expect(tight.serversPowered).toBe(Math.floor(B.power.baseKw / (B.cooling.pue[0] * B.serverKw)));
    expect(tight.limitedBy).toBe('power');
    const cooled = stats(hall({ [DATACENTER.servers]: 6, [DATACENTER.network]: 3, [DATACENTER.cooling]: 3 }));
    expect(cooled.serversPowered).toBeGreaterThan(tight.serversPowered);
    expect(cooled.pue).toBe(B.cooling.pue[3]);
  });

  it('lets only as many work together as the network joins', () => {
    const s = stats(hall({ [DATACENTER.servers]: 8, [DATACENTER.power]: 20 }));
    expect(s.servers).toBe(B.network.cluster[0]);
    expect(s.limitedBy).toBe('network');
  });

  it('makes each server faster with each generation', () => {
    const s = stats(hall({ [DATACENTER.generation]: 3 }));
    expect(s.tasksPerServer).toBeCloseTo(B.tasksPerServer * B.generation.factor ** 3);
  });

  it('values each task by the SLA from Era 5', () => {
    const plain = stats(hall());
    const sla = stats(hall(), { rede: { satisfaction: 0.95 } });
    expect(sla.slaBonus).toBeCloseTo(Math.SQRT2);
    expect(sla.production.div(plain.production).toNumber()).toBeCloseTo(Math.SQRT2);
  });

  it('ends with 4.096 servers working together and a speedup of 2.048', () => {
    const state = hall({ ...DATACENTER_DEBUG.end });
    updateProgress(state, [datacenterLogic]);
    expect(stats(state).servers).toBeGreaterThanOrEqual(B.complete.servers);
    expect(hasFlag(state, DATACENTER_FLAGS.complete)).toBe(true);
    // one level of parallelization less: not yet
    const almost = hall({ ...DATACENTER_DEBUG.end, [DATACENTER.parallel]: 9 });
    updateProgress(almost, [datacenterLogic]);
    expect(datacenterLogic.isComplete(almost)).toBe(false);
  });

  it('the test panel presets: the middle runs and is not over', () => {
    const state = hall({ ...DATACENTER_DEBUG.middle });
    updateProgress(state, [datacenterLogic]);
    expect(stats(state).manual).toBe(false);
    expect(datacenterLogic.isComplete(state)).toBe(false);
  });
});
