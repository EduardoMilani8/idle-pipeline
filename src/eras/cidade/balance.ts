// Every number of the city era (era 8) in one place, so the pacing simulator
// (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const CIDADE_BALANCE = {
  /** The photocell relay: the street lamps light up by themselves. */
  relay: { baseCost: 10 },

  /** Homes connected: base × 2^level (500 … 4 million). */
  homes: { base: 500, maxLevel: 13, baseCost: 14, costGrowth: 6.1 },
  /** Average draw of a home with its share of shops and street lamps (kW). */
  kwPerHome: 1,

  /**
   * How much of the average the city draws at each hour, from midnight. The
   * shape of a real residential curve: quiet at dawn, everyone home at 19 h.
   * (Normalized to an average of 1 in day.ts.)
   */
  dayShape: [
    0.62, 0.55, 0.5, 0.48, 0.48, 0.55, 0.7, 0.9, 1, 1.05, 1.05, 1.05, 1.1, 1.05, 1, 1, 1.05, 1.2, 1.6, 1.9, 1.8, 1.5, 1.1, 0.8,
  ],

  /** Power plants, in MW: base × factor^level. */
  plants: { baseMw: 0.7, factor: 1.5, maxLevel: 30, baseCost: 19, costGrowth: 2.5 },
  /** Batteries: hours of the plants' output they can store. */
  battery: { hours: [0, 1, 2, 4, 6], efficiency: 0.9, baseCost: 1_600, costGrowth: 58 },
  /** Smart grid: how much of the peak moves to quiet hours (0 = none, 1 = a flat day). */
  smartGrid: { flex: [0, 0.15, 0.3, 0.45, 0.6], baseCost: 7_800, costGrowth: 10.5 },

  /**
   * Latency, in ms, is a sum: the last mile (copper, cable, fiber, 5G with
   * fiber) plus the way to the computing (far datacenter, one in the city,
   * edge, on the lamp post itself).
   */
  lastMile: { ms: [30, 15, 5, 2], baseCost: 120, costGrowth: 250 },
  edge: { ms: [50, 20, 6, 2], baseCost: 450, costGrowth: 100 },

  /** Services on the network (traffic lights, buses, health…): × value per home. Endless. */
  services: { factor: 1.5, maxLevel: 60, baseCost: 27, costGrowth: 2.8 },

  /** Connections per second of the first neighborhood; the rest scales from it. */
  baseConnections: 1,

  /** The era is over with this many homes, this share of the energy served and this latency. */
  complete: { homes: 1e6, served: 0.999, latencyMs: 10 },

  /** The "?" card shows past this many homes. */
  teaserHomes: 250_000,
};

export type CidadeBalance = typeof CIDADE_BALANCE;
