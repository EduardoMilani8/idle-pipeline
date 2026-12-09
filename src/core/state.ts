import { Decimal, ZERO } from './decimal';
import type { EraResults } from './era';

export interface GameSettings {
  /** Turns off decorative animations (also forced by prefers-reduced-motion). */
  reduceMotion: boolean;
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
  /** Sticky progress markers ("cpu.cacheTeaser" → true). Never unset. */
  flags: Record<string, boolean>;
  /** Frozen pieces of the finished eras, by era id. */
  results: EraResults;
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
    settings: { reduceMotion: false },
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
