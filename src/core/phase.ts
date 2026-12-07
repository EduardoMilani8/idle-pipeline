// The "port" between the core and the phases. The core only knows these
// interfaces; each phase (CPU, Cache, RAM, Datacenter…) implements them in its
// own folder under src/phases/. Adding a phase never touches the core.
import type { DecimalSource } from './decimal';
import type { GameState } from './state';
import type { Stats } from './stats';

export interface UpgradeDef {
  /** Globally unique, namespaced by phase: "cpu.clock". */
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

/**
 * The game rules of a phase, with no UI. The simulator and the tests use only
 * this part. The UI side (theme and drawing) lives in PhaseModule.
 */
export interface PhaseLogic {
  id: string;
  upgrades: readonly UpgradeDef[];
  isUnlocked(state: GameState): boolean;
  /** How this phase's upgrades enter the production formula. Must be pure. */
  applyStats(state: GameState, stats: Stats): Stats;
  /** Records sticky progress (reveals, teasers) once the derived stats are known. */
  updateProgress(state: GameState, stats: Stats): void;
  /** True once the bottleneck that unlocks the next phase has been reached. */
  isComplete(state: GameState): boolean;
}
