import { describe, expect, it } from 'vitest';
import { D } from '../core/decimal';
import { canAdvance, computeStats, isManual, updateProgress } from '../core/engine';
import { createInitialState, hasFlag, setFlag } from '../core/state';
import { ERA_DEBUG_PRESETS } from '../eras/debug-presets';
import { ERA_LOGICS } from '../eras/logic-registry';
import { ERA_MODULES } from '../eras/registry';
import { departSeenFlag } from '../eras/types';
import { canDepart, cycleNow, erasOf } from '../worlds/logic';
import { WORLDS } from '../worlds/worlds';
import { applyEraMoment, earnedIn, fillEarlierPieces, foundColonies, setUpgradeLevel, showDepartureAgain, toggleDayNight } from './debug';

/** A state in `eraId` with the pieces of every earlier era, as the panel builds it. */
function inEra(eraId: string) {
  const state = createInitialState(0, eraId);
  fillEarlierPieces(state, ERA_LOGICS, ERA_DEBUG_PRESETS, eraId);
  return state;
}

describe('test panel presets: every era has them, and they still work', () => {
  for (const era of ERA_LOGICS) {
    describe(era.id, () => {
      const presets = ERA_DEBUG_PRESETS[era.id];

      it('has a middle and an end, with real upgrades within their levels', () => {
        expect(presets, `add src/eras/${era.id}/debug.ts and register it in eras/debug-presets.ts`).toBeDefined();
        for (const levels of [presets.middle, presets.end]) {
          for (const [id, level] of Object.entries(levels)) {
            const def = era.upgrades.find((u) => u.id === id);
            expect(def, id).toBeDefined();
            expect(level).toBeGreaterThan(0);
            expect(level).toBeLessThanOrEqual(def!.maxLevel);
          }
        }
      });

      it('starts by hand, runs in the middle, and is done at the end', () => {
        const state = inEra(era.id);
        applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'start');
        expect(isManual(state, ERA_LOGICS)).toBe(true);
        expect(state.balance.toNumber()).toBe(0);

        applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'middle');
        expect(isManual(state, ERA_LOGICS)).toBe(false);
        expect(era.isComplete(state)).toBe(false);

        applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'end');
        expect(era.isComplete(state)).toBe(true);
        // an era with a way out is ready to go on (once the next era is built)
        const hasNext = ERA_LOGICS.indexOf(era) < ERA_LOGICS.length - 1;
        if (era.transition && hasNext) expect(canAdvance(state, ERA_LOGICS)).toBe(true);
      });
    });
  }

  it('every era module has a name for the panel', () => {
    for (const module of ERA_MODULES) expect(module.name.length).toBeGreaterThan(0);
  });
});

describe('test panel actions', () => {
  it('the start erases the era\'s levels and markers, but keeps other eras', () => {
    const state = inEra('cpu');
    state.levels = { 'cpu.clock': 33, 'cpu.oscillator': 1, 'materia.esteira': 1 };
    setFlag(state, 'cpu.complete');
    setFlag(state, departSeenFlag('cpu'));
    setFlag(state, 'memoria.complete');
    state.balance = D(500);
    applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'start');
    expect(state.levels).toEqual({ 'materia.esteira': 1 });
    expect(hasFlag(state, 'cpu.complete')).toBe(false);
    expect(hasFlag(state, departSeenFlag('cpu'))).toBe(false);
    expect(hasFlag(state, 'memoria.complete')).toBe(true);
    expect(state.balance.toNumber()).toBe(0);
  });

  it('the end records the markers right away (no reload needed)', () => {
    const state = inEra('cpu');
    applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'end');
    expect(hasFlag(state, 'cpu.complete')).toBe(true);
  });

  it('sets a level without paying, clamped to the upgrade, and records progress', () => {
    const state = inEra('memoria');
    applyEraMoment(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'middle');
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.l3', 4);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.l2', 5);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.clock', 21);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.prefetcher', 3);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.vias', 3);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.l1', 7);
    expect(hasFlag(state, 'memoria.complete')).toBe(true);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.l1', 999);
    expect(state.levels['memoria.l1']).toBe(ERA_LOGICS.find((e) => e.id === 'memoria')!.upgrades.find((u) => u.id === 'memoria.l1')!.maxLevel);
    setUpgradeLevel(state, ERA_LOGICS, 'memoria.l1', -3);
    expect(state.levels['memoria.l1']).toBe(0);
    setUpgradeLevel(state, ERA_LOGICS, 'cpu.clock', 5); // another era's piece: ignored
    expect(state.levels['cpu.clock']).toBeUndefined();
  });

  it('a jump ahead fills the missing pieces of the earlier eras, from their ends', () => {
    const state = createInitialState(0, 'computador');
    state.results = { materia: { nines: 11, waferMm: 450 } }; // one the player really made
    fillEarlierPieces(state, ERA_LOGICS, ERA_DEBUG_PRESETS, 'computador');
    expect(state.results.materia).toEqual({ nines: 11, waferMm: 450 }); // kept
    expect(state.results.transistor).toEqual({ featureUm: expect.any(Number) });
    expect(state.results.cpu).toMatchObject({ widthBits: 64, extraClockLevels: 0 });
    expect((state.results.memoria as { averageCycles: number }).averageCycles).toBeLessThanOrEqual(1.5);
    expect(state.results.computador).toBeUndefined(); // not the era itself
    // the bonus from the memory shows in the computer era
    updateProgress(state, ERA_LOGICS);
    expect(computeStats(state, ERA_LOGICS)).toMatchObject({ bootBonus: expect.any(Number) });
  });

  it('opens the departure again', () => {
    const state = inEra('orbita');
    setFlag(state, departSeenFlag('orbita'));
    showDepartureAgain(state);
    expect(hasFlag(state, departSeenFlag('orbita'))).toBe(false);
  });

  it('founds the missing colonies, complete, and keeps the ones there', () => {
    const state = createInitialState(0, 'materia');
    state.planet = 'marte';
    const mine = { levels: { 'materia.esteira': 1 }, results: {}, seconds: 5 };
    state.colonies.terra = mine;
    foundColonies(state, ERA_DEBUG_PRESETS);
    expect(Object.keys(state.colonies).sort()).toEqual(['europa', 'lua', 'mercurio', 'terra']);
    expect(state.colonies.terra).toBe(mine);
    expect(state.colonies.lua.levels['ia.script']).toBe(1);
    expect(state.colonies.lua.levels['cidade.rele']).toBeUndefined();
  });

  it('switches between day and night, only where there are both', () => {
    const state = createInitialState(0, 'materia');
    toggleDayNight(state);
    expect(state.planetSeconds).toBe(0);
    state.planet = 'lua';
    toggleDayNight(state);
    expect(cycleNow('lua', state.planetSeconds).dark).toBe(true);
    toggleDayNight(state);
    expect(cycleNow('lua', state.planetSeconds).dark).toBe(false);
  });

  it('"Pronto para sair" in the last era of every world is ready to depart', () => {
    for (const { id } of WORLDS) {
      const state = createInitialState(0, erasOf(id).at(-1)!.id);
      state.planet = id;
      applyEraMoment(state, erasOf(id), ERA_DEBUG_PRESETS, 'end');
      expect(canDepart(state), id).toBe(true);
    }
  });

  it('"+1 min" is a minute of production, or of clicking by hand', () => {
    expect(earnedIn(60, D(10), D(1)).toNumber()).toBe(600);
    expect(earnedIn(60, D(0), D(8)).toNumber()).toBe(60 * 4 * 8);
  });
});
