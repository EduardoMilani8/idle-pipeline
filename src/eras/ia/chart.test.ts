import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../core/state';
import { IA_BALANCE as B } from './balance';
import { frontier, lossOf, xOf, yOf } from './chart';
import { IA, iaLogic } from './logic';

describe('Era 7: the loss × compute chart', () => {
  it('places the first and the last runs inside the chart', () => {
    const first = createInitialState(0, 'ia');
    first.levels = { [IA.script]: 1 };
    const last = createInitialState(0, 'ia');
    last.levels = { [IA.script]: 1, [IA.params]: 20, [IA.data]: 20, [IA.architecture]: 3, [IA.gpus]: 16 };
    for (const state of [first, last]) {
      const stats = iaLogic.computeStats(state, {});
      expect(xOf(stats.trainingOps)).toBeGreaterThanOrEqual(0);
      expect(xOf(stats.trainingOps)).toBeLessThanOrEqual(1);
      expect(yOf(stats.loss)).toBeGreaterThan(0);
      expect(yOf(stats.loss)).toBeLessThan(1);
    }
  });

  it('draws lower losses lower, and the floor at the bottom', () => {
    expect(yOf(2)).toBeLessThan(yOf(3));
    expect(yOf(B.law.floor)).toBe(0);
  });

  it('agrees with the game’s loss', () => {
    const state = createInitialState(0, 'ia');
    state.levels = { [IA.script]: 1, [IA.params]: 9, [IA.data]: 9, [IA.architecture]: 2 };
    const stats = iaLogic.computeStats(state, {});
    expect(lossOf(stats.params, stats.tokens, stats.architectureFactor)).toBeCloseTo(stats.loss);
  });

  it('puts a balanced run (20 tokens per parameter) on the frontier', () => {
    const state = createInitialState(0, 'ia');
    state.levels = { [IA.script]: 1, [IA.params]: 12, [IA.data]: 12, [IA.architecture]: 3 };
    const stats = iaLogic.computeStats(state, {});
    const line = frontier(1, 2001);
    const closest = line.reduce((a, b) => (Math.abs(Math.log(b[0] / stats.trainingOps)) < Math.abs(Math.log(a[0] / stats.trainingOps)) ? b : a));
    expect(closest[1]).toBeCloseTo(stats.loss, 2);
  });

  it('moves the whole frontier down with a better architecture', () => {
    const perceptron = frontier(B.architecture.factor[0]);
    const transformer = frontier(B.architecture.factor[3]);
    perceptron.forEach(([, loss], i) => expect(transformer[i][1]).toBeLessThan(loss));
  });
});
