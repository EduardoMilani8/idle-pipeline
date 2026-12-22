// Every number of the planet era (era 10) in one place, so the pacing
// simulator (`npm run sim`) can tune them. The places are in world.ts. See
// docs/ARQUITETURA.md.

export const PLANETA_BALANCE = {
  /** The world's grid: the cities light up by themselves. */
  grid: { baseCost: 10 },

  /** Power in watts: base × factor^level. 2 × 10¹³ W is about what the world uses today. */
  energy: { baseWatts: 2e13, factor: 1.6, maxLevel: 24, baseCost: 57, costGrowth: 6.2 },

  /** Where the energy comes from: share from fossil fuels, share from the Sun and the wind. The rest is nuclear. */
  mix: {
    fossil: [0.8, 0.5, 0.25, 0.08, 0],
    sun: [0.1, 0.25, 0.35, 0.5, 0.7],
    baseCost: 15,
    costGrowth: 112,
  },
  /** Radiators in the infrared window: share of the heat sent straight to space. */
  radiators: { share: [0, 0.15, 0.3, 0.45, 0.6], baseCost: 7_000, costGrowth: 58 },

  /** Operations per joule: base × factor^level, never past Landauer's limit. */
  efficiency: { baseOps: 1e12, factor: 1.5, maxLevel: 48, baseCost: 17, costGrowth: 2.03 },

  /** Submarine cables: one more continent per level (CONTINENTS, in world.ts). */
  cables: { baseCost: 120, costGrowth: 19 },
  /** Low orbit satellites: share of the traffic they carry. */
  satellites: { share: [0, 0.25, 0.5, 0.75, 1], baseCost: 430, costGrowth: 45 },
  /** Share of the people online without and with every satellite. */
  online: { base: 0.65, full: 1 },
  /** Mean distance between two people online, km. */
  distanceKm: 9_000,
  /** Round trip per km: 10 µs in the fiber (1,5 × longer), 6,67 µs in vacuum (1,1 × longer, plus up and down). */
  fiber: { msPerKm: 0.01, detour: 1.5 },
  vacuum: { msPerKm: 0.00667, detour: 1.1, altitudeKm: 550 },
  /** The latency that halves the value of a calculation, ms. */
  halfValueMs: 100,

  climate: {
    /** °C per watt from fossil fuels kept up: 1,3 °C for today's 16 TW. */
    co2PerWatt: 1.3 / 1.6e13,
    /** Sunlight the Earth absorbs, W, and its mean temperature, K. */
    sunWatts: 1.22e17,
    kelvin: 288,
    /** The Paris agreement's limit, °C: past it, more energy yields less. */
    limitC: 1.5,
  },

  /** Calculations per second with the first continent, today's energy and efficiency. */
  baseCalculations: 5,

  /** The era is over as a type I civilization within the limit. */
  complete: { kardashev: 1, warmingC: 1.5 },
  /** The "?" card shows at this point of the Kardashev scale. */
  teaserKardashev: 0.9,
};

export type PlanetaBalance = typeof PLANETA_BALANCE;
