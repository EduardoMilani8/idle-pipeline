import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { ERA_LOGICS } from '../logic-registry';
import { continentBonus } from '../pieces';
import { PLANETA_BALANCE as B } from './balance';
import { PLANETA_DEBUG } from './debug';
import { kardashevOf, LANDAUER_OPS_PER_JOULE, PLANETA, PLANETA_FLAGS, planetaLogic, warmingOf } from './logic';

function world(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'planeta');
  state.levels = { [PLANETA.grid]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = state.results) => planetaLogic.computeStats(state, inputs);
const production = (levels: Record<string, number>) => stats(world(levels)).production.toNumber();

describe('Era 10: energy and heat', () => {
  it('starts by hand: no production until the world grid', () => {
    const state = createInitialState(0, 'planeta');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(production({})).toBeGreaterThan(0.4);
  });

  it('measures the Kardashev scale: today 0,73, type I at 10¹⁶ W', () => {
    expect(kardashevOf(2e13)).toBeCloseTo(0.73, 2);
    expect(kardashevOf(1e16)).toBeCloseTo(1, 10);
  });

  it("knows the world's warming today, and the heat of a type I civilization without the Sun", () => {
    expect(warmingOf(2e13, 0, 0).warmingC).toBeCloseTo(1.31, 1);
    // 10¹⁶ W with no fossil fuel, 30% of it turned into new heat: 1,8 °C
    const typeOne = warmingOf(1e16, 4, 0);
    expect(typeOne.co2C).toBe(0);
    expect(typeOne.heatC).toBeGreaterThan(1.5);
    expect(warmingOf(1e16, 4, 2).heatC).toBeLessThan(1.5); // the radiators solve it
  });

  it('yields less with more energy past the limit, until the mix changes', () => {
    expect(production({ [PLANETA.energy]: 2 })).toBeLessThan(production({ [PLANETA.energy]: 0 }));
    expect(production({ [PLANETA.energy]: 2, [PLANETA.mix]: 2 })).toBeGreaterThan(production({ [PLANETA.energy]: 0, [PLANETA.mix]: 2 }));
  });

  it("never computes past Landauer's limit", () => {
    expect(LANDAUER_OPS_PER_JOULE).toBeGreaterThan(3.4e20);
    expect(LANDAUER_OPS_PER_JOULE).toBeLessThan(3.6e20);
    const best = stats(world({ [PLANETA.efficiency]: B.efficiency.maxLevel }));
    expect(best.landauerShare).toBeGreaterThan(0.7);
    expect(best.landauerShare).toBeLessThanOrEqual(1);
  });

  it('reaches one more continent per cable, and more people and less latency with the satellites', () => {
    expect(stats(world()).people).toBe(440);
    expect(stats(world({ [PLANETA.cables]: 5 })).people).toBe(8141);
    const [none, all] = [0, 4].map((level) => stats(world({ [PLANETA.satellites]: level })));
    expect(none.latencyMs).toBeCloseTo(135);
    expect(all.latencyMs).toBeCloseTo(73.4, 0);
    expect(all.online).toBe(all.people);
  });

  it('counts the continent from Era 9: ×1 at 7,5 ms, ×1,25 at 6 ms', () => {
    expect(continentBonus(null)).toBe(1);
    expect(continentBonus({ latencyMs: 7.5 })).toBe(1);
    expect(continentBonus({ latencyMs: 6 })).toBeCloseTo(1.25);
  });

  it('is over at type I within 1,5 °C, and not before', () => {
    const hot = world({ ...PLANETA_DEBUG.end, [PLANETA.radiators]: 0, [PLANETA.mix]: 3 });
    updateProgress(hot, ERA_LOGICS);
    expect(stats(hot).kardashev).toBeGreaterThanOrEqual(1);
    expect(hasFlag(hot, PLANETA_FLAGS.complete)).toBe(false);
    const end = world(PLANETA_DEBUG.end);
    updateProgress(end, ERA_LOGICS);
    expect(hasFlag(end, PLANETA_FLAGS.complete)).toBe(true);
  });
});
