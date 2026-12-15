// The computer era (era 4 of the route): the machine on its circuit board,
// running many programs at once. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { bootBonus, readBoot } from '../pieces';
import { COMPUTADOR_BALANCE, type ComputadorBalance } from './balance';
import type { ComputadorStats } from './stats';

export const COMPUTADOR_ERA_ID = ERA_IDS.computador;

export const COMPUTADOR = {
  monitor: 'computador.monitor',
  os: 'computador.so',
  disk: 'computador.disco',
  ram: 'computador.ram',
  programs: 'computador.programas',
  video: 'computador.video',
} as const;

export const COMPUTADOR_FLAGS = {
  /** The compiler runs and the CPU is busy: the connection is ready. */
  complete: 'computador.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function monitorRunning(state: GameState): boolean {
  return getLevel(state, COMPUTADOR.monitor) > 0;
}

/** Share of the time the CPU is busy with n programs that each wait for the disk a share p. */
export const utilization = (waitShare: number, programs: number) => 1 - waitShare ** programs;

/**
 * Builds the computer era from a balance table. The game uses
 * COMPUTADOR_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createComputadorLogic(b: ComputadorBalance = COMPUTADOR_BALANCE): EraLogic<ComputadorStats> {
  const always = () => true;
  const afterMonitor = (state: GameState) => monitorRunning(state);

  const upgrades: UpgradeDef[] = [
    { id: COMPUTADOR.monitor, maxLevel: 1, baseCost: b.monitor.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    {
      id: COMPUTADOR.programs,
      maxLevel: b.programs.maxLevel,
      baseCost: b.programs.baseCost,
      costGrowth: b.programs.costGrowth,
      endless: true,
      isRevealed: afterMonitor,
      isAvailable: afterMonitor,
    },
    {
      id: COMPUTADOR.ram,
      maxLevel: b.ram.maxLevel,
      baseCost: b.ram.baseCost,
      costGrowth: b.ram.costGrowth,
      isRevealed: afterMonitor,
      isAvailable: afterMonitor,
    },
    {
      id: COMPUTADOR.os,
      maxLevel: b.os.maxPrograms.length - 1,
      baseCost: b.os.baseCost,
      costGrowth: b.os.costGrowth,
      isRevealed: afterMonitor,
      isAvailable: afterMonitor,
    },
    {
      id: COMPUTADOR.disk,
      maxLevel: b.disk.waitShare.length - 1,
      baseCost: b.disk.baseCost,
      costGrowth: b.disk.costGrowth,
      isRevealed: afterMonitor,
      isAvailable: afterMonitor,
    },
    {
      id: COMPUTADOR.video,
      maxLevel: b.video.maxLevel,
      baseCost: b.video.baseCost,
      costGrowth: b.video.costGrowth,
      isRevealed: afterMonitor,
      isAvailable: afterMonitor,
    },
  ];

  function computeStats(state: GameState, inputs: EraResults): ComputadorStats {
    const running = monitorRunning(state);
    const boot = bootBonus(readBoot(inputs));
    const speed = b.speed.base * b.video.speedFactor ** getLevel(state, COMPUTADOR.video) * boot;
    const disk = getLevel(state, COMPUTADOR.disk);
    const waitShare = at(b.disk.waitShare, disk);
    const os = getLevel(state, COMPUTADOR.os);
    const maxPrograms = at(b.os.maxPrograms, os);
    const ramKb = b.ram.baseKb * 2 ** getLevel(state, COMPUTADOR.ram) * at(b.os.virtualRam, os);
    const programLevel = getLevel(state, COMPUTADOR.programs);
    const programKb = b.programs.baseKb * b.programs.sizeGrowth ** programLevel;
    const programValue = b.programs.valueGrowth ** programLevel;
    // At least one program runs, even if it does not fit (it is swapped in piece by piece).
    const programs = Math.max(1, Math.min(maxPrograms, Math.floor(ramKb / programKb)));
    const busy = utilization(waitShare, programs);
    return {
      production: running ? D(speed * programValue * busy) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      speed,
      disk,
      waitShare,
      os,
      maxPrograms,
      ramKb,
      programKb,
      programLevel,
      programValue,
      programs,
      utilization: busy,
      bootBonus: boot,
    };
  }

  return {
    id: COMPUTADOR_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: the compiler installed and the CPU busy.
    updateProgress(state: GameState, stats: ComputadorStats): void {
      if (stats.programLevel >= b.complete.compilerLevel && stats.utilization >= b.complete.minUtilization) {
        setFlag(state, COMPUTADOR_FLAGS.complete);
      }
    },

    isComplete: (state) => hasFlag(state, COMPUTADOR_FLAGS.complete),

    // The connection: once the compiler runs and the CPU is busy, the
    // computer goes into the office as the file server. Its disk goes along.
    transition: {
      isReady: (state) => hasFlag(state, COMPUTADOR_FLAGS.complete),
      result: (_state, stats) => ({ waitShare: stats.waitShare }),
    },
  };
}

export const computadorLogic: EraLogic<ComputadorStats> = createComputadorLogic();
