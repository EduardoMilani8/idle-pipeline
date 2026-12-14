// The "port" between the core and the eras. The core only knows these
// interfaces; each era (raw materials, transistor, processor, memory…)
// implements them in its own folder under src/eras/. Adding an era never
// touches the core.
import type { Decimal, DecimalSource } from './decimal';
import type { GameState } from './state';

export interface UpgradeDef {
  /** Globally unique, namespaced by era: "cpu.clock". */
  id: string;
  maxLevel: number;
  /** Cost of the first level. */
  baseCost: DecimalSource;
  /** Each level costs `costGrowth` times the previous one. */
  costGrowth: number;
  /**
   * Not needed to count as "every piece bought" (the clock: its last levels
   * would take days of production).
   */
  endless?: boolean;
  /** Whether the card appears in the market at all. */
  isRevealed(state: GameState): boolean;
  /** Whether its requirements are met (revealed but unavailable = locked card). */
  isAvailable(state: GameState): boolean;
}

/** What every era's stats have in common. Each era extends it with its own numbers. */
export interface EraStats {
  /** Currency produced per second (instructions, grams of silicon…). */
  production: Decimal;
  /** How long offline production lasts. Upgrades (the No-break) can raise it. */
  offlineCapSeconds: number;
  /** No automatic production yet: the player does it by hand ("tu és o clock"). */
  manual: boolean;
}

/** A frozen piece: what an era delivers to the next ones ({ clockHz: 5.4e6, ipc: 3.3 }). */
export type EraResult = Record<string, number>;

/** The frozen pieces of every finished era, by era id. */
export type EraResults = Record<string, EraResult>;

/** Moving on to the next era (Primeiro wafer, Tape-out…). */
export interface EraTransition<S extends EraStats = EraStats> {
  /** The bottleneck has been reached: the player may move on. */
  isReady(state: GameState, stats: S): boolean;
  /** The piece this era delivers, frozen at the moment of the transition. */
  result(state: GameState, stats: S): EraResult;
}

/**
 * The game rules of an era, with no UI. The simulator and the tests use only
 * this part. The UI side (theme, drawing, texts) lives in EraModule.
 */
export interface EraLogic<S extends EraStats = EraStats> {
  id: string;
  upgrades: readonly UpgradeDef[];
  /** This era's numbers, given its state and the pieces frozen by earlier eras. Must be pure. */
  computeStats(state: GameState, inputs: EraResults): S;
  /** Records sticky progress (reveals, teasers) once the stats are known. */
  updateProgress(state: GameState, stats: S): void;
  /** The era's content is over (its bottleneck has been reached). */
  isComplete(state: GameState): boolean;
  /**
   * What one click gives at least, in the era's currency. Defaults to 1
   * (one instruction, one gram); the memory era carries a whole word (8 bytes).
   */
  clickBase?(state: GameState, inputs: EraResults): number;
  /** How to move on. Absent while the next era is not built yet. */
  transition?: EraTransition<S>;
}

/**
 * The eras in route order, as the core sees them. `any` on the stats type lets
 * eras with different stats live in one list; each era's own code stays typed.
 */
export type AnyEraLogic = EraLogic<any>;
