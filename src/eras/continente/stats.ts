// The continent era's production formula: the speed of light.
//
//   latency       = server
//                 + files (50%)  × (1 − CDN hit) × trip to the region
//                 + reads (30%)  × trip to the region
//                 + writes (20%) × (trip to the region + trip to the copies it waits for)
//   trip          = km × 1,5 (the fiber's detour) × 10 µs      (5 µs per km, both ways)
//   pairs         = n × (n − 1) ÷ 2                            (Metcalfe's law)
//   production    = pairs × served × 1 ÷ (1 + latency ÷ 10 ms)² × applications × city
//   served        = min(1, backbone ÷ traffic asked)
//
// More regions bring the reads closer, but each write waits for copies that
// are farther apart: consistency has a price in milliseconds (CAP).
import type { EraStats } from '../../core/era';
import type { Reach } from './geo';

export interface ContinenteStats extends EraStats {
  cities: number;
  /** Pairs of cities that can talk (Metcalfe). */
  pairs: number;
  /** Cloud regions really open (limited by the cities on the network), and the level bought. */
  regions: number;
  cdn: number;
  cdnHit: number;
  /** 0 every copy, 1 a majority, 2 none (eventual). */
  consistency: number;
  /** Who answers each city, and the distances. */
  reach: Reach;
  /** Round trips in ms: a city to its region, a region to the copies a write waits for. */
  regionMs: number;
  copiesMs: number;
  /** What each part adds to the mean latency, ms. */
  parts: { server: number; files: number; region: number; copies: number };
  latencyMs: number;
  /** × from the latency: 1 ÷ (1 + latency ÷ 10 ms)². */
  responsiveness: number;
  backbone: number;
  backboneTbps: number;
  trafficTbps: number;
  /** Share of the traffic that fits in the backbone. */
  served: number;
  apps: number;
  appsBonus: number;
  /** The city from Era 8: × value of every request. */
  cityBonus: number;
}
