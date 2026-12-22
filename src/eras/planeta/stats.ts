// The planet era's production formula: energy, and the heat it leaves behind.
//
//   Kardashev     = (log₁₀ power − 6) ÷ 10                    (type I: 10¹⁶ W)
//   warming       = CO₂ of the fossil share + waste heat
//   waste heat    = power × (1 − Sun and wind) × (1 − radiators), by Stefan–Boltzmann
//   climate       = 1 ÷ (1 + (warming ÷ 1,5 °C)²)
//   production    = people online × power × operations per joule
//                 × 1 ÷ (1 + latency ÷ 100 ms) × climate × continent
//
// The energy of the Sun and the wind was already on its way to heat the Earth:
// using it adds no heat. Fusion, clean as it is, does.
import type { EraStats } from '../../core/era';

export interface PlanetaStats extends EraStats {
  energy: number;
  watts: number;
  kardashev: number;
  mix: number;
  fossilShare: number;
  sunShare: number;
  nuclearShare: number;
  radiators: number;
  radiated: number;
  /** Waste heat that stays, W. */
  heatWatts: number;
  co2C: number;
  heatC: number;
  warmingC: number;
  climate: number;
  efficiency: number;
  opsPerJoule: number;
  /** How close to Landauer's limit (0 to 1). */
  landauerShare: number;
  /** Continents reached by the cables. */
  continents: number;
  /** People on those continents and the ones online, millions. */
  people: number;
  online: number;
  satellites: number;
  satelliteShare: number;
  latencyMs: number;
  responsiveness: number;
  /** The continent from Era 9: × value of every calculation. */
  continentBonus: number;
}
