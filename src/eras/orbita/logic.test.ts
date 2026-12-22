import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { ERA_LOGICS } from '../logic-registry';
import { planetBonus } from '../pieces';
import { ORBITA_BALANCE as B } from './balance';
import { ORBITA_DEBUG } from './debug';
import { ORBITA, ORBITA_FLAGS, orbitaLogic, payloadShareOf } from './logic';

function pad(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'orbita');
  state.levels = { [ORBITA.pad]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = state.results) => orbitaLogic.computeStats(state, inputs);
const production = (levels: Record<string, number>) => stats(pad(levels)).production.toNumber();

describe('Era 11: the rocket equation', () => {
  it('starts by hand: no production until the launch pad', () => {
    const state = createInitialState(0, 'orbita');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(production({})).toBeGreaterThan(0.5);
  });

  it('gives real payload shares: about 3% to low orbit on kerosene, nothing at all on a single stage', () => {
    expect(payloadShareOf(9.4, 3.3, 2)).toBeCloseTo(0.0306, 3);
    expect(payloadShareOf(9.4, 3.3, 1)).toBe(0);
    expect(payloadShareOf(15.1, 2.6, 2)).toBe(0); // solids never reach the Moon with two stages
  });

  it('gains less with each stage added', () => {
    const [two, three, four] = [2, 3, 4].map((n) => payloadShareOf(9.4, 3.6, n));
    expect(three).toBeGreaterThan(two);
    expect(four).toBeGreaterThan(three);
    expect(four - three).toBeLessThan(three - two);
  });

  it('adds up to a whole rocket', () => {
    const s = stats(pad(ORBITA_DEBUG.middle));
    expect(s.payloadShare + s.structureShare + s.propellantShare).toBeCloseTo(1);
  });

  it('loses production going to the Moon too early, and gains with a good rocket', () => {
    expect(production({ [ORBITA.destination]: 2 })).toBeLessThan(production({}));
    const good = { [ORBITA.propellant]: 3, [ORBITA.stages]: 1, [ORBITA.ecc]: 2 };
    expect(production({ ...good, [ORBITA.destination]: 2 })).toBeGreaterThan(production(good));
  });

  it('only sells a destination the rocket can reach, so the production never stops', () => {
    const destination = orbitaLogic.upgrades.find((def) => def.id === ORBITA.destination)!;
    expect(destination.isAvailable(pad())).toBe(false);
    expect(destination.isAvailable(pad({ [ORBITA.propellant]: 1, [ORBITA.stages]: 1 }))).toBe(true);
    for (let propellant = 0; propellant < 5; propellant++) {
      for (let stages = 0; stages < 3; stages++) {
        for (let at = 0; at < 2; at++) {
          const levels = { [ORBITA.propellant]: propellant, [ORBITA.stages]: stages, [ORBITA.destination]: at };
          if (destination.isAvailable(pad(levels))) expect(production({ ...levels, [ORBITA.destination]: at + 1 })).toBeGreaterThan(0);
        }
      }
    }
  });

  it('reuses rockets up to the limit of the work on the ground (Amdahl again)', () => {
    const bonus = [0, 1, 2, 3, 4].map((level) => stats(pad({ [ORBITA.reuse]: level })).reuseBonus);
    expect(bonus[0]).toBeCloseTo(1);
    expect(bonus[4]).toBeCloseTo(10);
    expect(bonus[4]).toBeLessThan(1.1 / B.reuse.groundShare);
  });

  it('loses bits to radiation, more on the Moon; the code costs 8 bits in 72 and pays off', () => {
    expect(stats(pad()).usefulShare).toBeCloseTo(0.8);
    expect(stats(pad({ [ORBITA.destination]: 2 })).usefulShare).toBeCloseTo(0.4);
    expect(stats(pad({ [ORBITA.destination]: 2, [ORBITA.ecc]: 3 })).usefulShare).toBeCloseTo((1 - 0.024) * (64 / 72));
  });

  it('counts the planet from Era 10: ×1 at type I, ×1,2 at 14,4 PW', () => {
    expect(planetBonus(null)).toBe(1);
    expect(planetBonus({ watts: 1e16 })).toBe(1);
    expect(planetBonus({ watts: 1.44e16 })).toBeCloseTo(1.2);
  });

  it('is over with a thousand tonnes on the Moon in one launch', () => {
    const early = pad(ORBITA_DEBUG.middle);
    updateProgress(early, ERA_LOGICS);
    expect(hasFlag(early, ORBITA_FLAGS.complete)).toBe(false);
    const end = pad(ORBITA_DEBUG.end);
    updateProgress(end, ERA_LOGICS);
    expect(stats(end).payloadTonnes).toBeGreaterThanOrEqual(1000);
    expect(hasFlag(end, ORBITA_FLAGS.complete)).toBe(true);
  });
});
