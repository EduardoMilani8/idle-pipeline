// The processor era's production formula, inspired by real CPU performance
// equations:
//
//   IPS = frequency × IPC × memory_efficiency × multiplier
//
//   memory_efficiency = 1 / (1 + accesses_per_instruction × miss_rate × wait_cycles)
//   wait_cycles       = memory_latency (s) × frequency (Hz)
//
// There is no cache yet, so every access is a miss (miss_rate = 1). When the
// clock is slow the wait is negligible; in the MHz range the CPU spends most of
// its time waiting for memory. That is the "memory wall" that ends the era.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, Decimal, ONE, ZERO } from '../../core/decimal';
import type { EraStats } from '../../core/era';

export interface CpuStats extends EraStats {
  /** Clock frequency in Hz. 0 means there is no automatic clock yet. */
  clockHz: number;
  /** Instructions per cycle, before memory stalls. */
  ipc: number;
  /** Memory accesses each instruction needs (fewer with more registers). */
  memAccessesPerInstruction: number;
  /** Main memory latency in seconds. */
  memLatencySeconds: number;
  /** Fraction of accesses that go all the way to main memory (cache: memory era). */
  memMissRate: number;
  /** Everything else that multiplies production (data width, the wafer…). */
  multiplier: Decimal;
  /** The piece brought from an earlier era (part of `multiplier`): 1 with the minimum piece. */
  pieceBonus: number;
  /** Which piece: the process from Era 1, or the wafer for saves that skipped it. */
  pieceBonusFrom: 'process' | 'wafer' | null;

  // Derived by deriveCpuStats():
  /** Cycles the CPU waits for each memory access. */
  waitCycles: number;
  /** 1 = never waits for memory, 0.25 = waits 75% of the time. */
  memEfficiency: number;
}

/** Stats before the era's upgrades apply. */
export function baseCpuStats(): CpuStats {
  return {
    production: ZERO,
    offlineCapSeconds: OFFLINE_CAP_SECONDS,
    manual: true,
    clockHz: 0,
    ipc: 1,
    memAccessesPerInstruction: 1,
    memLatencySeconds: 0,
    memMissRate: 1,
    multiplier: ONE,
    pieceBonus: 1,
    pieceBonusFrom: null,
    waitCycles: 0,
    memEfficiency: 1,
  };
}

/** Fills the derived fields (wait cycles, efficiency, production) from the inputs. */
export function deriveCpuStats(input: CpuStats): CpuStats {
  const waitCycles = input.memLatencySeconds * input.clockHz;
  const memEfficiency = 1 / (1 + input.memAccessesPerInstruction * input.memMissRate * waitCycles);
  const production =
    input.clockHz > 0 ? D(input.clockHz * input.ipc * memEfficiency).mul(input.multiplier) : ZERO;
  return { ...input, waitCycles, memEfficiency, production, manual: input.clockHz <= 0 };
}
