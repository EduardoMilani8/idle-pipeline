import { describe, expect, it } from 'vitest';
import { D } from '../../core/decimal';
import { advanceEra, buyUpgrade, canAdvance, click, computeStats, isManual } from '../../core/engine';
import type { EraLogic } from '../../core/era';
import { createInitialState, type GameState } from '../../core/state';
import { MATERIA_BALANCE as B, STATIONS } from './balance';
import { createMateriaLogic, MATERIA, purityFraction, stationCapacity } from './logic';
import type { MateriaStats } from './stats';

const materia = createMateriaLogic();
const eras = [materia];
const stats = (state: GameState) => computeStats(state, eras) as MateriaStats;

function running(levels: Record<string, number> = {}, balance = 0): GameState {
  const state = createInitialState(0, 'materia');
  state.levels = { [MATERIA.conveyor]: 1, ...levels };
  state.balance = D(balance);
  return state;
}

describe('the production line', () => {
  it('starts by hand: "tu és a pá", 1 g per click, no production', () => {
    const state = createInitialState(0, 'materia');
    expect(isManual(state, eras)).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(click(state, eras).toNumber()).toBe(1);
  });

  it('runs by itself once the conveyor is bought', () => {
    const state = createInitialState(0, 'materia');
    state.balance = D(B.conveyor.baseCost);
    expect(buyUpgrade(state, eras, MATERIA.conveyor)).toBe('bought');
    expect(isManual(state, eras)).toBe(false);
    expect(stats(state).production.toNumber()).toBeGreaterThan(0);
  });

  it('produces at the pace of its slowest station, times the yield', () => {
    const s = stats(running());
    const slowest = Math.min(...STATIONS.map((station) => s.capacities[station]));
    expect(s.capacities[s.bottleneck]).toBe(slowest);
    expect(s.production.toNumber()).toBeCloseTo(slowest * s.yield);
  });

  it('does not speed up when a station that is not the bottleneck improves', () => {
    const state = running();
    const before = stats(state);
    const notBottleneck = STATIONS.find((station) => station !== before.bottleneck)!;
    state.levels[MATERIA.station(notBottleneck)] = 3;
    expect(stats(state).production.toNumber()).toBeCloseTo(before.production.toNumber());
  });

  it('speeds up when the bottleneck improves, and the bottleneck moves', () => {
    const state = running();
    const before = stats(state);
    state.levels[MATERIA.station(before.bottleneck)] = 1;
    const after = stats(state);
    expect(after.production.toNumber()).toBeGreaterThan(before.production.toNumber());
    expect(after.bottleneck).not.toBe(before.bottleneck);
  });
});

describe('purity and wafer diameter', () => {
  it('each nine cuts the scrap but slows the purification down', () => {
    const state = running();
    const before = stats(state);
    state.levels[MATERIA.purity] = 1;
    const after = stats(state);
    expect(after.nines).toBe(3);
    expect(after.yield).toBeGreaterThan(before.yield);
    expect(after.capacities.purificacao).toBeCloseTo(before.capacities.purificacao * B.purity.purificationSlowdown);
  });

  it('reads 9 nines as 99,9999999%', () => {
    expect(purityFraction(9)).toBeCloseTo(0.999999999, 12);
  });

  it('a bigger wafer needs a bigger crystal puller', () => {
    const rich = 1e12;
    const noCrystal = running({}, rich);
    expect(buyUpgrade(noCrystal, eras, MATERIA.diameter)).toBe('locked');
    const withCrystal = running({ [MATERIA.station('cristal')]: B.diameter.crystalLevelNeeded[0] }, rich);
    expect(buyUpgrade(withCrystal, eras, MATERIA.diameter)).toBe('bought');
    expect(stats(withCrystal).waferMm).toBe(150);
  });

  it('a bigger wafer slices more silicon per cut and wastes less edge', () => {
    const small = running();
    const big = running({ [MATERIA.diameter]: 3 });
    expect(stationCapacity(big, 'fatiamento')).toBeCloseTo(stationCapacity(small, 'fatiamento') * 3);
    expect(stats(big).yield).toBeGreaterThan(stats(small).yield);
  });
});

describe('the first wafer (moving on)', () => {
  /** A stand-in for the next era, to test the transition. */
  const next: EraLogic = {
    id: 'next',
    upgrades: [],
    computeStats: () => ({ production: D(0), offlineCapSeconds: 7200, manual: true }),
    updateProgress: () => {},
    isComplete: () => false,
  };

  it('needs 9 nines and a 300 mm wafer', () => {
    expect(canAdvance(running({ [MATERIA.purity]: 7, [MATERIA.diameter]: 2 }), [materia, next])).toBe(false);
    expect(canAdvance(running({ [MATERIA.purity]: 6, [MATERIA.diameter]: 3 }), [materia, next])).toBe(false);
    expect(canAdvance(running({ [MATERIA.purity]: 7, [MATERIA.diameter]: 3 }), [materia, next])).toBe(true);
  });

  it('freezes the wafer as the piece the next era gets', () => {
    const state = running({ [MATERIA.purity]: 8, [MATERIA.diameter]: 4 });
    expect(advanceEra(state, [materia, next])).toBe(true);
    expect(state.era).toBe('next');
    expect(state.results.materia).toEqual({ nines: 10, waferMm: 450 });
  });
});
