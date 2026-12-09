// The raw materials era's production formula: a production line.
//
//   production = capacity of the slowest station × yield
//   yield      = (1 − scrap) × edge yield of the wafer
//
// A line can only go as fast as its slowest station — the same principle as
// a processor pipeline, seen in a factory. Buying anything but the bottleneck
// does not raise production; the bottleneck moves as stations are upgraded.
import type { EraStats } from '../../core/era';
import type { Station } from './balance';

export interface MateriaStats extends EraStats {
  /** Grams of silicon per second each station can handle. */
  capacities: Record<Station, number>;
  /** The slowest station: it sets the pace of the whole line. */
  bottleneck: Station;
  /** Purity in nines: 2 = 99%, 9 = 99,9999999%. */
  nines: number;
  /** Wafer diameter in mm. */
  waferMm: number;
  /** Share of the silicon that ends up as usable wafers (0–1). */
  yield: number;
}
