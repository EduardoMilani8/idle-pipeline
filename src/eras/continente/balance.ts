// Every number of the continent era (era 9) in one place, so the pacing
// simulator (`npm run sim`) can tune them. The places are in geo.ts. See
// docs/ARQUITETURA.md.

export const CONTINENTE_BALANCE = {
  /** The optical repeater: the signal crosses the country by itself. */
  repeater: { baseCost: 10 },

  /** Cities on the network (the first ones of CITIES, in geo.ts). */
  cities: { counts: [2, 3, 5, 8, 12, 17, 23, 30, 38, 48], baseCost: 13, costGrowth: 20 },
  /** Light in the fiber: 5 µs per km, so 10 µs per km there and back. */
  roundTripMsPerKm: 0.01,
  /** The fiber follows roads and coasts: longer than the straight line. */
  detour: 1.5,

  /** Cloud regions open. */
  regions: { counts: [1, 2, 3, 5, 8, 12], baseCost: 270, costGrowth: 200 },
  /** CDN: share of the files (pages, pictures, video) answered in the user's own city. */
  cdn: { hit: [0, 0.4, 0.65, 0.8, 0.9, 0.95], baseCost: 250, costGrowth: 48 },
  /** What a request is: a file the CDN can keep, a read only the region can answer, or a write. */
  mix: { files: 0.5, reads: 0.3, writes: 0.2 },
  /** Consistency: which copies a write waits for (all, a majority, none). */
  consistency: { baseCost: 1_250, costGrowth: 570 },
  /** Time in the server, ms. */
  serverMs: 3,
  /** The value of a request falls with 1 ÷ (1 + latency ÷ this)², ms. */
  patienceMs: 10,

  /** The backbone in Tb/s: base × 2^level (more colors of light in the same fiber). */
  backbone: { baseTbps: 1, maxLevel: 30, baseCost: 30, costGrowth: 3.1 },
  /** Tb/s each city asks for with the first application. */
  tbpsPerCity: 0.45,

  /** Applications: × value per request, and more traffic. Endless. */
  apps: { factor: 1.7, traffic: 1.3, maxLevel: 60, baseCost: 29, costGrowth: 2.1 },

  /** Requests per second between the first two cities; the rest scales from it. */
  baseRequests: 1.6,

  /** The era is over with this many cities and this mean latency. */
  complete: { cities: 38, latencyMs: 7.5 },

  /** The "?" card shows with this many cities. */
  teaserCities: 23,
};

export type ContinenteBalance = typeof CONTINENTE_BALANCE;
