// The computer era's production formula: multiprogramming.
//
//   production  = speed × value of the programs × CPU utilization
//   utilization = 1 − pⁿ
//
// p is the share of the time a program waits for the disk, n the programs
// kept in memory (RAM ÷ program size, up to what the operating system
// allows). While one program waits for the disk, another uses the CPU. The
// curve saturates: the first extra program helps a lot, the tenth almost not.
import type { EraStats } from '../../core/era';

export interface ComputadorStats extends EraStats {
  /** Commands per second when the CPU is busy (video card and the memory's bonus included). */
  speed: number;
  /** Storage generation (0 tape, 1 floppy, 2 hard disk, 3 SSD). */
  disk: number;
  /** Share of the time a program waits for the disk (p). */
  waitShare: number;
  /** Operating system level and how many programs it allows at once. */
  os: number;
  maxPrograms: number;
  /** RAM and the size of a program, in KB. */
  ramKb: number;
  programKb: number;
  /** Programs installed so far (0 = the calculator only) and what they are worth. */
  programLevel: number;
  programValue: number;
  /** Programs in memory (n). */
  programs: number;
  /** Share of the time the CPU is busy (1 − pⁿ). */
  utilization: number;
  /** The memory from Era 3: × (1,5 ÷ average access time)². */
  bootBonus: number;
}
