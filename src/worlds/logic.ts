// The meta-game around the eras: which world is being played (and how it
// bends the prices), the colonies left behind and their Patentes, the
// Laboratory and the departure. Pure logic, no UI: the game, the simulator
// and the tests use it.
//
// The core plays one list of eras and knows nothing of worlds. `erasOf` gives
// it that list for each world: the same rules, wrapped with the world's
// prices and the Laboratory's bonuses (a decorator, or a middleware in Go).
import { D, ZERO } from '../core/decimal';
import {
  advanceEra, applyOffline, buyUpgrade, currentEra, isManual, listUpgrades, nextEra, normalizeState, tick, updateProgress, type OfflineResult,
} from '../core/engine';
import type { AnyEraLogic, EraResults } from '../core/era';
import type { Colony, GameState } from '../core/state';
import { ERA_LOGICS } from '../eras/logic-registry';
import {
  bootBonus, cityBonus, connectionBonus, continentBonus, deployBonus, modelBonus, onlineBonus, planetBonus, processBonus, readBoot, readCity,
  readConnection, readContinent, readDeploy, readModel, readOnline, readPlanet, readProcess, readTapeout, tapeoutInMemory,
} from '../eras/pieces';
import { LAB, LAB_IDS, PATENTS, type LabId } from './balance';
import { worldOf, WORLDS, type World, type WorldId } from './worlds';

export const labLevel = (state: GameState, id: LabId) => Math.min(Math.max(0, state.lab[id] ?? 0), LAB[id].costs.length);
/** What a Laboratory item is worth at its level of now. */
export const labValue = (state: GameState, id: LabId) => LAB[id].values[labLevel(state, id)];

// ------------------------------------------------------- the eras of a world

/** An era as it is on a world: its prices, plus the Laboratory's bonuses. */
export function adaptEra(logic: AnyEraLogic, world: World): AnyEraLogic {
  return {
    ...logic,
    upgrades: logic.upgrades.map((def) => (world.costs[def.id] ? { ...def, baseCost: D(def.baseCost).mul(world.costs[def.id]) } : def)),
    computeStats(state, inputs) {
      const stats = logic.computeStats(state, inputs);
      return {
        ...stats,
        production: stats.production.mul(labValue(state, 'ferramentas')),
        offlineCapSeconds: labValue(state, 'nobreak') * 3600,
      };
    },
  };
}

const ROUTES = new Map<string, readonly AnyEraLogic[]>(
  WORLDS.map((world) => {
    const last = ERA_LOGICS.findIndex((era) => era.id === world.lastEra);
    return [world.id, ERA_LOGICS.slice(0, last + 1).map((era) => adaptEra(era, world))];
  }),
);

/** The route of a world, in order. */
export function erasOf(worldId: string): readonly AnyEraLogic[] {
  return ROUTES.get(worldOf(worldId).id)!;
}

/** Cleans a loaded state: unknown worlds and Laboratory items, then the eras. */
export function normalizeGame(state: GameState): void {
  state.planet = worldOf(state.planet).id;
  for (const id of Object.keys(state.colonies)) if (!WORLDS.some((world) => world.id === id)) delete state.colonies[id];
  for (const id of Object.keys(state.lab)) {
    if (!LAB_IDS.some((known) => known === id)) delete state.lab[id];
    else state.lab[id] = labLevel(state, id as LabId);
  }
  normalizeState(state, erasOf(state.planet));
  updateProgress(state, erasOf(state.planet));
}

// ------------------------------------------------------------- light and dark

export interface CycleNow {
  dark: boolean;
  factor: number;
}

/** Whether it is dark on this world now. Worlds without a cycle are always ×1. */
export function cycleNow(worldId: string, planetSeconds: number): CycleNow {
  const { cycle } = worldOf(worldId);
  if (!cycle) return { dark: false, factor: 1 };
  const dark = planetSeconds % cycle.seconds >= cycle.seconds - cycle.darkSeconds;
  return { dark, factor: dark ? cycle.dark : cycle.light };
}

// --------------------------------------------------------- colonies, Patentes

/** The ×bonus of every piece a finished world handed from era to era. */
function pieceBonuses(results: EraResults): number[] {
  return [
    processBonus(readProcess(results)),
    tapeoutInMemory(readTapeout(results)).bonus,
    bootBonus(readBoot(results)),
    connectionBonus(readConnection(results)),
    onlineBonus(readOnline(results)),
    deployBonus(readDeploy(results)),
    ...(readModel(results) ? [modelBonus(readModel(results))] : []),
    ...(readCity(results) ? [cityBonus(readCity(results))] : []),
    ...(readContinent(results) ? [continentBonus(readContinent(results))] : []),
    ...(readPlanet(results) ? [planetBonus(readPlanet(results))] : []),
  ];
}

/**
 * How good a world's pieces are: the geometric mean of their bonuses, like
 * the SPEC benchmarks do with processors. One great piece cannot hide weak ones.
 */
export function colonyQuality(results: EraResults): number {
  const bonuses = pieceBonuses(results);
  return Math.exp(bonuses.reduce((sum, bonus) => sum + Math.log(Math.max(1, bonus)), 0) / bonuses.length);
}

/** What one colony makes per minute now, with the antennas linking it to the others. */
export function patentsPerMinute(state: GameState, colony: Colony): number {
  const others = Object.keys(state.colonies).length - 1;
  return PATENTS.perMinute * colonyQuality(colony.results) * (1 + labValue(state, 'antenas') * Math.max(0, others));
}

export function totalPatentsPerMinute(state: GameState): number {
  return Object.values(state.colonies).reduce((sum, colony) => sum + patentsPerMinute(state, colony), 0);
}

// ------------------------------------------------------------- the Laboratory

/** Cost of the next level, or null at the maximum. */
export function labCost(state: GameState, id: LabId): number | null {
  return LAB[id].costs[labLevel(state, id)] ?? null;
}

/** The antennas only make sense with two colonies to link. */
export function labRevealed(state: GameState, id: LabId): boolean {
  return id !== 'antenas' || labLevel(state, id) > 0 || Object.keys(state.colonies).length >= 2;
}

export function canBuyLab(state: GameState, id: LabId): boolean {
  const cost = labCost(state, id);
  return cost !== null && labRevealed(state, id) && state.patents >= cost;
}

export function buyLab(state: GameState, id: LabId): boolean {
  if (!canBuyLab(state, id)) return false;
  state.patents -= labCost(state, id)!;
  state.lab[id] = labLevel(state, id) + 1;
  headStart(state);
  return true;
}

/** "Projetos prontos": an era still played by hand gets its first automation. */
export function headStart(state: GameState): void {
  const eras = erasOf(state.planet);
  if (labValue(state, 'projetos') === 0 || !isManual(state, eras)) return;
  state.levels[currentEra(state, eras).upgrades[0].id] = 1;
  updateProgress(state, eras);
}

/**
 * The automatic buyer: the cheapest piece it can afford that does not lower
 * the production. A piece that costs production now for something better
 * later (a purer wafer, the Moon) is left for the player to decide.
 */
export function autoBuy(state: GameState): string | null {
  const eras = erasOf(state.planet);
  const era = currentEra(state, eras);
  const now = era.computeStats(state, state.results).production;
  const options = listUpgrades(state, eras)
    .filter((status) => status.canBuy)
    .sort((a, b) => a.cost.cmp(b.cost));
  for (const { def, level } of options) {
    const after = { ...state, levels: { ...state.levels, [def.id]: level + 1 } };
    if (era.computeStats(after, state.results).production.lt(now)) continue;
    buyUpgrade(state, eras, def.id);
    return def.id;
  }
  return null;
}

// ------------------------------------------------------------------- the game

/** Advances everything by `dt` seconds of play: the era, the colonies, the automatic buyer. */
export function tickGame(state: GameState, dt: number): void {
  const every = state.settings.autoBuy ? labValue(state, 'comprador') : 0;
  const before = state.planetSeconds;
  tick(state, erasOf(state.planet), dt, cycleNow(state.planet, before).factor);
  state.patents += (totalPatentsPerMinute(state) / 60) * dt;
  if (every > 0 && Math.floor(state.planetSeconds / every) > Math.floor(before / every)) autoBuy(state);
}

export interface GameOfflineResult extends OfflineResult {
  /** Patentes the colonies made meanwhile: they never stop, so no 2 h limit. */
  patents: number;
}

export function creditOffline(state: GameState, awaySeconds: number): GameOfflineResult {
  const result = applyOffline(state, erasOf(state.planet), awaySeconds);
  const patents = (totalPatentsPerMinute(state) / 60) * Math.min(result.awaySeconds, PATENTS.awayCapSeconds);
  state.patents += patents;
  return { ...result, patents };
}

/** Moves to the next era of this world. */
export function advanceGame(state: GameState): boolean {
  if (!advanceEra(state, erasOf(state.planet))) return false;
  headStart(state);
  return true;
}

// -------------------------------------------------------------- the departure

/** The last era of this world is complete: the ship can leave. */
export function canDepart(state: GameState): boolean {
  const eras = erasOf(state.planet);
  const era = currentEra(state, eras);
  return !nextEra(eras, era.id) && era.isComplete(state);
}

/** Every world has been played at least once (counting the one that is ready to leave). */
export function allWorldsDone(state: GameState): boolean {
  return WORLDS.every(({ id }) => state.colonies[id] || (id === state.planet && canDepart(state)));
}

/** Where the ship can go: the worlds without a colony; once there are none left, any world again. */
export function destinations(state: GameState): WorldId[] {
  if (allWorldsDone(state)) return WORLDS.map(({ id }) => id);
  return WORLDS.filter(({ id }) => id !== state.planet && !state.colonies[id]).map(({ id }) => id);
}

/** The colony this world becomes if the player leaves now. */
export function colonyOfNow(state: GameState): Colony {
  const eras = erasOf(state.planet);
  const era = currentEra(state, eras);
  const results = { ...state.results };
  if (era.transition) results[era.id] = era.transition.result(state, era.computeStats(state, state.results));
  return { levels: { ...state.levels }, results, seconds: state.planetSeconds };
}

/**
 * What the colony of this world will make per minute if the player leaves
 * now: with the piece of the last era, and with the antennas linking it to
 * the colonies that already exist.
 */
export function patentsOnLeaving(state: GameState): number {
  const colony = colonyOfNow(state);
  return patentsPerMinute({ ...state, colonies: { ...state.colonies, [state.planet]: colony } }, colony);
}

/**
 * Leaves for another world. This one becomes a colony (a second visit only
 * replaces the old colony if it turned out better) and the route starts
 * again there: the eras, their pieces and markers go back to zero. The
 * colonies, the Patentes and the Laboratory stay.
 */
export function depart(state: GameState, to: WorldId): boolean {
  if (!canDepart(state) || !destinations(state).includes(to)) return false;
  const colony = colonyOfNow(state);
  const old = state.colonies[state.planet];
  if (!old || colonyQuality(colony.results) >= colonyQuality(old.results)) state.colonies = { ...state.colonies, [state.planet]: colony };
  state.patents += PATENTS.founding;
  arrive(state, to);
  return true;
}

/** Starts a world from zero. */
export function arrive(state: GameState, to: WorldId): void {
  state.planet = to;
  state.planetSeconds = 0;
  state.era = erasOf(to)[0].id;
  state.balance = ZERO;
  state.eraTotal = ZERO;
  state.levels = {};
  state.flags = {};
  state.results = {};
  updateProgress(state, erasOf(to));
  headStart(state);
}
