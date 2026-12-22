import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { ERA_LOGICS } from '../logic-registry';
import { MODEL, modelBonus } from '../pieces';
import { CIDADE_BALANCE as B } from './balance';
import { darkHours, runDay, servedShare, shapeOf } from './day';
import { CIDADE_DEBUG } from './debug';
import { CIDADE, CIDADE_FLAGS, cidadeLogic } from './logic';

function city(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'cidade');
  state.levels = { [CIDADE.relay]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = state.results) => cidadeLogic.computeStats(state, inputs);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

describe('Era 8: a day in the city', () => {
  const day = { averageMw: 1, flex: 0, plantsMw: 1, storageMwh: 0, efficiency: 0.9 };

  it('has a curve with an average of 1 and its peak at 19 h', () => {
    const shape = shapeOf(0);
    expect(shape).toHaveLength(24);
    expect(sum(shape) / 24).toBeCloseTo(1);
    expect(shape.indexOf(Math.max(...shape))).toBe(19);
  });

  it('gets flatter with the smart grid, with the same energy', () => {
    expect(Math.max(...shapeOf(0.5))).toBeLessThan(Math.max(...shapeOf(0)));
    expect(sum(shapeOf(0.5))).toBeCloseTo(24);
    for (const share of shapeOf(1)) expect(share).toBeCloseTo(1);
  });

  it('leaves the peak in the dark when the plants only cover the average', () => {
    const hours = runDay(day);
    expect(hours[19].dark).toBeGreaterThan(0.3);
    expect(hours[4].dark).toBe(0);
    expect(servedShare(hours)).toBeLessThan(1);
  });

  it('carries the spare energy of dawn to the evening with the batteries', () => {
    const without = runDay({ ...day, plantsMw: 1.2 });
    const withBattery = runDay({ ...day, plantsMw: 1.2, storageMwh: 4 });
    expect(darkHours(without)).toBeGreaterThan(0.5);
    expect(darkHours(withBattery)).toBe(0);
    expect(withBattery[19].battery).toBeGreaterThan(0);
    // never delivers more than was asked, never more than was stored
    for (const hour of withBattery) {
      expect(hour.plants + hour.battery).toBeLessThanOrEqual(hour.demand + 1e-9);
      expect(hour.charge).toBeGreaterThanOrEqual(0);
      expect(hour.charge).toBeLessThanOrEqual(1);
    }
  });

  it('cannot make energy: batteries do not help when the plants are below the average', () => {
    const hours = runDay({ ...day, plantsMw: 0.6, storageMwh: 100 });
    expect(servedShare(hours)).toBeLessThanOrEqual(0.6 + 1e-9);
  });
});

describe('Era 8: the city', () => {
  it('starts by hand: no production until the photocell relay', () => {
    const state = createInitialState(0, 'cidade');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(stats(city()).production.toNumber()).toBeGreaterThan(0.8);
  });

  it('loses with more homes than the plants hold: the blackout costs more than the homes bring', () => {
    const before = stats(city());
    const after = stats(city({ [CIDADE.homes]: 1 }));
    expect(after.darkHours).toBeGreaterThan(before.darkHours);
    expect(after.production.toNumber()).toBeLessThan(before.production.toNumber());
    // with plants to match, the same homes pay off
    expect(stats(city({ [CIDADE.homes]: 1, [CIDADE.plants]: 2 })).production.toNumber()).toBeGreaterThan(before.production.toNumber() * 1.5);
  });

  it('adds the latencies: improving only one side stops paying off', () => {
    expect(stats(city()).latencyMs).toBe(80);
    const fiberOnly = stats(city({ [CIDADE.lastMile]: 3 }));
    expect(fiberOnly.latencyMs).toBe(52);
    const both = stats(city({ [CIDADE.lastMile]: 2, [CIDADE.edge]: 1 }));
    expect(both.latencyMs).toBe(25);
    expect(both.speed).toBeGreaterThan(fiberOnly.speed);
  });

  it("counts the AI model: ×1 at the minimum loss, more the closer to the floor", () => {
    expect(modelBonus(null)).toBe(1);
    expect(modelBonus({ loss: MODEL.referenceLoss })).toBe(1);
    expect(modelBonus({ loss: 1.82 })).toBeCloseTo(2);
    const plain = stats(city()).production.toNumber();
    expect(stats(city(), { ia: { loss: 1.82 } }).production.toNumber()).toBeCloseTo(plain * 2);
  });

  it('is over with a million homes, no blackout and everything within 10 ms', () => {
    const early = city(CIDADE_DEBUG.middle);
    updateProgress(early, ERA_LOGICS);
    expect(hasFlag(early, CIDADE_FLAGS.complete)).toBe(false);
    const end = city(CIDADE_DEBUG.end);
    updateProgress(end, ERA_LOGICS);
    const s = stats(end);
    expect(s.homes).toBeGreaterThanOrEqual(B.complete.homes);
    expect(s.served).toBeGreaterThanOrEqual(B.complete.served);
    expect(s.latencyMs).toBeLessThanOrEqual(B.complete.latencyMs);
    expect(hasFlag(end, CIDADE_FLAGS.complete)).toBe(true);
  });
});
