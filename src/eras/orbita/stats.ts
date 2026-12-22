// The orbit era's production formula: the rocket equation.
//
//   stage          = (e^(−Δv ÷ (stages × exhaust)) − structure) ÷ (1 − structure)
//   payload share  = stage ^ stages                           (Tsiolkovsky, 1903)
//   payload        = rocket × payload share
//   launches       = line × reuse ÷ 250 s
//   production     = launches × payload × value of the place × bits that survive × planet
//
// Everything a rocket carries must be lifted by propellant that must be
// lifted by propellant: going a little faster costs a lot more rocket.
import type { EraStats } from '../../core/era';

export interface OrbitaStats extends EraStats {
  rocket: number;
  rocketTonnes: number;
  propellant: number;
  exhaust: number;
  stages: number;
  destination: number;
  deltaV: number;
  /** Shares of the rocket at liftoff. */
  payloadShare: number;
  structureShare: number;
  propellantShare: number;
  payloadTonnes: number;
  line: number;
  reuse: number;
  flights: number;
  reuseBonus: number;
  launchesPerSecond: number;
  value: number;
  ecc: number;
  /** Share of the bits lost to radiation, after the correction. */
  bitsLost: number;
  usefulShare: number;
  /** The planet from Era 10: × launches, from its power. */
  planetBonus: number;
}
