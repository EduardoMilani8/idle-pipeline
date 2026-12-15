// The datacenter era (era 6 of the route): thousands of servers working on
// one job, held back by the part that cannot be split. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { onlineBonus, readOnline } from '../pieces';
import { DATACENTER_BALANCE, type DatacenterBalance } from './balance';
import type { DatacenterStats, ServerLimit } from './stats';

export const DATACENTER_ERA_ID = ERA_IDS.datacenter;

export const DATACENTER = {
  rack: 'datacenter.rack',
  servers: 'datacenter.servidores',
  parallel: 'datacenter.paralelizacao',
  generation: 'datacenter.geracao',
  power: 'datacenter.energia',
  cooling: 'datacenter.refrigeracao',
  network: 'datacenter.rede',
} as const;

export const DATACENTER_FLAGS = {
  /** Thousands of servers working together, fast enough: the deploy is ready. */
  complete: 'datacenter.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function rackRunning(state: GameState): boolean {
  return getLevel(state, DATACENTER.rack) > 0;
}

/** Amdahl's law: the speedup of N servers when a share s of the work is sequential. */
export const amdahl = (serialShare: number, servers: number) => 1 / (serialShare + (1 - serialShare) / Math.max(1, servers));

/**
 * Builds the datacenter era from a balance table. The game uses
 * DATACENTER_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createDatacenterLogic(b: DatacenterBalance = DATACENTER_BALANCE): EraLogic<DatacenterStats> {
  const always = () => true;
  const afterRack = (state: GameState) => rackRunning(state);
  const upgrade = (id: string, maxLevel: number, baseCost: number, costGrowth: number, endless = false): UpgradeDef => ({
    id,
    maxLevel,
    baseCost,
    costGrowth,
    endless,
    isRevealed: afterRack,
    isAvailable: afterRack,
  });

  const upgrades: UpgradeDef[] = [
    { id: DATACENTER.rack, maxLevel: 1, baseCost: b.rack.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(DATACENTER.servers, b.servers.maxLevel, b.servers.baseCost, b.servers.costGrowth),
    upgrade(DATACENTER.parallel, b.parallel.serialShare.length - 1, b.parallel.baseCost, b.parallel.costGrowth),
    upgrade(DATACENTER.generation, b.generation.maxLevel, b.generation.baseCost, b.generation.costGrowth, true),
    upgrade(DATACENTER.power, b.power.maxLevel, b.power.baseCost, b.power.costGrowth),
    upgrade(DATACENTER.cooling, b.cooling.pue.length - 1, b.cooling.baseCost, b.cooling.costGrowth),
    upgrade(DATACENTER.network, b.network.cluster.length - 1, b.network.baseCost, b.network.costGrowth),
  ];

  function computeStats(state: GameState, inputs: EraResults): DatacenterStats {
    const running = rackRunning(state);
    const serversBought = 2 ** getLevel(state, DATACENTER.servers);
    const cooling = getLevel(state, DATACENTER.cooling);
    const pue = at(b.cooling.pue, cooling);
    const budgetKw = b.power.baseKw * b.power.factor ** getLevel(state, DATACENTER.power);
    const serversPowered = Math.min(serversBought, Math.floor(budgetKw / (pue * b.serverKw)));
    const network = getLevel(state, DATACENTER.network);
    const cluster = at(b.network.cluster, network);

    // The smallest limit holds; the first one named wins a tie.
    const limits: [ServerLimit, number][] = [
      ['bought', serversBought],
      ['power', serversPowered],
      ['network', cluster],
    ];
    const [limitedBy, held] = limits.reduce((low, next) => (next[1] < low[1] ? next : low));
    const servers = Math.max(1, held);

    const parallelLevel = getLevel(state, DATACENTER.parallel);
    const serialShare = at(b.parallel.serialShare, parallelLevel);
    const speedup = amdahl(serialShare, servers);
    const generation = getLevel(state, DATACENTER.generation);
    const tasksPerServer = b.tasksPerServer * b.generation.factor ** generation;
    const slaBonus = onlineBonus(readOnline(inputs));

    return {
      production: running ? D(tasksPerServer * speedup * slaBonus) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      serversBought,
      serversPowered,
      cluster,
      servers,
      limitedBy,
      parallelLevel,
      serialShare,
      ceiling: 1 / serialShare,
      speedup,
      efficiency: speedup / servers,
      budgetKw,
      usedKw: Math.min(serversBought, serversPowered) * b.serverKw * pue,
      cooling,
      pue,
      network,
      generation,
      tasksPerServer,
      slaBonus,
    };
  }

  return {
    id: DATACENTER_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: thousands of servers working together, fast enough.
    updateProgress(state: GameState, stats: DatacenterStats): void {
      if (stats.servers >= b.complete.servers && stats.speedup >= b.complete.minSpeedup) {
        setFlag(state, DATACENTER_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, DATACENTER_FLAGS.complete),

    // The deploy: once thousands of servers work together, the datacenter
    // becomes the campus that trains the models. Its speedup goes along.
    transition: {
      isReady: (state) => hasFlag(state, DATACENTER_FLAGS.complete),
      result: (_state, stats) => ({ speedup: stats.speedup }),
    },
  };
}

export const datacenterLogic: EraLogic<DatacenterStats> = createDatacenterLogic();
