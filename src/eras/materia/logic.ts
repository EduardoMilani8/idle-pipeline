// The raw materials era (era 0 of the route): from sand to the first wafer.
// Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, UpgradeDef } from '../../core/era';
import { getLevel, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { MATERIA_BALANCE, STATIONS, type MateriaBalance, type Station } from './balance';
import type { MateriaStats } from './stats';

export const MATERIA_ERA_ID = ERA_IDS.materia;

export const MATERIA = {
  conveyor: 'materia.esteira',
  purity: 'materia.pureza',
  diameter: 'materia.diametro',
  station: (station: Station) => `materia.${station}`,
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

// ---------------------------------------------------------------- selectors

export function lineRunning(state: GameState): boolean {
  return getLevel(state, MATERIA.conveyor) > 0;
}

export function purityNines(state: GameState, b: MateriaBalance = MATERIA_BALANCE): number {
  return b.purity.startNines + getLevel(state, MATERIA.purity);
}

export function waferMm(state: GameState, b: MateriaBalance = MATERIA_BALANCE): number {
  return at(b.diameter.mm, getLevel(state, MATERIA.diameter));
}

/** 99,9999999% for 9 nines, as text-free numbers: 1 − 10^−nines. */
export function purityFraction(nines: number): number {
  return 1 - 10 ** -nines;
}

/** The move-on requirement: 9 nines and a 300 mm wafer. */
export function firstWaferReady(state: GameState, b: MateriaBalance = MATERIA_BALANCE): boolean {
  return (
    getLevel(state, MATERIA.purity) >= b.purity.requiredLevel &&
    getLevel(state, MATERIA.diameter) >= b.diameter.requiredLevel
  );
}

export function stationCapacity(state: GameState, station: Station, b: MateriaBalance = MATERIA_BALANCE): number {
  const sb = b.stations[station];
  let capacity = sb.baseCapacity * sb.capacityGrowth ** getLevel(state, MATERIA.station(station));
  // Each nine of purity takes more purification passes.
  if (station === 'purificacao') capacity *= b.purity.purificationSlowdown ** getLevel(state, MATERIA.purity);
  // A bigger wafer: more silicon per cut of the wire saw.
  if (station === 'fatiamento') capacity *= waferMm(state, b) / b.diameter.mm[0];
  return capacity;
}

// ------------------------------------------------------------------- the era

/**
 * Builds the raw materials era from a balance table. The game uses
 * MATERIA_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createMateriaLogic(b: MateriaBalance = MATERIA_BALANCE): EraLogic<MateriaStats> {
  const always = () => true;
  const afterConveyor = (state: GameState) => lineRunning(state);

  const stationUpgrades: UpgradeDef[] = STATIONS.map((station) => ({
    id: MATERIA.station(station),
    maxLevel: b.stations[station].maxLevel,
    baseCost: b.stations[station].baseCost,
    costGrowth: b.stations[station].costGrowth,
    endless: true,
    isRevealed: afterConveyor,
    isAvailable: afterConveyor,
  }));

  const upgrades: UpgradeDef[] = [
    {
      id: MATERIA.conveyor,
      maxLevel: 1,
      baseCost: b.conveyor.baseCost,
      costGrowth: 1,
      isRevealed: always,
      isAvailable: always,
    },
    ...stationUpgrades,
    {
      id: MATERIA.purity,
      maxLevel: b.purity.maxLevel,
      baseCost: b.purity.baseCost,
      costGrowth: b.purity.costGrowth,
      isRevealed: afterConveyor,
      isAvailable: afterConveyor,
    },
    {
      id: MATERIA.diameter,
      maxLevel: b.diameter.mm.length - 1,
      baseCost: b.diameter.baseCost,
      costGrowth: b.diameter.costGrowth,
      isRevealed: afterConveyor,
      // A bigger wafer needs a bigger crystal puller.
      isAvailable: (state) =>
        afterConveyor(state) &&
        getLevel(state, MATERIA.station('cristal')) >= at(b.diameter.crystalLevelNeeded, getLevel(state, MATERIA.diameter)),
    },
  ];

  return {
    id: MATERIA_ERA_ID,
    upgrades,

    computeStats(state: GameState): MateriaStats {
      const capacities = Object.fromEntries(STATIONS.map((s) => [s, stationCapacity(state, s, b)])) as Record<
        Station,
        number
      >;
      const bottleneck = STATIONS.reduce((slowest, s) => (capacities[s] < capacities[slowest] ? s : slowest));
      const purityLevel = getLevel(state, MATERIA.purity);
      const scrap = b.purity.startScrap * b.purity.scrapFactor ** purityLevel;
      const yieldShare = (1 - scrap) * at(b.diameter.edgeYield, getLevel(state, MATERIA.diameter));
      const running = lineRunning(state);
      return {
        production: running ? D(capacities[bottleneck] * yieldShare) : ZERO,
        offlineCapSeconds: OFFLINE_CAP_SECONDS,
        manual: !running,
        capacities,
        bottleneck,
        nines: purityNines(state, b),
        waferMm: waferMm(state, b),
        yield: yieldShare,
      };
    },

    updateProgress(): void {},

    isComplete: (state) => firstWaferReady(state, b),

    transition: {
      isReady: (state) => firstWaferReady(state, b),
      result: (_state, stats) => ({ nines: stats.nines, waferMm: stats.waferMm }),
    },
  };
}

export const materiaLogic: EraLogic<MateriaStats> = createMateriaLogic();
