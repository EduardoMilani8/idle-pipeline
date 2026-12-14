// Every number of the computer era (era 4) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const COMPUTADOR_BALANCE = {
  /** The batch monitor: commands run by themselves, one program at a time (like the oscillator). */
  monitor: { baseCost: 10 },

  /** Commands per second the CPU does when it is busy, before the video card and the memory's bonus. */
  speed: { base: 10 },

  /**
   * The operating system (batch, multiprogramming, time sharing, virtual
   * memory): how many programs it can keep at once, and how much bigger the
   * memory looks (virtual memory pages programs out to the disk).
   */
  os: { maxPrograms: [1, 2, 4, 8], virtualRam: [1, 1, 1, 2], baseCost: 300, costGrowth: 50 },

  /** Storage generations (tape, floppy, hard disk, SSD): share of the time a program waits for it. */
  disk: { waitShare: [0.8, 0.6, 0.4, 0.15], baseCost: 5_000_000, costGrowth: 40 },

  /** RAM in KB: × 2 per level. Programs that fit = RAM ÷ program size. */
  ram: { baseKb: 64, maxLevel: 30, baseCost: 45, costGrowth: 10 },

  /**
   * Programs (endless): each level installs the next one (calculator, editor,
   * spreadsheet, database, game, compiler…, then new versions). Each does
   * more, but is bigger (Wirth's law): fewer fit in the RAM.
   */
  programs: { baseKb: 16, sizeGrowth: 1.3, valueGrowth: 1.8, maxLevel: 60, baseCost: 40, costGrowth: 1.95 },

  /** The video card: the CPU stops drawing the screen. × speed per generation. */
  video: { speedFactor: 1.5, maxLevel: 4, baseCost: 50_000_000, costGrowth: 5 },

  /** The era is over (v0.5: "Em breve: Rede local") with the compiler installed and the CPU this busy. */
  complete: { compilerLevel: 5, minUtilization: 0.9 },
};

export type ComputadorBalance = typeof COMPUTADOR_BALANCE;
