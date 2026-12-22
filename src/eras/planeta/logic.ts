// The planet era (era 10 of the route): the energy of a whole world, and the
// heat it cannot get rid of. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { continentBonus, readContinent } from '../pieces';
import { PLANETA_BALANCE, type PlanetaBalance } from './balance';
import type { PlanetaStats } from './stats';
import { CONTINENTS } from './world';

export const PLANETA_ERA_ID = ERA_IDS.planeta;

export const PLANETA = {
  grid: 'planeta.rede',
  energy: 'planeta.energia',
  mix: 'planeta.matriz',
  radiators: 'planeta.radiadores',
  efficiency: 'planeta.eficiencia',
  cables: 'planeta.cabos',
  satellites: 'planeta.satelites',
} as const;

export const PLANETA_FLAGS = {
  /** Type I on the Kardashev scale, within 1,5 °C: the way out is ready. */
  complete: 'planeta.complete',
} as const;

/** Landauer's limit at 300 K: at least kT ln 2 = 2,87 × 10⁻²¹ J per bit erased. */
export const LANDAUER_OPS_PER_JOULE = 1 / (1.380649e-23 * 300 * Math.LN2);

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function gridOn(state: GameState): boolean {
  return getLevel(state, PLANETA.grid) > 0;
}

export const kardashevOf = (watts: number) => (Math.log10(watts) - 6) / 10;

/** The warming (°C) of a power, for a mix and radiators. Also used by the drawing's chart. */
export function warmingOf(watts: number, mix: number, radiators: number, b: PlanetaBalance = PLANETA_BALANCE) {
  const c = b.climate;
  const co2C = watts * at(b.mix.fossil, mix) * c.co2PerWatt;
  const heatWatts = watts * (1 - at(b.mix.sun, mix)) * (1 - at(b.radiators.share, radiators));
  const heatC = c.kelvin * ((1 + heatWatts / c.sunWatts) ** 0.25 - 1);
  const warmingC = co2C + heatC;
  return { co2C, heatWatts, heatC, warmingC, climate: 1 / (1 + (warmingC / c.limitC) ** 2) };
}

/**
 * Builds the planet era from a balance table. The game uses PLANETA_BALANCE;
 * the simulator can build variants to tune the pacing.
 */
export function createPlanetaLogic(b: PlanetaBalance = PLANETA_BALANCE): EraLogic<PlanetaStats> {
  const always = () => true;
  const afterGrid = (state: GameState) => gridOn(state);
  const upgrade = (id: string, maxLevel: number, cost: { baseCost: number; costGrowth: number }, endless = false): UpgradeDef => ({
    id,
    maxLevel,
    baseCost: cost.baseCost,
    costGrowth: cost.costGrowth,
    endless,
    isRevealed: afterGrid,
    isAvailable: afterGrid,
  });

  const upgrades: UpgradeDef[] = [
    { id: PLANETA.grid, maxLevel: 1, baseCost: b.grid.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(PLANETA.energy, b.energy.maxLevel, b.energy, true),
    upgrade(PLANETA.mix, b.mix.sun.length - 1, b.mix),
    upgrade(PLANETA.radiators, b.radiators.share.length - 1, b.radiators),
    upgrade(PLANETA.efficiency, b.efficiency.maxLevel, b.efficiency, true),
    upgrade(PLANETA.cables, CONTINENTS.length - 1, b.cables),
    upgrade(PLANETA.satellites, b.satellites.share.length - 1, b.satellites),
  ];

  function computeStats(state: GameState, inputs: EraResults): PlanetaStats {
    const running = gridOn(state);
    const energy = getLevel(state, PLANETA.energy);
    const watts = b.energy.baseWatts * b.energy.factor ** energy;
    const mix = Math.min(b.mix.sun.length - 1, getLevel(state, PLANETA.mix));
    const fossilShare = at(b.mix.fossil, mix);
    const sunShare = at(b.mix.sun, mix);
    const radiators = getLevel(state, PLANETA.radiators);
    const warming = warmingOf(watts, mix, radiators, b);

    const efficiency = getLevel(state, PLANETA.efficiency);
    const opsPerJoule = Math.min(LANDAUER_OPS_PER_JOULE, b.efficiency.baseOps * b.efficiency.factor ** efficiency);

    const continents = Math.min(CONTINENTS.length, 1 + getLevel(state, PLANETA.cables));
    const people = CONTINENTS.slice(0, continents).reduce((sum, continent) => sum + continent.people, 0);
    const satellites = getLevel(state, PLANETA.satellites);
    const satelliteShare = at(b.satellites.share, satellites);
    const online = people * (b.online.base + (b.online.full - b.online.base) * satelliteShare);
    const fiberMs = b.distanceKm * b.fiber.detour * b.fiber.msPerKm;
    const vacuumMs = (b.distanceKm * b.vacuum.detour + 2 * b.vacuum.altitudeKm) * b.vacuum.msPerKm;
    const latencyMs = fiberMs * (1 - satelliteShare) + vacuumMs * satelliteShare;
    const responsiveness = 1 / (1 + latencyMs / b.halfValueMs);
    const bonus = continentBonus(readContinent(inputs));

    // relative to the start: the first continent, today's energy and efficiency
    const scale = (online / CONTINENTS[0].people) * (watts / b.energy.baseWatts) * responsiveness * warming.climate * bonus;
    return {
      production: running ? D(b.baseCalculations * scale).mul(opsPerJoule / b.efficiency.baseOps) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      energy,
      watts,
      kardashev: kardashevOf(watts),
      mix,
      fossilShare,
      sunShare,
      nuclearShare: 1 - fossilShare - sunShare,
      radiators,
      radiated: at(b.radiators.share, radiators),
      ...warming,
      efficiency,
      opsPerJoule,
      landauerShare: opsPerJoule / LANDAUER_OPS_PER_JOULE,
      continents,
      people,
      online,
      satellites,
      satelliteShare,
      latencyMs,
      responsiveness,
      continentBonus: bonus,
    };
  }

  return {
    id: PLANETA_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: all the energy that reaches the planet, and a planet still livable.
    updateProgress(state: GameState, stats: PlanetaStats): void {
      if (gridOn(state) && stats.kardashev >= b.complete.kardashev && stats.warmingC <= b.complete.warmingC) {
        setFlag(state, PLANETA_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, PLANETA_FLAGS.complete),

    // To orbit: the planet's power goes along.
    transition: {
      isReady: (state) => hasFlag(state, PLANETA_FLAGS.complete),
      result: (_state, stats) => ({ watts: stats.watts }),
    },
  };
}

export const planetaLogic: EraLogic<PlanetaStats> = createPlanetaLogic();
