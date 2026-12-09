// The era machinery with two tiny made-up eras, so the tests are about the
// core only (no real era rules).
import { describe, expect, it } from 'vitest';
import { D, ZERO } from './decimal';
import {
  advanceEra,
  allBoughtFlag,
  buyUpgrade,
  canAdvance,
  computeStats,
  currentEra,
  listUpgrades,
  nextEra,
  normalizeState,
  updateProgress,
} from './engine';
import type { EraLogic, EraResults, EraStats } from './era';
import { createInitialState, getLevel, type GameState } from './state';

const always = () => true;

/** Era "sand": 1 unit/s per shovel; ready to move on with 3 shovels; delivers its shovel count. */
const sand: EraLogic = {
  id: 'sand',
  upgrades: [{ id: 'sand.shovel', maxLevel: 5, baseCost: 10, costGrowth: 2, isRevealed: always, isAvailable: always }],
  computeStats: (state) => ({
    production: D(getLevel(state, 'sand.shovel')),
    offlineCapSeconds: 7200,
    manual: getLevel(state, 'sand.shovel') === 0,
  }),
  updateProgress: () => {},
  isComplete: (state) => getLevel(state, 'sand.shovel') >= 3,
  transition: {
    isReady: (state) => getLevel(state, 'sand.shovel') >= 3,
    result: (state) => ({ shovels: getLevel(state, 'sand.shovel') }),
  },
};

/** Era "chip": produces 100 × the shovels frozen by the sand era. */
const chip: EraLogic = {
  id: 'chip',
  upgrades: [{ id: 'chip.clock', maxLevel: 1, baseCost: 1, costGrowth: 1, isRevealed: always, isAvailable: always }],
  computeStats: (_state, inputs: EraResults): EraStats => ({
    production: D(100 * (inputs.sand?.shovels ?? 0)),
    offlineCapSeconds: 7200,
    manual: false,
  }),
  updateProgress: () => {},
  isComplete: () => false,
};

const eras = [sand, chip];

function readySandState(): GameState {
  const state = createInitialState(0);
  state.levels['sand.shovel'] = 4;
  state.balance = D(500);
  state.eraTotal = D(900);
  return state;
}

describe('the current era', () => {
  it('is the first era of the route for a new game (empty or unknown id)', () => {
    expect(currentEra(createInitialState(0), eras).id).toBe('sand');
    expect(currentEra(createInitialState(0, 'nope'), eras).id).toBe('sand');
    expect(currentEra(createInitialState(0, 'chip'), eras).id).toBe('chip');
  });

  it('fixes an unknown era id when a save is loaded', () => {
    const state = createInitialState(0, 'removed-era');
    normalizeState(state, eras);
    expect(state.era).toBe('sand');
  });

  it('knows the next era in the route', () => {
    expect(nextEra(eras, 'sand')?.id).toBe('chip');
    expect(nextEra(eras, 'chip')).toBeUndefined();
  });

  it('only lists and sells the current era\'s upgrades', () => {
    const state = createInitialState(0, 'chip');
    state.balance = D(1e6);
    expect(listUpgrades(state, eras).map((u) => u.def.id)).toEqual(['chip.clock']);
    expect(buyUpgrade(state, eras, 'sand.shovel')).toBe('unknown');
  });
});

describe('moving to the next era', () => {
  it('is not allowed before the bottleneck', () => {
    const state = createInitialState(0);
    state.levels['sand.shovel'] = 2;
    expect(canAdvance(state, eras)).toBe(false);
    expect(advanceEra(state, eras)).toBe(false);
    expect(state.era).toBe('');
  });

  it('freezes the piece, switches era and starts the new currency from zero', () => {
    const state = readySandState();
    expect(canAdvance(state, eras)).toBe(true);
    expect(advanceEra(state, eras)).toBe(true);

    expect(state.era).toBe('chip');
    expect(state.results.sand).toEqual({ shovels: 4 });
    expect(state.balance.eq(ZERO)).toBe(true);
    expect(state.eraTotal.eq(ZERO)).toBe(true);
    // The finished era's levels stay (its drawing can still show them).
    expect(state.levels['sand.shovel']).toBe(4);
  });

  it('feeds the frozen piece into the next era\'s formula', () => {
    const state = readySandState();
    advanceEra(state, eras);
    expect(computeStats(state, eras).production.toNumber()).toBe(400);
  });

  it('is one way: the last era built has nowhere to go', () => {
    const state = readySandState();
    advanceEra(state, eras);
    expect(canAdvance(state, eras)).toBe(false);
    expect(advanceEra(state, eras)).toBe(false);
  });

  it('marks "every piece bought" per era', () => {
    const state = createInitialState(0, 'chip');
    state.levels['chip.clock'] = 1;
    updateProgress(state, eras);
    expect(state.flags[allBoughtFlag('chip')]).toBe(true);
    expect(state.flags[allBoughtFlag('sand')]).toBeUndefined();
  });
});
