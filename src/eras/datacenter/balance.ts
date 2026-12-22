// Every number of the datacenter era (era 6) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const DATACENTER_BALANCE = {
  /** The first rack: the servers plugged in work by themselves (like the oscillator). */
  rack: { baseCost: 10 },

  /** Tasks per second one server does, before its generation. */
  tasksPerServer: 1,

  /** Servers bought: 2^level, from 1 to 8.192. */
  servers: { maxLevel: 13, baseCost: 20, costGrowth: 2.8 },

  /**
   * Parallelization: the share of the work that only one server can do at a
   * time (s, Amdahl's law). The ceiling on the speedup is 1 ÷ s.
   */
  parallel: { serialShare: [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002], baseCost: 40, costGrowth: 10 },

  /** Server generations (endless): each does × factor tasks. */
  generation: { factor: 1.6, maxLevel: 60, baseCost: 60, costGrowth: 2.14 },

  /** Power: kW for the whole building, × factor per level. Each server draws `serverKw`. */
  power: { baseKw: 10, factor: 2, maxLevel: 30, baseCost: 200, costGrowth: 4.8 },
  serverKw: 0.5,

  /**
   * Cooling (air conditioning, hot and cold aisles, outside air, liquid): the
   * PUE, total power ÷ power for the computers. A lower PUE runs more
   * servers on the same power.
   */
  cooling: { pue: [2, 1.6, 1.3, 1.1], baseCost: 2_000, costGrowth: 60 },

  /** The internal network: how many servers can work together on one job. */
  network: { cluster: [16, 128, 1_024, 8_192], baseCost: 700, costGrowth: 55 },

  /**
   * The era is over (v0.7: "Em breve: IA") with this many servers working
   * together and at least this speedup: half the ideal for 4.096. A speedup,
   * not an efficiency: more servers never move the goal away.
   */
  complete: { servers: 4_096, minSpeedup: 2_048 },

  /** The "?" card shows with this many servers working together. */
  teaserServers: 1_024,
};

export type DatacenterBalance = typeof DATACENTER_BALANCE;
