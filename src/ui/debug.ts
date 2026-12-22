// The test panel's actions (?debug), as plain functions over the game state,
// so they can be tested without a browser. Like `jumpToEra`, they bend the
// rules of the game on purpose: levels change without paying, and the
// one-way markers of an era can be erased. None of this is reachable without
// ?debug in the address.
import { ZERO, type Decimal } from '../core/decimal';
import type { EraLogic } from '../core/era';
import { updateProgress } from '../core/engine';
import { createInitialState, type GameState } from '../core/state';
import type { EraDebugPresets } from '../eras/debug-presets';
import { departSeenFlag } from '../eras/types';
import { erasOf } from '../worlds/logic';
import { worldOf, WORLDS } from '../worlds/worlds';

type Eras = readonly EraLogic[];
export type EraMoment = 'start' | 'middle' | 'end';

function eraOf(state: GameState, eras: Eras): EraLogic {
  return eras.find((era) => era.id === state.era) ?? eras[0];
}

/** Erases the current era's levels and markers ("cpu.complete", "orbita.departSeen"…). */
function clearEra(state: GameState, era: EraLogic): void {
  for (const def of era.upgrades) delete state.levels[def.id];
  for (const flag of Object.keys(state.flags)) {
    if (flag.startsWith(`${era.id}.`)) delete state.flags[flag];
  }
}

/**
 * Puts the current era at a moment of a playthrough: the start (every level
 * at 0, by hand, empty balance), the middle or the end (ready to go on).
 * The era's markers are erased first, so the one-time screens show again.
 */
export function applyEraMoment(state: GameState, eras: Eras, presets: Record<string, EraDebugPresets>, moment: EraMoment): void {
  const era = eraOf(state, eras);
  clearEra(state, era);
  if (moment === 'start') {
    state.balance = ZERO;
    state.eraTotal = ZERO;
  } else {
    Object.assign(state.levels, presets[era.id]?.[moment] ?? {});
  }
  updateProgress(state, eras);
}

/** Sets one upgrade of the current era to `level` (clamped), without paying. */
export function setUpgradeLevel(state: GameState, eras: Eras, id: string, level: number): void {
  const def = eraOf(state, eras).upgrades.find((u) => u.id === id);
  if (!def) return;
  state.levels[id] = Math.min(Math.max(Math.floor(level), 0), def.maxLevel);
  updateProgress(state, eras);
}

/**
 * The pieces the eras before `eraId` would have handed over, for the ones
 * that are missing (a jump ahead skipped them): each comes from that era's
 * end preset, so the bonuses look like a real playthrough. Pieces already
 * there stay as they are.
 */
export function fillEarlierPieces(state: GameState, eras: Eras, presets: Record<string, EraDebugPresets>, eraId: string): void {
  for (const era of eras) {
    if (era.id === eraId) return;
    if (state.results[era.id] || !era.transition) continue;
    const ended = createInitialState(0, era.id);
    ended.levels = { ...(presets[era.id]?.end ?? {}) };
    ended.results = { ...state.results };
    state.results[era.id] = era.transition.result(ended, era.computeStats(ended, ended.results));
  }
}

/** The departure's screen opens by itself again (it does so once per finished world). */
export function showDepartureAgain(state: GameState): void {
  delete state.flags[departSeenFlag(state.era)];
}

/** Founds a colony on every other world that has none, each built up to the end of its route. */
export function foundColonies(state: GameState, presets: Record<string, EraDebugPresets>): void {
  for (const { id } of WORLDS) {
    if (id === state.planet || state.colonies[id]) continue;
    const eras = erasOf(id);
    const built = createInitialState(0, eras.at(-1)!.id);
    fillEarlierPieces(built, eras, presets, built.era);
    for (const era of eras) Object.assign(built.levels, presets[era.id]?.end ?? {});
    state.colonies[id] = { levels: built.levels, results: built.results, seconds: eras.length * 17 * 60 };
  }
}

/** Skips to the other half of the day (or into and out of the storm). */
export function toggleDayNight(state: GameState): void {
  const { cycle } = worldOf(state.planet);
  if (!cycle) return;
  const start = Math.floor(state.planetSeconds / cycle.seconds) * cycle.seconds;
  const nightfall = start + cycle.seconds - cycle.darkSeconds;
  state.planetSeconds = state.planetSeconds < nightfall ? nightfall : start + cycle.seconds;
}

/**
 * What "+1 min" adds: that much production, or, by hand (no production
 * yet), a minute of clicking at 4 clicks per second.
 */
export function earnedIn(seconds: number, production: Decimal, clickValue: Decimal): Decimal {
  return production.gt(0) ? production.mul(seconds) : clickValue.mul(4 * seconds);
}
