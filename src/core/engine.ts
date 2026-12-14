// Game rules that do not depend on any specific era: computing stats,
// ticking, clicking, buying, offline progress and moving to the next era.
// Everything here is pure TypeScript with no DOM, so the simulator and the
// tests run it directly.
//
// Only the current era plays: its stats give the production, its upgrades
// fill the market. Finished eras live on as frozen pieces (state.results)
// that the next eras read in their computeStats.
import { CLICK_GAIN, CLICK_PRODUCTION_SECONDS } from './constants';
import { D, Decimal, ZERO } from './decimal';
import type { AnyEraLogic, EraStats, UpgradeDef } from './era';
import { getLevel, setFlag, type GameState } from './state';

/** Eras in route order, as given by the registry. */
type Eras = readonly AnyEraLogic[];

/** The era being played. An unknown or empty id means the first era of the route. */
export function currentEra(state: GameState, eras: Eras): AnyEraLogic {
  return eras.find((era) => era.id === state.era) ?? eras[0];
}

/** The era after `id` in the route, if it is built. */
export function nextEra(eras: Eras, id: string): AnyEraLogic | undefined {
  const index = eras.findIndex((era) => era.id === id);
  return index >= 0 ? eras[index + 1] : undefined;
}

export function computeStats(state: GameState, eras: Eras): EraStats {
  return currentEra(state, eras).computeStats(state, state.results);
}

/** Flag set once every (non-endless) piece of an era is at its max level. */
export const allBoughtFlag = (eraId: string) => `${eraId}.allBought`;

/** Every upgrade of the era that is not `endless` is at its max level. */
export function allUpgradesBought(state: GameState, era: AnyEraLogic): boolean {
  return era.upgrades.every((def) => def.endless === true || getLevel(state, def.id) >= def.maxLevel);
}

/** Lets the current era record sticky flags. Call after loading and after each purchase. */
export function updateProgress(state: GameState, eras: Eras): EraStats {
  const era = currentEra(state, eras);
  const stats = era.computeStats(state, state.results);
  era.updateProgress(state, stats);
  if (allUpgradesBought(state, era)) setFlag(state, allBoughtFlag(era.id));
  return stats;
}

function produce(state: GameState, amount: Decimal): void {
  state.balance = state.balance.add(amount);
  state.eraTotal = state.eraTotal.add(amount);
}

/** Advances the game by `dt` seconds of active play. */
export function tick(state: GameState, eras: Eras, dt: number): void {
  produce(state, computeStats(state, eras).production.mul(dt));
  state.playTimeSeconds += dt;
}

/** The era has no automatic production yet: the player does it by hand. */
export function isManual(state: GameState, eras: Eras): boolean {
  return computeStats(state, eras).manual;
}

/** What one click on the era's manual action is worth: 1, or 0,1 s of production if more. */
export function clickGain(state: GameState, eras: Eras): Decimal {
  const fromProduction = computeStats(state, eras).production.mul(CLICK_PRODUCTION_SECONDS);
  const base = D(currentEra(state, eras).clickBase?.(state, state.results) ?? CLICK_GAIN);
  return fromProduction.gt(base) ? fromProduction : base;
}

/** A click on the era's manual action (the clock crystal, the shovel…). Returns what it gave. */
export function click(state: GameState, eras: Eras): Decimal {
  const gain = clickGain(state, eras);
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
  const affordable = state.balance.gte(cost);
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

/** Every upgrade of the current era, in definition order. */
export function listUpgrades(state: GameState, eras: Eras): UpgradeStatus[] {
  return currentEra(state, eras).upgrades.map((def) => upgradeStatus(state, def));
}

/**
 * The next piece to aim for (mini window progress bar): the cheapest one that
 * can be bought now or later (revealed, requirements met, not maxed).
 */
export function nextUpgrade(state: GameState, eras: Eras): UpgradeStatus | null {
  let best: UpgradeStatus | null = null;
  for (const status of listUpgrades(state, eras)) {
    if (!status.revealed || !status.available || status.maxed) continue;
    if (!best || status.cost.lt(best.cost)) best = status;
  }
  return best;
}

export type BuyResult = 'bought' | 'insufficient' | 'maxed' | 'locked' | 'unknown';

/** Buys one level of an upgrade of the current era (finished eras are frozen). */
export function buyUpgrade(state: GameState, eras: Eras, id: string): BuyResult {
  const def = currentEra(state, eras).upgrades.find((u) => u.id === id);
  if (!def) return 'unknown';
  const status = upgradeStatus(state, def);
  if (status.maxed) return 'maxed';
  if (!status.revealed || !status.available) return 'locked';
  if (!status.affordable) return 'insufficient';

  state.balance = state.balance.sub(status.cost);
  state.levels[id] = status.level + 1;
  updateProgress(state, eras);
  return 'bought';
}

/**
 * Cleans a loaded state: an unknown era falls back to the first one, and
 * levels are clamped to [0, maxLevel] (balance changes can lower a max).
 */
export function normalizeState(state: GameState, eras: Eras): void {
  state.era = currentEra(state, eras).id;
  for (const era of eras) {
    for (const def of era.upgrades) {
      const level = state.levels[def.id];
      if (level === undefined) continue;
      state.levels[def.id] = Number.isFinite(level) ? Math.min(Math.max(Math.floor(level), 0), def.maxLevel) : 0;
    }
  }
}

// ------------------------------------------------------------- transitions

/** The player may move on now: the bottleneck is reached and the next era is built. */
export function canAdvance(state: GameState, eras: Eras): boolean {
  const era = currentEra(state, eras);
  return !!era.transition && !!nextEra(eras, era.id) && era.transition.isReady(state, era.computeStats(state, state.results));
}

/**
 * Moves to the next era: freezes this era's piece in state.results, then the
 * next era starts from zero (its own currency, by hand). One way only.
 */
export function advanceEra(state: GameState, eras: Eras): boolean {
  if (!canAdvance(state, eras)) return false;
  const era = currentEra(state, eras);
  const next = nextEra(eras, era.id)!;
  state.results = { ...state.results, [era.id]: era.transition!.result(state, era.computeStats(state, state.results)) };
  state.era = next.id;
  state.balance = ZERO;
  state.eraTotal = ZERO;
  updateProgress(state, eras);
  return true;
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
 * Offline production: current production × time away, at 100%, for at most
 * the limit in the stats (`offlineCapSeconds`). `capSeconds` overrides it.
 */
export function computeOffline(state: GameState, eras: Eras, awaySeconds: number, capSeconds?: number): OfflineResult {
  const stats = computeStats(state, eras);
  const cap = capSeconds ?? stats.offlineCapSeconds;
  const away = Math.max(0, Number.isFinite(awaySeconds) ? awaySeconds : 0);
  const creditedSeconds = Math.min(away, cap);
  const gained = stats.production.mul(creditedSeconds);
  return { awaySeconds: away, creditedSeconds, capSeconds: cap, capped: away > cap, gained };
}

export function applyOffline(state: GameState, eras: Eras, awaySeconds: number, capSeconds?: number): OfflineResult {
  const result = computeOffline(state, eras, awaySeconds, capSeconds);
  produce(state, result.gained);
  return result;
}
