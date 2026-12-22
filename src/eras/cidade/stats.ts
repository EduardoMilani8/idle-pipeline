// The city era's production formula: the day's peak.
//
//   demand(h)     = homes × kW per home × the day's shape at hour h
//   served        = energy the plants and batteries deliver ÷ energy asked for
//   latency       = last mile + way to the computing        (a sum: the bigger part rules)
//   production    = homes × served² × (80 ms ÷ latency) × services × AI
//
// The plants have to cover the evening peak, not the average. The batteries
// carry the quiet hours' spare energy to the peak; the smart grid makes the
// peak itself lower. Homes past what the grid holds bring blackouts.
import type { EraStats } from '../../core/era';
import type { Hour } from './day';

export interface CidadeStats extends EraStats {
  homes: number;
  /** Average and highest demand of the day, MW. */
  averageMw: number;
  peakMw: number;
  plantsMw: number;
  /** Battery level, hours of the plants' output, and MWh. */
  battery: number;
  storageMwh: number;
  /** Smart grid level and share of the peak it moves. */
  smartGrid: number;
  flex: number;
  /** The day hour by hour, the share of energy served and the hours of blackout. */
  hours: Hour[];
  served: number;
  darkHours: number;
  /** Last mile and edge levels, their ms, and the latency (the sum). */
  lastMile: number;
  edge: number;
  lastMileMs: number;
  edgeMs: number;
  latencyMs: number;
  /** × from the latency (the first city's latency ÷ now). */
  speed: number;
  services: number;
  servicesBonus: number;
  /** The model from Era 7: × value of every connection. */
  aiBonus: number;
}
