// The city era (era 8 of the route): homes, plants and the evening peak, and
// the last mile of the network. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { modelBonus, readModel } from '../pieces';
import { CIDADE_BALANCE, type CidadeBalance } from './balance';
import { darkHours, runDay, servedShare } from './day';
import type { CidadeStats } from './stats';

export const CIDADE_ERA_ID = ERA_IDS.cidade;

export const CIDADE = {
  relay: 'cidade.rele',
  homes: 'cidade.bairros',
  plants: 'cidade.usinas',
  battery: 'cidade.baterias',
  smartGrid: 'cidade.rede',
  lastMile: 'cidade.milha',
  edge: 'cidade.borda',
  services: 'cidade.servicos',
} as const;

export const CIDADE_FLAGS = {
  /** A million homes with no blackout and a low latency: the way out is ready. */
  complete: 'cidade.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function relayWorking(state: GameState): boolean {
  return getLevel(state, CIDADE.relay) > 0;
}

/**
 * Builds the city era from a balance table. The game uses CIDADE_BALANCE; the
 * simulator can build variants to tune the pacing.
 */
export function createCidadeLogic(b: CidadeBalance = CIDADE_BALANCE): EraLogic<CidadeStats> {
  const always = () => true;
  const afterRelay = (state: GameState) => relayWorking(state);
  const upgrade = (id: string, maxLevel: number, baseCost: number, costGrowth: number, endless = false): UpgradeDef => ({
    id,
    maxLevel,
    baseCost,
    costGrowth,
    endless,
    isRevealed: afterRelay,
    isAvailable: afterRelay,
  });

  const upgrades: UpgradeDef[] = [
    { id: CIDADE.relay, maxLevel: 1, baseCost: b.relay.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(CIDADE.homes, b.homes.maxLevel, b.homes.baseCost, b.homes.costGrowth),
    upgrade(CIDADE.plants, b.plants.maxLevel, b.plants.baseCost, b.plants.costGrowth, true),
    upgrade(CIDADE.battery, b.battery.hours.length - 1, b.battery.baseCost, b.battery.costGrowth),
    upgrade(CIDADE.smartGrid, b.smartGrid.flex.length - 1, b.smartGrid.baseCost, b.smartGrid.costGrowth),
    upgrade(CIDADE.lastMile, b.lastMile.ms.length - 1, b.lastMile.baseCost, b.lastMile.costGrowth),
    upgrade(CIDADE.edge, b.edge.ms.length - 1, b.edge.baseCost, b.edge.costGrowth),
    upgrade(CIDADE.services, b.services.maxLevel, b.services.baseCost, b.services.costGrowth, true),
  ];

  const firstLatency = b.lastMile.ms[0] + b.edge.ms[0];

  function computeStats(state: GameState, inputs: EraResults): CidadeStats {
    const working = relayWorking(state);
    const homes = b.homes.base * 2 ** getLevel(state, CIDADE.homes);
    const averageMw = (homes * b.kwPerHome) / 1000;
    const plantsMw = b.plants.baseMw * b.plants.factor ** getLevel(state, CIDADE.plants);
    const battery = getLevel(state, CIDADE.battery);
    const storageMwh = at(b.battery.hours, battery) * plantsMw;
    const smartGrid = getLevel(state, CIDADE.smartGrid);
    const flex = at(b.smartGrid.flex, smartGrid);
    const hours = runDay({ averageMw, flex, plantsMw, storageMwh, efficiency: b.battery.efficiency });
    const served = servedShare(hours);

    const lastMile = getLevel(state, CIDADE.lastMile);
    const edge = getLevel(state, CIDADE.edge);
    const lastMileMs = at(b.lastMile.ms, lastMile);
    const edgeMs = at(b.edge.ms, edge);
    const latencyMs = lastMileMs + edgeMs;
    const speed = firstLatency / latencyMs;
    const services = getLevel(state, CIDADE.services);
    const servicesBonus = b.services.factor ** services;
    const aiBonus = modelBonus(readModel(inputs));

    return {
      production: working
        ? D(b.baseConnections * (homes / b.homes.base) * served ** 2 * speed * aiBonus).mul(D(b.services.factor).pow(services))
        : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !working,
      homes,
      averageMw,
      peakMw: Math.max(...hours.map((hour) => hour.demand)),
      plantsMw,
      battery,
      storageMwh,
      smartGrid,
      flex,
      hours,
      served,
      darkHours: darkHours(hours),
      lastMile,
      edge,
      lastMileMs,
      edgeMs,
      latencyMs,
      speed,
      services,
      servicesBonus,
      aiBonus,
    };
  }

  return {
    id: CIDADE_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: a big city, no blackout, everything close by.
    updateProgress(state: GameState, stats: CidadeStats): void {
      const { homes, served, latencyMs } = b.complete;
      if (relayWorking(state) && stats.homes >= homes && stats.served >= served && stats.latencyMs <= latencyMs) {
        setFlag(state, CIDADE_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, CIDADE_FLAGS.complete),

    // The connected city: its latency goes along.
    transition: {
      isReady: (state) => hasFlag(state, CIDADE_FLAGS.complete),
      result: (_state, stats) => ({ latencyMs: stats.latencyMs }),
    },
  };
}

export const cidadeLogic: EraLogic<CidadeStats> = createCidadeLogic();
