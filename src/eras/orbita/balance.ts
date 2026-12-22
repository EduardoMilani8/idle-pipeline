// Every number of the orbit era (era 11) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const ORBITA_BALANCE = {
  /** The launch pad: rockets leave by themselves. */
  pad: { baseCost: 10 },

  /** The rocket's mass at liftoff, tonnes: base × factor^level. */
  rocket: { baseTonnes: 30, factor: 1.6, maxLevel: 40, baseCost: 80, costGrowth: 4 },
  /** The assembly line: launches × factor^level. */
  line: { factor: 1.5, maxLevel: 40, baseCost: 31, costGrowth: 3.4 },
  /** Seconds between launches at first. */
  secondsPerLaunch: 250,

  /** Speed of the exhaust, km/s: solid, kerosene, methane, hydrogen, nuclear thermal. */
  propellant: { exhaust: [2.6, 3.3, 3.6, 4.4, 9], baseCost: 340, costGrowth: 280 },
  /** Stages of the rocket. */
  stages: { counts: [2, 3, 4], baseCost: 1_600, costGrowth: 2_200 },
  /** Share of each stage that is tank and engine, not propellant. */
  structure: 0.08,

  /** Flights per rocket, and the share of a launch that is work on the ground (it does not get cheaper). */
  reuse: { flights: [1, 3, 10, 30, 100], groundShare: 0.1, baseCost: 66, costGrowth: 45 },

  /** Low orbit, geostationary, the Moon: Δv from the ground (km/s), value of each kg there, bits lost to radiation. */
  /** A destination is only for sale once this share of the rocket would get there (0 would stop the game). */
  minPayloadShare: 0.005,
  destinations: { deltaV: [9.4, 13.4, 15.1], value: [1, 5, 16], radiation: [0.2, 0.5, 0.6], baseCost: 70_000, costGrowth: 220 },
  /** Error correction: share of the losses left. The code takes 8 extra bits for every 64. */
  ecc: { left: [1, 0.4, 0.15, 0.04], overhead: 64 / 72, baseCost: 420, costGrowth: 55 },

  /** The era is over when one launch leaves this much on the Moon, tonnes: the ship that leaves. */
  complete: { destination: 2, payloadTonnes: 1_000 },
};

export type OrbitaBalance = typeof ORBITA_BALANCE;
