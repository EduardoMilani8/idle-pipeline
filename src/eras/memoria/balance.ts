// Every number of the memory era (era 3) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

/** The cache levels, nearest to the CPU first. */
export const CACHES = ['l1', 'l2', 'l3'] as const;
export type Cache = (typeof CACHES)[number];

export const MEMORIA_BALANCE = {
  /** The memory controller: the CPU fetches its data by itself (like the oscillator). */
  controller: { baseCost: 80 },

  /** The memory clock, in Hz: caches answer in cycles, so they get faster with it. Endless. */
  clock: { baseHz: 1, growth: 2.2, maxLevel: 60, baseCost: 35, costGrowth: 2.55 },

  /**
   * The RAM does not keep up with the clock: its latency in cycles grows with
   * the clock, but slower (clock^exponent). At 1 Hz it takes `baseCycles`.
   */
  ram: { baseCycles: 4, exponent: 0.25 },

  /**
   * Each cache: sizes by level (level 0 = not built), its latency in cycles
   * and its miss rate at the smallest size. Miss rates follow the square-root
   * rule: 4 × bigger, half the misses.
   */
  caches: {
    l1: { sizesKb: [1, 2, 4, 8, 16, 32, 64], cycles: 1, baseCost: 40, costGrowth: 12 },
    l2: { sizesKb: [64, 128, 256, 512, 1024, 2048, 4096], cycles: 4, baseMiss: 0.4, baseCost: 120_000, costGrowth: 13 },
    l3: { sizesKb: [1024, 2048, 4096, 8192, 16384, 32768], cycles: 12, baseMiss: 0.4, baseCost: 4_000_000, costGrowth: 12.5 },
  },

  /** The L1's misses, the "3 Cs", at 1 KB, direct-mapped, no prefetcher. */
  l1Misses: { capacity: 0.25, conflict: 0.1, compulsory: 0.04 },

  /** Associativity: 1, 2, 4, 8 ways. Each step halves the conflict misses. */
  ways: { counts: [1, 2, 4, 8], conflictFactor: [1, 0.5, 0.25, 0.12], baseCost: 200_000, costGrowth: 130 },

  /** Prefetcher: fetches the next block before it is asked for. Fewer compulsory misses. */
  prefetcher: { compulsoryFactor: [1, 0.6, 0.35, 0.2], baseCost: 30_000_000, costGrowth: 16 },

  /** Channels: requests served at the same time. */
  channels: { counts: [1, 2, 4], baseCost: 1_500, costGrowth: 1_500 },

  /** The era is over (v0.4: "Em breve: Computador") with the L3 built and this average access time. */
  complete: { maxAverageCycles: 1.5 },
};

export type MemoriaBalance = typeof MEMORIA_BALANCE;
