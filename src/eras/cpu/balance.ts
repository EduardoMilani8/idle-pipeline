// Every number of the processor era in one place, so the pacing simulator
// (`npm run sim`) can be used to tune them. See docs/ARQUITETURA.md for the
// tuning log.

export const CPU_BALANCE = {
  /** Magnetic-core memory: slow, fixed latency. */
  memoryLatencySeconds: 1e-6,

  oscillator: { baseCost: 10, baseHz: 1 },

  clock: { maxLevel: 45, baseCost: 1.5, costGrowth: 2, hzMultiplier: 1.6 },

  registers: {
    /** Register count and memory accesses per instruction, by level (0–5). */
    counts: [1, 2, 4, 8, 16, 32],
    accessesPerInstruction: [1.0, 0.8, 0.6, 0.45, 0.35, 0.3],
    baseCost: 75_000_000,
    costGrowth: 1.6,
  },

  width: {
    /** Data width in bits, by level (0–4). Each level doubles production. */
    bits: [4, 8, 16, 32, 64],
    multiplierPerLevel: 2,
    baseCost: 2_500,
    costGrowth: 18,
  },

  pipeline: {
    /** Number of stages and base IPC, by level (0–4). */
    stages: [1, 2, 3, 4, 5],
    ipc: [0.2, 0.35, 0.5, 0.65, 0.8],
    baseCost: 30,
    costGrowth: 15,
  },

  predictor: {
    /** Total IPC multiplier by level (0–2). Needs the 5-stage pipeline. */
    ipcMultiplier: [1, 1.15, 1.3],
    baseCost: 70_000,
    costGrowth: 5,
  },

  superscalar: {
    /** Instructions issued per cycle and total IPC multiplier, by level (0–2). */
    issueWidth: [1, 2, 4],
    ipcMultiplier: [1, 1.8, 3.2],
    baseCost: 200_000_000,
    costGrowth: 9,
  },

  /** Memory-efficiency thresholds (sticky once crossed). */
  thresholds: {
    /** Registers appear in the market when memory starts to matter. */
    revealRegisters: 0.95,
    /** The "?" card (Cache) appears. */
    cacheTeaser: 0.6,
    /** The era is complete: "Coming soon: Memory". */
    eraComplete: 0.4,
  },
};

export type CpuBalance = typeof CPU_BALANCE;
