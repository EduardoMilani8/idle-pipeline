import { Decimal, ZERO } from './decimal';

export interface GameSettings {
  /** Turns off decorative animations (also forced by prefers-reduced-motion). */
  reduceMotion: boolean;
}

/**
 * Everything that is saved. Upgrades and flags are plain string-keyed maps so
 * that new phases can add entries without changing this type.
 */
export interface GameState {
  /** Spendable currency: executed instructions. */
  instructions: Decimal;
  /** Instructions produced in this run (used by prestige in v0.4). */
  runTotal: Decimal;
  /** Upgrade id → level bought ("cpu.clock" → 12). Missing means 0. */
  levels: Record<string, number>;
  /** Sticky progress markers ("cpu.cacheTeaser" → true). Never unset. */
  flags: Record<string, boolean>;
  settings: GameSettings;
  /** Seconds of active (online) play. */
  playTimeSeconds: number;
  /** Epoch ms when this save was first created. */
  createdAt: number;
}

export function createInitialState(now: number = Date.now()): GameState {
  return {
    instructions: ZERO,
    runTotal: ZERO,
    levels: {},
    flags: {},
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
