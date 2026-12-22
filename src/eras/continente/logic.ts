// The continent era (era 9 of the route): cities joined by fiber, cloud
// regions, and the light that takes 5 µs per km. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { cityBonus, readCity } from '../pieces';
import { CONTINENTE_BALANCE, type ContinenteBalance } from './balance';
import { openRegions, reach } from './geo';
import type { ContinenteStats } from './stats';

export const CONTINENTE_ERA_ID = ERA_IDS.continente;

export const CONTINENTE = {
  repeater: 'continente.repetidor',
  cities: 'continente.cidades',
  backbone: 'continente.backbone',
  regions: 'continente.regioes',
  cdn: 'continente.cdn',
  consistency: 'continente.consistencia',
  apps: 'continente.aplicacoes',
} as const;

export const CONTINENTE_FLAGS = {
  /** A continent of cities within 7,5 ms of an answer: the way out is ready. */
  complete: 'continente.complete',
} as const;

/** Levels of consistency: every copy, a majority, none. */
export const CONSISTENCY_LEVELS = 2;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function repeaterOn(state: GameState): boolean {
  return getLevel(state, CONTINENTE.repeater) > 0;
}

export interface LatencyInput {
  cities: number;
  regions: number;
  cdnHit: number;
  consistency: number;
}

/** The mean latency and its parts, in ms. Also used by the drawing's chart. */
export function latencyOf({ cities, regions, cdnHit, consistency }: LatencyInput, b: ContinenteBalance = CONTINENTE_BALANCE) {
  const ms = (km: number) => km * b.detour * b.roundTripMsPerKm;
  const distances = reach(cities, regions);
  const regionMs = ms(distances.meanKm);
  const copiesMs = consistency >= 2 ? 0 : ms(consistency === 1 ? distances.majorityKm : distances.allKm);
  const parts = {
    server: b.serverMs,
    files: b.mix.files * (1 - cdnHit) * regionMs,
    region: (b.mix.reads + b.mix.writes) * regionMs,
    copies: b.mix.writes * copiesMs,
  };
  return { reach: distances, regionMs, copiesMs, parts, latencyMs: parts.server + parts.files + parts.region + parts.copies };
}

/**
 * Builds the continent era from a balance table. The game uses
 * CONTINENTE_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createContinenteLogic(b: ContinenteBalance = CONTINENTE_BALANCE): EraLogic<ContinenteStats> {
  const always = () => true;
  const afterRepeater = (state: GameState) => repeaterOn(state);
  const citiesOf = (state: GameState) => at(b.cities.counts, getLevel(state, CONTINENTE.cities));
  /** The next regions need their cities on the network first. */
  const regionsFit = (state: GameState) => {
    const next = at(b.regions.counts, getLevel(state, CONTINENTE.regions) + 1);
    return afterRepeater(state) && openRegions(citiesOf(state), next).length >= next;
  };
  const upgrade = (
    id: string,
    maxLevel: number,
    cost: { baseCost: number; costGrowth: number },
    options: { endless?: boolean; isAvailable?: (state: GameState) => boolean } = {},
  ): UpgradeDef => ({
    id,
    maxLevel,
    baseCost: cost.baseCost,
    costGrowth: cost.costGrowth,
    endless: options.endless,
    isRevealed: afterRepeater,
    isAvailable: options.isAvailable ?? afterRepeater,
  });

  const upgrades: UpgradeDef[] = [
    { id: CONTINENTE.repeater, maxLevel: 1, baseCost: b.repeater.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(CONTINENTE.cities, b.cities.counts.length - 1, b.cities),
    upgrade(CONTINENTE.backbone, b.backbone.maxLevel, b.backbone, { endless: true }),
    upgrade(CONTINENTE.regions, b.regions.counts.length - 1, b.regions, { isAvailable: regionsFit }),
    upgrade(CONTINENTE.cdn, b.cdn.hit.length - 1, b.cdn),
    upgrade(CONTINENTE.consistency, CONSISTENCY_LEVELS, b.consistency),
    upgrade(CONTINENTE.apps, b.apps.maxLevel, b.apps, { endless: true }),
  ];

  function computeStats(state: GameState, inputs: EraResults): ContinenteStats {
    const running = repeaterOn(state);
    const cities = citiesOf(state);
    const pairs = (cities * (cities - 1)) / 2;
    const regions = openRegions(cities, at(b.regions.counts, getLevel(state, CONTINENTE.regions))).length;
    const cdn = getLevel(state, CONTINENTE.cdn);
    const cdnHit = at(b.cdn.hit, cdn);
    const consistency = Math.min(CONSISTENCY_LEVELS, getLevel(state, CONTINENTE.consistency));
    const latency = latencyOf({ cities, regions, cdnHit, consistency }, b);
    const responsiveness = 1 / (1 + latency.latencyMs / b.patienceMs) ** 2;

    const apps = getLevel(state, CONTINENTE.apps);
    const appsBonus = b.apps.factor ** apps;
    const backbone = getLevel(state, CONTINENTE.backbone);
    const backboneTbps = b.backbone.baseTbps * 2 ** backbone;
    const trafficTbps = cities * b.tbpsPerCity * b.apps.traffic ** apps;
    const served = Math.min(1, backboneTbps / trafficTbps);
    const bonus = cityBonus(readCity(inputs));

    return {
      production: running ? D(b.baseRequests * pairs * served * responsiveness * bonus).mul(D(b.apps.factor).pow(apps)) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      cities,
      pairs,
      regions,
      cdn,
      cdnHit,
      consistency,
      ...latency,
      responsiveness,
      backbone,
      backboneTbps,
      trafficTbps,
      served,
      apps,
      appsBonus,
      cityBonus: bonus,
    };
  }

  return {
    id: CONTINENTE_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: the whole continent, close to an answer.
    updateProgress(state: GameState, stats: ContinenteStats): void {
      if (repeaterOn(state) && stats.cities >= b.complete.cities && stats.latencyMs <= b.complete.latencyMs) {
        setFlag(state, CONTINENTE_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, CONTINENTE_FLAGS.complete),

    // The submarine cable: the continent's latency goes along.
    transition: {
      isReady: (state) => hasFlag(state, CONTINENTE_FLAGS.complete),
      result: (_state, stats) => ({ latencyMs: stats.latencyMs }),
    },
  };
}

export const continenteLogic: EraLogic<ContinenteStats> = createContinenteLogic();
