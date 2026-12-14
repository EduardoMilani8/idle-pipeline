// The memory era (era 3 of the route): the memory hierarchy, cut in rubylith
// on the light table. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { readTapeout, tapeoutInMemory } from '../pieces';
import { CACHES, MEMORIA_BALANCE, type Cache, type MemoriaBalance } from './balance';
import type { MemoriaStats } from './stats';

export const MEMORIA_ERA_ID = ERA_IDS.memoria;

export const MEMORIA = {
  controller: 'memoria.controlador',
  clock: 'memoria.clock',
  cache: (cache: Cache) => `memoria.${cache}`,
  ways: 'memoria.vias',
  prefetcher: 'memoria.prefetcher',
  channels: 'memoria.canais',
} as const;

export const MEMORIA_FLAGS = {
  /** The hierarchy hides the RAM: "Em breve: Computador" (v0.4). */
  complete: 'memoria.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

// ---------------------------------------------------------------- selectors

export function controllerRunning(state: GameState): boolean {
  return getLevel(state, MEMORIA.controller) > 0;
}

/** Size of a cache in KB; 0 while it is not built (level 0). */
export function cacheKb(state: GameState, cache: Cache, b: MemoriaBalance = MEMORIA_BALANCE): number {
  const level = getLevel(state, MEMORIA.cache(cache));
  return level > 0 ? at(b.caches[cache].sizesKb, level - 1) : 0;
}

/** The square-root rule: 4 × bigger, half the misses. */
export const sqrtRule = (base: number, sizeKb: number, smallestKb: number) => base * Math.sqrt(smallestKb / sizeKb);

// ------------------------------------------------------------------- the era

/**
 * Builds the memory era from a balance table. The game uses MEMORIA_BALANCE;
 * the simulator can build variants to tune the pacing.
 */
export function createMemoriaLogic(b: MemoriaBalance = MEMORIA_BALANCE): EraLogic<MemoriaStats> {
  const always = () => true;
  const afterController = (state: GameState) => controllerRunning(state);
  const built = (cache: Cache) => (state: GameState) => getLevel(state, MEMORIA.cache(cache)) > 0;
  const cacheUpgrade = (cache: Cache, needs: (state: GameState) => boolean): UpgradeDef => ({
    id: MEMORIA.cache(cache),
    maxLevel: b.caches[cache].sizesKb.length,
    baseCost: b.caches[cache].baseCost,
    costGrowth: b.caches[cache].costGrowth,
    isRevealed: needs,
    isAvailable: needs,
  });

  const upgrades: UpgradeDef[] = [
    { id: MEMORIA.controller, maxLevel: 1, baseCost: b.controller.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    {
      id: MEMORIA.clock,
      maxLevel: b.clock.maxLevel,
      baseCost: b.clock.baseCost,
      costGrowth: b.clock.costGrowth,
      endless: true,
      isRevealed: afterController,
      isAvailable: afterController,
    },
    cacheUpgrade('l1', afterController),
    cacheUpgrade('l2', built('l1')),
    cacheUpgrade('l3', built('l2')),
    {
      id: MEMORIA.ways,
      maxLevel: b.ways.counts.length - 1,
      baseCost: b.ways.baseCost,
      costGrowth: b.ways.costGrowth,
      isRevealed: built('l1'),
      isAvailable: built('l1'),
    },
    {
      id: MEMORIA.prefetcher,
      maxLevel: b.prefetcher.compulsoryFactor.length - 1,
      baseCost: b.prefetcher.baseCost,
      costGrowth: b.prefetcher.costGrowth,
      isRevealed: built('l1'),
      isAvailable: built('l1'),
    },
    {
      id: MEMORIA.channels,
      maxLevel: b.channels.counts.length - 1,
      baseCost: b.channels.baseCost,
      costGrowth: b.channels.costGrowth,
      isRevealed: afterController,
      isAvailable: afterController,
    },
  ];

  function computeStats(state: GameState, inputs: EraResults): MemoriaStats {
    const running = controllerRunning(state);
    const clockHz = running ? b.clock.baseHz * b.clock.growth ** getLevel(state, MEMORIA.clock) : 0;
    const kb = Object.fromEntries(CACHES.map((c) => [c, cacheKb(state, c, b)])) as Record<Cache, number>;

    // The L1's misses, the "3 Cs": capacity (size), conflict (ways), compulsory (prefetcher).
    const waysLevel = getLevel(state, MEMORIA.ways);
    const l1Misses = {
      capacity: kb.l1 > 0 ? sqrtRule(b.l1Misses.capacity, kb.l1, b.caches.l1.sizesKb[0]) : 0,
      conflict: b.l1Misses.conflict * at(b.ways.conflictFactor, waysLevel),
      compulsory: b.l1Misses.compulsory * at(b.prefetcher.compulsoryFactor, getLevel(state, MEMORIA.prefetcher)),
    };
    const missRate: Record<Cache, number> = {
      l1: kb.l1 > 0 ? Math.min(1, l1Misses.capacity + l1Misses.conflict + l1Misses.compulsory) : 1,
      l2: kb.l2 > 0 ? Math.min(1, sqrtRule(b.caches.l2.baseMiss, kb.l2, b.caches.l2.sizesKb[0])) : 1,
      l3: kb.l3 > 0 ? Math.min(1, sqrtRule(b.caches.l3.baseMiss, kb.l3, b.caches.l3.sizesKb[0])) : 1,
    };
    const ramCycles = b.ram.baseCycles * Math.max(1, clockHz / b.clock.baseHz) ** b.ram.exponent;

    // Each level adds its latency for the accesses that reach it.
    const share = { l1: 0, l2: 0, l3: 0, ram: 0 };
    let reaching = 1;
    for (const cache of CACHES) {
      if (kb[cache] === 0) continue;
      share[cache] = reaching * b.caches[cache].cycles;
      reaching *= missRate[cache];
    }
    share.ram = reaching * ramCycles;
    const averageCycles = share.l1 + share.l2 + share.l3 + share.ram;
    const bottleneck = (Object.keys(share) as (Cache | 'ram')[]).reduce((a, c) => (share[c] > share[a] ? c : a));

    const channels = at(b.channels.counts, getLevel(state, MEMORIA.channels));
    const { wordBytes, bonus } = tapeoutInMemory(readTapeout(inputs));
    return {
      production: running ? D((channels * wordBytes * clockHz * bonus) / averageCycles) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      clockHz,
      cacheKb: kb,
      missRate,
      l1Misses,
      ramCycles,
      averageCycles,
      share,
      bottleneck,
      ways: at(b.ways.counts, waysLevel),
      channels,
      wordBytes,
      cpuBonus: bonus,
    };
  }

  return {
    id: MEMORIA_ERA_ID,
    upgrades,
    computeStats,

    // The era's end in v0.4: the L3 built and the hierarchy hiding the RAM.
    updateProgress(state: GameState, stats: MemoriaStats): void {
      if (stats.cacheKb.l3 > 0 && stats.averageCycles <= b.complete.maxAverageCycles) setFlag(state, MEMORIA_FLAGS.complete);
    },

    isComplete: (state) => hasFlag(state, MEMORIA_FLAGS.complete),

    // "Tu és o barramento": a click carries one whole word from the RAM.
    clickBase: (_state, inputs) => tapeoutInMemory(readTapeout(inputs)).wordBytes,

    // The first boot: once the hierarchy hides the RAM, the machine can be
    // turned on. The average access time goes along.
    transition: {
      isReady: (state) => hasFlag(state, MEMORIA_FLAGS.complete),
      result: (_state, stats) => ({ averageCycles: stats.averageCycles }),
    },
  };
}

export const memoriaLogic: EraLogic<MemoriaStats> = createMemoriaLogic();
