// The datacenter era's production formula: Amdahl's law.
//
//   servers working together (N) = the smallest of: bought, what the power
//                                  turns on, and what the network joins
//   speedup                      = 1 ÷ (s + (1 − s) ÷ N)
//   parallel efficiency          = speedup ÷ N
//   production                   = tasks of one server × speedup × SLA
//
// s is the share of the work only one server can do at a time. However many
// servers there are, the speedup never passes 1 ÷ s: with 5% sequential,
// 20 times at most. Parallelization raises that ceiling.
import type { EraStats } from '../../core/era';

export type ServerLimit = 'bought' | 'power' | 'network';

export interface DatacenterStats extends EraStats {
  /** Servers bought, the ones the power turns on, and how many the network lets work together. */
  serversBought: number;
  serversPowered: number;
  cluster: number;
  /** Servers working together (N), and which limit holds it. */
  servers: number;
  limitedBy: ServerLimit;
  /** The sequential share (s), the ceiling (1 ÷ s), the speedup and the parallel efficiency. */
  parallelLevel: number;
  serialShare: number;
  ceiling: number;
  speedup: number;
  efficiency: number;
  /** Power: the building's budget, what the servers on draw (PUE included), and the PUE. */
  budgetKw: number;
  usedKw: number;
  cooling: number;
  pue: number;
  network: number;
  /** Server generation and the tasks one server does per second. */
  generation: number;
  tasksPerServer: number;
  /** The office from Era 5: × each task (the SLA). */
  slaBonus: number;
}
