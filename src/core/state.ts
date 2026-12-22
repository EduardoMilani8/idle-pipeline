import { Decimal, ZERO } from './decimal';
import type { EraResults } from './era';

export interface GameSettings {
  /** Turns off decorative animations (also forced by prefers-reduced-motion). */
  reduceMotion: boolean;
  /** The Laboratory's automatic buyer, once bought, is on. */
  autoBuy: boolean;
}

/** A finished world: what was built there (to visit) and the pieces it handed over (what it is worth). */
export interface Colony {
  levels: Record<string, number>;
  results: EraResults;
  /** Seconds of play it took. */
  seconds: number;
}

/**
 * Everything that is saved. Upgrades, flags and results are plain string-keyed
 * maps so that new eras can add entries without changing this type.
 */
export interface GameState {
  /** Id of the era being played ("cpu"). Empty means the first era of the route. */
  era: string;
  /** Spendable currency of the current era (instructions, grams of silicon…). */
  balance: Decimal;
  /** Currency produced in the current era. */
  eraTotal: Decimal;
  /** Upgrade id → level bought ("cpu.clock" → 12). Missing means 0. Kept for finished eras too. */
  levels: Record<string, number>;
  /** Sticky progress markers ("cpu.cacheTeaser" → true). Only a departure clears them. */
  flags: Record<string, boolean>;
  /** Frozen pieces of the finished eras, by era id. */
  results: EraResults;
  /** The world being played ("terra"). Its rules are in src/worlds. */
  planet: string;
  /** Seconds of active play on this world (its days and nights). */
  planetSeconds: number;
  /** The worlds left behind, by id. They survive a departure, like the Patentes and the Laboratory. */
  colonies: Record<string, Colony>;
  /** What the colonies make: buys the Laboratory's permanent bonuses. */
  patents: number;
  /** Laboratory item → level. */
  lab: Record<string, number>;
  settings: GameSettings;
  /** Seconds of active (online) play. */
  playTimeSeconds: number;
  /** Epoch ms when this save was first created. */
  createdAt: number;
}

export function createInitialState(now: number = Date.now(), era = ''): GameState {
  return {
    era,
    balance: ZERO,
    eraTotal: ZERO,
    levels: {},
    flags: {},
    results: {},
    planet: 'terra',
    planetSeconds: 0,
    colonies: {},
    patents: 0,
    lab: {},
    settings: { reduceMotion: false, autoBuy: true },
    playTimeSeconds: 0,
    createdAt: now,
  };
}

export function getLevel(state: GameState, upgradeId: string): number {
  return state.levels[upgradeId] ?? 0;
}

export function hasFlag(state: GameState, flag: string): boolean {
  return state.flags[flag] === true;
}

export function setFlag(state: GameState, flag: string): void {
  if (!state.flags[flag]) state.flags[flag] = true;
}
