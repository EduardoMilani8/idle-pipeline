// The transistor era's production formula: photolithography.
//
//   production = exposures/s × copies per exposure × transistors of the circuit × yield
//   yield      = e^(−defects per transistor × transistors of the circuit)
//
// A circuit only works if every one of its transistors does (the Poisson
// yield model used in real fabs). So a bigger circuit is not always better:
// with one defect every 20 transistors, the best mask has about 20. The clean
// room lowers the defects, and only then do the bigger masks pay off.
import type { EraStats } from '../../core/era';

export interface TransistorStats extends EraStats {
  /** UV exposures per second (0 before the automatic shutter). */
  exposuresPerSecond: number;
  /** Smallest feature in µm (the lens: Moore's law). */
  featureUm: number;
  /** Copies of the circuit printed by each exposure. */
  copies: number;
  /** Clean room class (particles per cubic foot). */
  cleanroomClass: number;
  /** Chance that a transistor has a defect. */
  defectsPerTransistor: number;
  /** The mask in use: the one that yields the most among those bought (index in MASKS). */
  mask: number;
  /** Transistors in that mask's circuit. */
  maskTransistors: number;
  /** Share of the printed circuits that work. */
  yield: number;
}
