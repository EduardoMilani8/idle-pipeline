// The production formula, inspired by real CPU performance equations:
//
//   IPS = frequency × IPC × memory_efficiency × multiplier
//
//   memory_efficiency = 1 / (1 + accesses_per_instruction × miss_rate × wait_cycles)
//   wait_cycles       = memory_latency (s) × frequency (Hz)
//
// Phase 1 has no cache, so every access is a miss (miss_rate = 1). When the
// clock is slow the wait is negligible; in the MHz range the CPU spends most of
// its time waiting for memory. That is the "memory wall" that drives the game.
import { OFFLINE_CAP_SECONDS } from './constants';
import { D, Decimal, ONE, ZERO } from './decimal';

export interface Stats {
  /** Clock frequency in Hz. 0 means there is no automatic clock yet. */
  clockHz: number;
  /** Instructions per cycle, before memory stalls. */
  ipc: number;
  /** Memory accesses each instruction needs (fewer with more registers). */
  memAccessesPerInstruction: number;
  /** Main memory latency in seconds. */
  memLatencySeconds: number;
  /** Fraction of accesses that go all the way to main memory (cache, v0.2). */
  memMissRate: number;
  /** Everything else that multiplies production (data width, later cores…). */
  multiplier: Decimal;
  /** How long offline production lasts. Upgrades (No-break, v0.4) can raise it. */
  offlineCapSeconds: number;

  // Derived by deriveStats():
  /** Cycles the CPU waits for each memory access. */
  waitCycles: number;
  /** 1 = never waits for memory, 0.25 = waits 75% of the time. */
  memEfficiency: number;
  /** Instructions per second. */
  ips: Decimal;
}

/** Stats before any phase applies its upgrades. */
export function baseStats(): Stats {
  return {
    clockHz: 0,
    ipc: 1,
    memAccessesPerInstruction: 1,
    memLatencySeconds: 0,
    memMissRate: 1,
    multiplier: ONE,
    offlineCapSeconds: OFFLINE_CAP_SECONDS,
    waitCycles: 0,
    memEfficiency: 1,
    ips: ZERO,
  };
}

/** Fills the derived fields (wait cycles, efficiency, IPS) from the inputs. */
export function deriveStats(input: Stats): Stats {
  const waitCycles = input.memLatencySeconds * input.clockHz;
  const memEfficiency = 1 / (1 + input.memAccessesPerInstruction * input.memMissRate * waitCycles);
  const ips =
    input.clockHz > 0
      ? D(input.clockHz * input.ipc * memEfficiency).mul(input.multiplier)
      : ZERO;
  return { ...input, waitCycles, memEfficiency, ips };
}
