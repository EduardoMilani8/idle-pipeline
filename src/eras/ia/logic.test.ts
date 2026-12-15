import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { IA_BALANCE as B } from './balance';
import { IA_DEBUG } from './debug';
import { IA, IA_FLAGS, iaLogic, trainingOps } from './logic';

function campus(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'ia');
  state.levels = { [IA.script]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = state.results) => iaLogic.computeStats(state, inputs);
const upgrade = (id: string) => iaLogic.upgrades.find((u) => u.id === id)!;

describe('Era 7: the scaling law', () => {
  it('starts by hand: no production until the training script', () => {
    const state = createInitialState(0, 'ia');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(stats(campus()).production.toNumber()).toBeCloseTo(B.baseAnswers);
  });

  it('follows the Chinchilla law: loss = 1,69 + A ÷ P^0,34 + B ÷ D^0,28', () => {
    // the Transformer (factor 1) with the Chinchilla model's size: 70 bi parameters, 1,4 tri tokens
    const chinchilla = stats(campus({ [IA.architecture]: 3, [IA.params]: 16, [IA.data]: 16 }));
    const expected = B.law.floor + B.law.a / chinchilla.params ** B.law.alpha + B.law.b / chinchilla.tokens ** B.law.beta;
    expect(chinchilla.loss).toBeCloseTo(expected);
    expect(chinchilla.loss).toBeLessThan(2);
  });

  it('never goes below the floor, however big the model', () => {
    const huge = stats(campus({ [IA.architecture]: 3, [IA.params]: 60, [IA.data]: 60 }));
    expect(huge.loss).toBeGreaterThan(B.law.floor);
    expect(huge.loss).toBeLessThan(B.law.floor + 0.01);
  });

  it('gains less and less from the same side: parameters and data have to grow together', () => {
    const lopsided = stats(campus({ [IA.params]: 12, [IA.data]: 0 }));
    const balanced = stats(campus({ [IA.params]: 6, [IA.data]: 6 }));
    // the same 12 doublings, spread over both sides, take the loss further down
    expect(balanced.loss).toBeLessThan(lopsided.loss);
    expect(lopsided.dataLoss).toBeGreaterThan(lopsided.paramsLoss);
  });

  it('makes each architecture use the same model better, the Transformer last', () => {
    const losses = [0, 1, 2, 3].map((level) => stats(campus({ [IA.architecture]: level })).loss);
    for (let i = 1; i < losses.length; i++) expect(losses[i]).toBeLessThan(losses[i - 1]);
  });

  it('values each answer by the model’s quality and the campus’s compute', () => {
    const base = stats(campus());
    expect(base.quality).toBeCloseTo(1);
    const better = stats(campus({ [IA.params]: 1, [IA.data]: 1 }));
    expect(better.quality).toBeGreaterThan(1);
    const twice = stats(campus({ [IA.gpus]: 1 }));
    expect(twice.production.toNumber()).toBeCloseTo(2 * base.production.toNumber());
    const fp16 = stats(campus({ [IA.precision]: 2 }));
    expect(fp16.flops).toBeCloseTo(4 * base.flops);
  });
});

describe('Era 7: the compute limit', () => {
  it('counts a run as 6 × parameters × tokens operations', () => {
    expect(trainingOps(1e9, 2e10)).toBe(1.2e20);
    const s = stats(campus({ [IA.params]: 4, [IA.data]: 4 }));
    expect(s.trainingOps).toBe(6 * s.params * s.tokens);
    expect(s.trainingDays).toBeCloseTo(s.trainingOps / s.flops / 86_400);
  });

  it('only sells a bigger model or more data if the run still fits in 30 days', () => {
    // 256 GPUs and a model already as big as they can train: a 16-day run
    const state = campus({ [IA.gpus]: 8, [IA.params]: 10, [IA.data]: 11 });
    expect(stats(state).trainingDays).toBeGreaterThan(15);
    expect(stats(state).trainingDays).toBeLessThan(30);
    // twice the model or the data would take 32 days
    expect(upgrade(IA.params).isAvailable(state)).toBe(false);
    expect(upgrade(IA.data).isAvailable(state)).toBe(false);
    // twice the GPUs: it fits again
    state.levels[IA.gpus] = 9;
    expect(upgrade(IA.params).isAvailable(state)).toBe(true);
    expect(upgrade(IA.data).isAvailable(state)).toBe(true);
  });

  it('makes the campus faster with the datacenter from the deploy', () => {
    const state = campus();
    const plain = stats(state);
    state.results = { datacenter: { speedup: 3_072 } };
    const deployed = stats(state);
    expect(deployed.deployBonus).toBeCloseTo(1.5);
    expect(deployed.flops).toBeCloseTo(1.5 * plain.flops);
    expect(deployed.production.toNumber()).toBeCloseTo(1.5 * plain.production.toNumber());
  });
});

describe('Era 7: the end in v0.8', () => {
  it('ends with the loss down to about the Chinchilla model’s', () => {
    const state = campus({ ...IA_DEBUG.end });
    updateProgress(state, [iaLogic]);
    expect(stats(state).loss).toBeLessThanOrEqual(B.complete.maxLoss);
    expect(hasFlag(state, IA_FLAGS.complete)).toBe(true);
    // without the Transformer: not yet
    const almost = campus({ ...IA_DEBUG.end, [IA.architecture]: 2 });
    updateProgress(almost, [iaLogic]);
    expect(iaLogic.isComplete(almost)).toBe(false);
  });

  it('the test panel presets: the middle runs and is not over', () => {
    const state = campus({ ...IA_DEBUG.middle });
    updateProgress(state, [iaLogic]);
    expect(stats(state).manual).toBe(false);
    expect(iaLogic.isComplete(state)).toBe(false);
  });
});
