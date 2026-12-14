// The processor era (era 2 of the route): the CPU drawn in pencil.
// Pure logic, no UI.
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { CPU_BALANCE, type CpuBalance } from './balance';
import { ERA_IDS } from '../ids';
import { pieceBonus } from '../pieces';
import { baseCpuStats, deriveCpuStats, type CpuStats } from './stats';

export const CPU_ERA_ID = ERA_IDS.cpu;

export const CPU = {
  oscillator: 'cpu.oscillator',
  clock: 'cpu.clock',
  registers: 'cpu.registers',
  width: 'cpu.width',
  pipeline: 'cpu.pipeline',
  predictor: 'cpu.predictor',
  superscalar: 'cpu.superscalar',
} as const;

export const CPU_FLAGS = {
  registersRevealed: 'cpu.registersRevealed',
  cacheTeaser: 'cpu.cacheTeaser',
  complete: 'cpu.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

// ---------------------------------------------------------------- selectors
// Small helpers the drawing and the market use to describe the CPU.

export function hasOscillator(state: GameState): boolean {
  return getLevel(state, CPU.oscillator) > 0;
}

export function pipelineStages(state: GameState, b: CpuBalance = CPU_BALANCE): number {
  return at(b.pipeline.stages, getLevel(state, CPU.pipeline));
}

export function registerCount(state: GameState, b: CpuBalance = CPU_BALANCE): number {
  return at(b.registers.counts, getLevel(state, CPU.registers));
}

export function dataWidthBits(state: GameState, b: CpuBalance = CPU_BALANCE): number {
  return at(b.width.bits, getLevel(state, CPU.width));
}

export function issueWidth(state: GameState, b: CpuBalance = CPU_BALANCE): number {
  return at(b.superscalar.issueWidth, getLevel(state, CPU.superscalar));
}

export function clockHz(state: GameState, b: CpuBalance = CPU_BALANCE): number {
  if (!hasOscillator(state)) return 0;
  return b.oscillator.baseHz * b.clock.hzMultiplier ** getLevel(state, CPU.clock);
}

// ------------------------------------------------------------------- the era

/**
 * Builds the processor era from a balance table. The game uses CPU_BALANCE;
 * the simulator can build variants with other numbers to tune the pacing.
 */
export function createCpuLogic(b: CpuBalance = CPU_BALANCE): EraLogic<CpuStats> {
  const always = () => true;
  const afterOscillator = (state: GameState) => hasOscillator(state);

  const upgrades: UpgradeDef[] = [
    {
      id: CPU.oscillator,
      maxLevel: 1,
      baseCost: b.oscillator.baseCost,
      costGrowth: 1,
      isRevealed: always,
      isAvailable: always,
    },
    {
      id: CPU.clock,
      maxLevel: b.clock.maxLevel,
      baseCost: b.clock.baseCost,
      costGrowth: b.clock.costGrowth,
      endless: true,
      isRevealed: afterOscillator,
      isAvailable: afterOscillator,
    },
    {
      id: CPU.pipeline,
      maxLevel: b.pipeline.stages.length - 1,
      baseCost: b.pipeline.baseCost,
      costGrowth: b.pipeline.costGrowth,
      isRevealed: afterOscillator,
      isAvailable: afterOscillator,
    },
    {
      id: CPU.width,
      maxLevel: b.width.bits.length - 1,
      baseCost: b.width.baseCost,
      costGrowth: b.width.costGrowth,
      isRevealed: afterOscillator,
      isAvailable: afterOscillator,
    },
    {
      id: CPU.registers,
      maxLevel: b.registers.counts.length - 1,
      baseCost: b.registers.baseCost,
      costGrowth: b.registers.costGrowth,
      // Registers only help once the CPU waits for memory, so they show up then.
      isRevealed: (state) => hasFlag(state, CPU_FLAGS.registersRevealed),
      isAvailable: always,
    },
    {
      id: CPU.predictor,
      maxLevel: b.predictor.ipcMultiplier.length - 1,
      baseCost: b.predictor.baseCost,
      costGrowth: b.predictor.costGrowth,
      // Shown (locked) from 3 stages on; buyable with the full 5-stage pipeline.
      isRevealed: (state) => pipelineStages(state, b) >= 3,
      isAvailable: (state) => pipelineStages(state, b) >= 5,
    },
    {
      id: CPU.superscalar,
      maxLevel: b.superscalar.issueWidth.length - 1,
      baseCost: b.superscalar.baseCost,
      costGrowth: b.superscalar.costGrowth,
      isRevealed: (state) => pipelineStages(state, b) >= 5,
      isAvailable: (state) => getLevel(state, CPU.predictor) > 0,
    },
  ];

  // `inputs` holds the pieces of earlier eras: the process from Era 1
  // multiplies everything (each lens beyond 3 µm). Saves that reached the
  // processor before Era 1 existed count their wafer instead.
  function computeStats(state: GameState, inputs: EraResults): CpuStats {
      const ipc =
        at(b.pipeline.ipc, getLevel(state, CPU.pipeline)) *
        at(b.predictor.ipcMultiplier, getLevel(state, CPU.predictor)) *
        at(b.superscalar.ipcMultiplier, getLevel(state, CPU.superscalar));
      const base = baseCpuStats();
      const bonus = pieceBonus(inputs);
      return deriveCpuStats({
        ...base,
        clockHz: clockHz(state, b),
        ipc,
        memAccessesPerInstruction: at(b.registers.accessesPerInstruction, getLevel(state, CPU.registers)),
        memLatencySeconds: b.memoryLatencySeconds,
        multiplier: base.multiplier.mul(b.width.multiplierPerLevel ** getLevel(state, CPU.width)).mul(bonus.multiplier),
        pieceBonus: bonus.multiplier,
        pieceBonusFrom: bonus.from,
      });
  }

  /**
   * The lowest clock level at which this processor (its registers, pipeline…)
   * hits the memory wall. Clock levels above it are bought "after the wall".
   */
  function wallClockLevel(state: GameState, inputs: EraResults): number {
    for (let level = 0; level <= b.clock.maxLevel; level++) {
      const atLevel = { ...state, levels: { ...state.levels, [CPU.clock]: level } };
      if (computeStats(atLevel, inputs).memEfficiency < b.thresholds.eraComplete) return level;
    }
    return b.clock.maxLevel;
  }

  return {
    id: CPU_ERA_ID,
    upgrades,
    computeStats,

    updateProgress(state: GameState, stats: CpuStats): void {
      const efficiency = stats.memEfficiency;
      if (efficiency < b.thresholds.revealRegisters) setFlag(state, CPU_FLAGS.registersRevealed);
      if (efficiency < b.thresholds.cacheTeaser) setFlag(state, CPU_FLAGS.cacheTeaser);
      if (efficiency < b.thresholds.eraComplete) setFlag(state, CPU_FLAGS.complete);
    },

    isComplete: (state) => hasFlag(state, CPU_FLAGS.complete),

    // The Tape-out: at the memory wall, the design goes to the fab. The
    // processor is frozen as it is, with the clock levels bought after the wall.
    transition: {
      isReady: (state) => hasFlag(state, CPU_FLAGS.complete),
      result: (state, stats) => ({
        clockHz: stats.clockHz,
        ipc: stats.ipc,
        widthBits: dataWidthBits(state, b),
        extraClockLevels: Math.max(0, getLevel(state, CPU.clock) - wallClockLevel(state, state.results)),
      }),
    },
  };
}

export const cpuLogic: EraLogic<CpuStats> = createCpuLogic();
