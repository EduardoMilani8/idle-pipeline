// The orbit era (era 11, the last one of the route): rockets, and the
// equation that decides how little of them arrives. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { planetBonus, readPlanet } from '../pieces';
import { ORBITA_BALANCE, type OrbitaBalance } from './balance';
import type { OrbitaStats } from './stats';

export const ORBITA_ERA_ID = ERA_IDS.orbita;

export const ORBITA = {
  pad: 'orbita.plataforma',
  rocket: 'orbita.foguete',
  line: 'orbita.montagem',
  propellant: 'orbita.propelente',
  stages: 'orbita.estagios',
  reuse: 'orbita.reuso',
  destination: 'orbita.destino',
  ecc: 'orbita.ecc',
} as const;

export const ORBITA_FLAGS = {
  /** A thousand tonnes on the Moon in one launch: the ship can leave. */
  complete: 'orbita.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function padOn(state: GameState): boolean {
  return getLevel(state, ORBITA.pad) > 0;
}

/** Share of a rocket that arrives, by Tsiolkovsky's equation with equal stages. Also used by the drawing's chart. */
export function payloadShareOf(deltaV: number, exhaust: number, stages: number, structure = ORBITA_BALANCE.structure): number {
  const stage = (Math.exp(-deltaV / (stages * exhaust)) - structure) / (1 - structure);
  return stage > 0 ? stage ** stages : 0;
}

/**
 * Builds the orbit era from a balance table. The game uses ORBITA_BALANCE;
 * the simulator can build variants to tune the pacing.
 */
export function createOrbitaLogic(b: OrbitaBalance = ORBITA_BALANCE): EraLogic<OrbitaStats> {
  const always = () => true;
  const afterPad = (state: GameState) => padOn(state);
  const upgrade = (id: string, maxLevel: number, cost: { baseCost: number; costGrowth: number }, endless = false): UpgradeDef => ({
    id,
    maxLevel,
    baseCost: cost.baseCost,
    costGrowth: cost.costGrowth,
    endless,
    isRevealed: afterPad,
    isAvailable: afterPad,
  });

  /** The rocket of now would arrive at the next destination with something on board. */
  const reaches = (state: GameState) => {
    const next = at(b.destinations.deltaV, getLevel(state, ORBITA.destination) + 1);
    const exhaust = at(b.propellant.exhaust, getLevel(state, ORBITA.propellant));
    return payloadShareOf(next, exhaust, at(b.stages.counts, getLevel(state, ORBITA.stages)), b.structure) >= b.minPayloadShare;
  };

  const upgrades: UpgradeDef[] = [
    { id: ORBITA.pad, maxLevel: 1, baseCost: b.pad.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(ORBITA.rocket, b.rocket.maxLevel, b.rocket, true),
    upgrade(ORBITA.line, b.line.maxLevel, b.line, true),
    upgrade(ORBITA.propellant, b.propellant.exhaust.length - 1, b.propellant),
    upgrade(ORBITA.stages, b.stages.counts.length - 1, b.stages),
    upgrade(ORBITA.reuse, b.reuse.flights.length - 1, b.reuse),
    {
      ...upgrade(ORBITA.destination, b.destinations.deltaV.length - 1, b.destinations),
      isAvailable: (state) => afterPad(state) && reaches(state),
    },
    upgrade(ORBITA.ecc, b.ecc.left.length - 1, b.ecc),
  ];

  function computeStats(state: GameState, inputs: EraResults): OrbitaStats {
    const running = padOn(state);
    const rocket = getLevel(state, ORBITA.rocket);
    const rocketTonnes = b.rocket.baseTonnes * b.rocket.factor ** rocket;
    const propellant = getLevel(state, ORBITA.propellant);
    const exhaust = at(b.propellant.exhaust, propellant);
    const stages = at(b.stages.counts, getLevel(state, ORBITA.stages));
    const destination = Math.min(b.destinations.deltaV.length - 1, getLevel(state, ORBITA.destination));
    const deltaV = at(b.destinations.deltaV, destination);
    const payloadShare = payloadShareOf(deltaV, exhaust, stages, b.structure);
    // what is not payload splits between tanks and propellant, stage by stage
    const structureShare = (1 - payloadShare) * b.structure;
    const payloadTonnes = rocketTonnes * payloadShare;

    const line = getLevel(state, ORBITA.line);
    const reuse = getLevel(state, ORBITA.reuse);
    const flights = at(b.reuse.flights, reuse);
    const { groundShare } = b.reuse;
    const reuseBonus = (1 + groundShare) / (1 / flights + groundShare);
    const bonus = planetBonus(readPlanet(inputs));
    const launchesPerSecond = (b.line.factor ** line * reuseBonus * bonus) / b.secondsPerLaunch;

    const ecc = getLevel(state, ORBITA.ecc);
    const bitsLost = at(b.destinations.radiation, destination) * at(b.ecc.left, ecc);
    const usefulShare = (1 - bitsLost) * (ecc > 0 ? b.ecc.overhead : 1);
    const value = at(b.destinations.value, destination);

    return {
      production: running ? D(launchesPerSecond).mul(payloadTonnes * 1000 * value * usefulShare) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      rocket,
      rocketTonnes,
      propellant,
      exhaust,
      stages,
      destination,
      deltaV,
      payloadShare,
      structureShare,
      propellantShare: 1 - payloadShare - structureShare,
      payloadTonnes,
      line,
      reuse,
      flights,
      reuseBonus,
      launchesPerSecond,
      value,
      ecc,
      bitsLost,
      usefulShare,
      planetBonus: bonus,
    };
  }

  return {
    id: ORBITA_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: one launch leaves the ship of the next world on the Moon.
    updateProgress(state: GameState, stats: OrbitaStats): void {
      if (padOn(state) && stats.destination >= b.complete.destination && stats.payloadTonnes >= b.complete.payloadTonnes) {
        setFlag(state, ORBITA_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, ORBITA_FLAGS.complete),
  };
}

export const orbitaLogic: EraLogic<OrbitaStats> = createOrbitaLogic();
