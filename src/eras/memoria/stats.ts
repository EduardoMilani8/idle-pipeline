// The memory era's production formula: the memory hierarchy.
//
//   production   = channels × bytes per word × clock ÷ average access time (cycles)
//   average time = L1 + L1 misses × (L2 + L2 misses × (L3 + L3 misses × RAM))
//
// Caches answer in a few cycles, so they get faster with the clock; the RAM
// does not keep up (its latency in cycles grows with the clock). The more
// clock, the bigger the RAM's share of the average: the memory wall again,
// and the answer is a bigger cache, one more level, more ways.
import type { EraStats } from '../../core/era';
import type { Cache } from './balance';

export interface MemoriaStats extends EraStats {
  /** Memory clock in Hz (0 before the memory controller). */
  clockHz: number;
  /** Size of each cache in KB (0 = not built). */
  cacheKb: Record<Cache, number>;
  /** Share of the accesses each cache misses (local: of those that reach it). */
  missRate: Record<Cache, number>;
  /** The L1's misses split in the "3 Cs". */
  l1Misses: { capacity: number; conflict: number; compulsory: number };
  /** RAM latency in cycles. */
  ramCycles: number;
  /** Average access time in cycles. */
  averageCycles: number;
  /** How many of those cycles each level adds (the bar in the drawing). */
  share: Record<Cache | 'ram', number>;
  /** The level with the biggest share: where the time goes. */
  bottleneck: Cache | 'ram';
  ways: number;
  channels: number;
  /** Bytes per word: the processor's data width (from the Tape-out). */
  wordBytes: number;
  /** The processor from the Tape-out: ×1,25 per clock level bought after the memory wall. */
  cpuBonus: number;
}
