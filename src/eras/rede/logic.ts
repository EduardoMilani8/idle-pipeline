// The local network era (era 5 of the route): an office of computers sharing
// one file server. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { connectionBonus, readConnection } from '../pieces';
import { REDE_BALANCE, type RedeBalance } from './balance';
import type { RedeStats } from './stats';

export const REDE_ERA_ID = ERA_IDS.rede;

export const REDE = {
  cable: 'rede.cabo',
  computers: 'rede.computadores',
  server: 'rede.servidor',
  topology: 'rede.concentrador',
  cabling: 'rede.cabeamento',
  services: 'rede.servicos',
  internet: 'rede.internet',
} as const;

export const REDE_FLAGS = {
  /** Fiber, and the users satisfied: the office can go online. */
  complete: 'rede.complete',
} as const;

/** A queue this full counts as full: the answer takes 100 times the service. */
export const MAX_UTILIZATION = 0.99;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function cableRunning(state: GameState): boolean {
  return getLevel(state, REDE.cable) > 0;
}

/**
 * Average time in an M/M/1 queue: the service time ÷ (1 − utilization). At
 * 50% busy, twice the service; at 90%, ten times; near 100%, it blows up.
 */
export const queueSeconds = (serviceSeconds: number, utilization: number) =>
  serviceSeconds / (1 - Math.min(utilization, MAX_UTILIZATION));

/** Share of the users who wait for the answer, with this patience. */
export const satisfactionFor = (patienceSeconds: number, responseSeconds: number) => patienceSeconds / (patienceSeconds + responseSeconds);

/**
 * Builds the local network era from a balance table. The game uses
 * REDE_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createRedeLogic(b: RedeBalance = REDE_BALANCE): EraLogic<RedeStats> {
  const always = () => true;
  const afterCable = (state: GameState) => cableRunning(state);
  const withRouter = (state: GameState) => getLevel(state, REDE.topology) >= b.internet.requiresTopology;

  /**
   * What would break if this level were bought: the server or the cable,
   * when it could not keep up with the requests (their queue would grow
   * forever). Up to that point the knee is the player's to find.
   */
  function overloadAfter(state: GameState, id: string): 'server' | 'cable' | null {
    const after = { ...state, levels: { ...state.levels, [id]: getLevel(state, id) + 1 } };
    const stats = computeStats(after, state.results);
    if (stats.serverUtilization >= b.overload) return 'server';
    return stats.networkUtilization >= b.overload ? 'cable' : null;
  }

  const upgrades: UpgradeDef[] = [
    { id: REDE.cable, maxLevel: 1, baseCost: b.cable.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    {
      id: REDE.computers,
      maxLevel: b.computers.maxLevel,
      baseCost: b.computers.baseCost,
      costGrowth: b.computers.costGrowth,
      isRevealed: afterCable,
      isAvailable: (state) => afterCable(state) && overloadAfter(state, REDE.computers) === null,
    },
    {
      id: REDE.services,
      maxLevel: b.services.maxLevel,
      baseCost: b.services.baseCost,
      costGrowth: b.services.costGrowth,
      isRevealed: afterCable,
      isAvailable: (state) => afterCable(state) && overloadAfter(state, REDE.services) === null,
    },
    {
      id: REDE.server,
      maxLevel: b.server.maxLevel,
      baseCost: b.server.baseCost,
      costGrowth: b.server.costGrowth,
      isRevealed: afterCable,
      isAvailable: afterCable,
    },
    {
      id: REDE.topology,
      maxLevel: b.topology.efficiency.length - 1,
      baseCost: b.topology.baseCost,
      costGrowth: b.topology.costGrowth,
      isRevealed: afterCable,
      isAvailable: afterCable,
    },
    {
      id: REDE.cabling,
      maxLevel: b.cabling.capacity.length - 1,
      baseCost: b.cabling.baseCost,
      costGrowth: b.cabling.costGrowth,
      isRevealed: afterCable,
      isAvailable: afterCable,
    },
    {
      id: REDE.internet,
      maxLevel: b.internet.value.length - 1,
      baseCost: b.internet.baseCost,
      costGrowth: b.internet.costGrowth,
      isRevealed: afterCable,
      isAvailable: (state) => withRouter(state) && overloadAfter(state, REDE.internet) === null,
    },
  ];

  function computeStats(state: GameState, inputs: EraResults): RedeStats {
    const running = cableRunning(state);
    const bonus = connectionBonus(readConnection(inputs));
    const computers = b.computers.base + getLevel(state, REDE.computers);
    const internet = getLevel(state, REDE.internet);
    const requests = computers * b.computers.requestsPerSecond * (1 + at(b.internet.extraLoad, internet));

    // The server: heavier requests with each service, faster with each level.
    const services = getLevel(state, REDE.services);
    const heaviness = b.services.heavinessGrowth ** services;
    const serverCapacity = (b.server.baseCapacity * b.server.factor ** getLevel(state, REDE.server) * bonus) / heaviness;
    const serviceSeconds = 1 / serverCapacity;
    const serverUtilization = requests / serverCapacity;

    // The cable: shared (bus, hub, with collisions) or one port each (switch).
    const topology = getLevel(state, REDE.topology);
    const cabling = getLevel(state, REDE.cabling);
    const cableCapacity = at(b.cabling.capacity, cabling) * at(b.topology.efficiency, topology);
    const networkSeconds = 1 / cableCapacity;
    const networkUtilization = requests / cableCapacity;

    const responseSeconds = queueSeconds(networkSeconds, networkUtilization) + queueSeconds(serviceSeconds, serverUtilization);
    const satisfaction = satisfactionFor(b.patienceSeconds, responseSeconds);
    const served = Math.min(requests, serverCapacity, cableCapacity);
    const value = b.valueBase * b.services.valueGrowth ** services * at(b.internet.value, internet);
    const busy = Math.min(serverUtilization, MAX_UTILIZATION);

    return {
      production: running ? D(served * value * satisfaction) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      computers,
      requests,
      served,
      serverCapacity,
      serviceSeconds,
      serverUtilization,
      queueLength: busy / (1 - busy),
      topology,
      cabling,
      networkUtilization,
      networkSeconds,
      responseSeconds,
      satisfaction,
      services,
      internet,
      value,
      connectionBonus: bonus,
    };
  }

  return {
    id: REDE_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: fiber, and the users satisfied all the same.
    updateProgress(state: GameState, stats: RedeStats): void {
      if (stats.internet >= b.complete.internetLevel && stats.satisfaction >= b.complete.minSatisfaction) {
        setFlag(state, REDE_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, REDE_FLAGS.complete),

    // Going online: with fiber and the users satisfied, the office's service
    // goes out to the world. The satisfaction goes along, as the SLA.
    transition: {
      isReady: (state) => hasFlag(state, REDE_FLAGS.complete),
      result: (_state, stats) => ({ satisfaction: stats.satisfaction }),
    },
  };
}

export const redeLogic: EraLogic<RedeStats> = createRedeLogic();
