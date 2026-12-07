// Game rules that do not depend on any specific phase: computing stats,
// ticking, clicking, buying and offline progress. Everything here is pure
// TypeScript with no DOM, so the simulator and the tests run it directly.
import { CLICK_GAIN, CLICK_PRODUCTION_SECONDS } from './constants';
import { D, Decimal } from './decimal';
import type { PhaseLogic, UpgradeDef } from './phase';
import { getLevel, setFlag, type GameState } from './state';
import { baseStats, deriveStats, type Stats } from './stats';

export function unlockedPhases(state: GameState, phases: readonly PhaseLogic[]): PhaseLogic[] {
  return phases.filter((phase) => phase.isUnlocked(state));
}

/** Runs every unlocked phase over the base stats, then derives IPS. */
export function computeStats(state: GameState, phases: readonly PhaseLogic[]): Stats {
  let stats = baseStats();
  for (const phase of unlockedPhases(state, phases)) stats = phase.applyStats(state, stats);
  return deriveStats(stats);
}

/** Flag set once every (non-endless) piece of a phase is at its max level. */
export const allBoughtFlag = (phaseId: string) => `${phaseId}.allBought`;

/** Every upgrade of the phase that is not `endless` is at its max level. */
export function allUpgradesBought(state: GameState, phase: PhaseLogic): boolean {
  return phase.upgrades.every((def) => def.endless === true || getLevel(state, def.id) >= def.maxLevel);
}

/** Lets each phase record sticky flags. Call after loading and after each purchase. */
export function updateProgress(state: GameState, phases: readonly PhaseLogic[]): Stats {
  const stats = computeStats(state, phases);
  for (const phase of unlockedPhases(state, phases)) {
    phase.updateProgress(state, stats);
    if (allUpgradesBought(state, phase)) setFlag(state, allBoughtFlag(phase.id));
  }
  return stats;
}

function produce(state: GameState, amount: Decimal): void {
  state.instructions = state.instructions.add(amount);
  state.runTotal = state.runTotal.add(amount);
}

/** Advances the game by `dt` seconds of active play. */
export function tick(state: GameState, phases: readonly PhaseLogic[], dt: number): void {
  const stats = computeStats(state, phases);
  produce(state, stats.ips.mul(dt));
  state.playTimeSeconds += dt;
}

/** While there is no automatic clock, the player is the clock (first run only). */
export function isManualClock(state: GameState, phases: readonly PhaseLogic[]): boolean {
  return computeStats(state, phases).clockHz === 0;
}

/** What one click on the clock crystal is worth: 1, or 0,1 s of production if more. */
export function clickGain(state: GameState, phases: readonly PhaseLogic[]): Decimal {
  const fromProduction = computeStats(state, phases).ips.mul(CLICK_PRODUCTION_SECONDS);
  return fromProduction.gt(CLICK_GAIN) ? fromProduction : D(CLICK_GAIN);
}

/** A click on the clock crystal, allowed all game long. Returns what it gave. */
export function clickClock(state: GameState, phases: readonly PhaseLogic[]): Decimal {
  const gain = clickGain(state, phases);
  produce(state, gain);
  return gain;
}

// ---------------------------------------------------------------- upgrades

export function upgradeCost(def: UpgradeDef, level: number): Decimal {
  return D(def.baseCost).mul(Decimal.pow(def.costGrowth, level));
}

export interface UpgradeStatus {
  def: UpgradeDef;
  level: number;
  revealed: boolean;
  /** Requirements met. */
  available: boolean;
  maxed: boolean;
  /** Cost of the next level (meaningless when maxed). */
  cost: Decimal;
  affordable: boolean;
  /** available && !maxed && affordable */
  canBuy: boolean;
}

export function upgradeStatus(state: GameState, def: UpgradeDef): UpgradeStatus {
  const level = getLevel(state, def.id);
  const maxed = level >= def.maxLevel;
  const cost = upgradeCost(def, level);
  const revealed = def.isRevealed(state);
  const available = def.isAvailable(state);
  const affordable = state.instructions.gte(cost);
  return {
    def,
    level,
    revealed,
    available,
    maxed,
    cost,
    affordable,
    canBuy: revealed && available && !maxed && affordable,
  };
}

/** Every upgrade of the unlocked phases, in definition order. */
export function listUpgrades(state: GameState, phases: readonly PhaseLogic[]): UpgradeStatus[] {
  return unlockedPhases(state, phases).flatMap((phase) =>
    phase.upgrades.map((def) => upgradeStatus(state, def)),
  );
}

/**
 * The next piece to aim for (mini window progress bar): the cheapest one that
 * can be bought now or later (revealed, requirements met, not maxed).
 */
export function nextUpgrade(state: GameState, phases: readonly PhaseLogic[]): UpgradeStatus | null {
  let best: UpgradeStatus | null = null;
  for (const status of listUpgrades(state, phases)) {
    if (!status.revealed || !status.available || status.maxed) continue;
    if (!best || status.cost.lt(best.cost)) best = status;
  }
  return best;
}

export function findUpgrade(phases: readonly PhaseLogic[], id: string): UpgradeDef | undefined {
  for (const phase of phases) {
    const def = phase.upgrades.find((u) => u.id === id);
    if (def) return def;
  }
  return undefined;
}

export type BuyResult = 'bought' | 'insufficient' | 'maxed' | 'locked' | 'unknown';

export function buyUpgrade(state: GameState, phases: readonly PhaseLogic[], id: string): BuyResult {
  const def = findUpgrade(phases, id);
  if (!def) return 'unknown';
  const status = upgradeStatus(state, def);
  if (status.maxed) return 'maxed';
  if (!status.revealed || !status.available) return 'locked';
  if (!status.affordable) return 'insufficient';

  state.instructions = state.instructions.sub(status.cost);
  state.levels[id] = status.level + 1;
  updateProgress(state, phases);
  return 'bought';
}

/** Clamps saved levels to [0, maxLevel] (balance changes can lower a max). */
export function normalizeLevels(state: GameState, phases: readonly PhaseLogic[]): void {
  for (const phase of phases) {
    for (const def of phase.upgrades) {
      const level = state.levels[def.id];
      if (level === undefined) continue;
      const clean = Number.isFinite(level) ? Math.min(Math.max(Math.floor(level), 0), def.maxLevel) : 0;
      state.levels[def.id] = clean;
    }
  }
}

// ----------------------------------------------------------------- offline

export interface OfflineResult {
  /** Real time away, in seconds. */
  awaySeconds: number;
  /** Time actually credited (away time limited by the cap). */
  creditedSeconds: number;
  /** The limit that applied (2 h by default, more with the No-break). */
  capSeconds: number;
  capped: boolean;
  gained: Decimal;
}

/**
 * Offline production: current IPS × time away, at 100%, for at most the
 * limit in the stats (`offlineCapSeconds`). `capSeconds` overrides it.
 */
export function computeOffline(
  state: GameState,
  phases: readonly PhaseLogic[],
  awaySeconds: number,
  capSeconds?: number,
): OfflineResult {
  const stats = computeStats(state, phases);
  const cap = capSeconds ?? stats.offlineCapSeconds;
  const away = Math.max(0, Number.isFinite(awaySeconds) ? awaySeconds : 0);
  const creditedSeconds = Math.min(away, cap);
  const gained = stats.ips.mul(creditedSeconds);
  return { awaySeconds: away, creditedSeconds, capSeconds: cap, capped: away > cap, gained };
}

export function applyOffline(
  state: GameState,
  phases: readonly PhaseLogic[],
  awaySeconds: number,
  capSeconds?: number,
): OfflineResult {
  const result = computeOffline(state, phases, awaySeconds, capSeconds);
  produce(state, result.gained);
  return result;
}
