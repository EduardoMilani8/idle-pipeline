import { describe, expect, it } from 'vitest';
import { createInitialState, hasFlag, setFlag } from '../core/state';
import { CPU, CPU_FLAGS, cpuLogic } from './cpu/logic';
import { DATACENTER_DEBUG } from './datacenter/debug';
import { DATACENTER_FLAGS, datacenterLogic } from './datacenter/logic';
import { bootBonus, connectionBonus, deployBonus, onlineBonus, processBonus, readBoot, readConnection, readDeploy, readOnline, readProcess, readTapeout, readWafer, tapeoutInMemory, waferBonus } from './pieces';
import { REDE_DEBUG } from './rede/debug';
import { REDE_FLAGS, redeLogic } from './rede/logic';
import { COMPUTADOR_DEBUG } from './computador/debug';
import { COMPUTADOR_FLAGS, computadorLogic } from './computador/logic';
import { MEMORIA, MEMORIA_FLAGS, memoriaLogic } from './memoria/logic';

describe('the wafer from Era 0', () => {
  it('counts as the minimum wafer when there is none', () => {
    expect(readWafer({})).toBeNull();
    expect(waferBonus(null)).toBe(1);
  });

  it('gives nothing extra for the minimum wafer (9 nines, 300 mm)', () => {
    expect(waferBonus(readWafer({ materia: { nines: 9, waferMm: 300 } }))).toBe(1);
  });

  it('multiplies by 1,25 per extra nine and by the wafer area', () => {
    expect(waferBonus({ nines: 10, waferMm: 300 })).toBeCloseTo(1.25);
    expect(waferBonus({ nines: 9, waferMm: 450 })).toBeCloseTo(2.25);
    expect(waferBonus({ nines: 11, waferMm: 450 })).toBeCloseTo(1.25 ** 2 * 2.25);
  });

  it('still counts in the processor for saves that skipped Era 1', () => {
    const state = createInitialState(0, 'cpu');
    state.levels[CPU.oscillator] = 1;
    state.levels[CPU.clock] = 5;
    const plain = cpuLogic.computeStats(state, {});
    const better = cpuLogic.computeStats(state, { materia: { nines: 10, waferMm: 450 } });
    expect(better.pieceBonusFrom).toBe('wafer');
    expect(better.pieceBonus).toBeCloseTo(1.25 * 2.25);
    expect(better.production.div(plain.production).toNumber()).toBeCloseTo(1.25 * 2.25);
  });
});

describe('the process from Era 1', () => {
  it('gives nothing extra at the minimum (3 µm), or without a process', () => {
    expect(readProcess({})).toBeNull();
    expect(processBonus(null)).toBe(1);
    expect(processBonus({ featureUm: 3 })).toBe(1);
  });

  it('is worth ×1,25 per lens beyond 3 µm', () => {
    expect(processBonus({ featureUm: 1.5 })).toBeCloseTo(1.25);
    expect(processBonus({ featureUm: 0.8 })).toBeCloseTo(1.25 ** 3);
  });

  it('is what the processor counts once there is one, not the wafer any more', () => {
    const state = createInitialState(0, 'cpu');
    state.levels[CPU.oscillator] = 1;
    state.levels[CPU.clock] = 5;
    const plain = cpuLogic.computeStats(state, {});
    const stats = cpuLogic.computeStats(state, { materia: { nines: 11, waferMm: 450 }, transistor: { featureUm: 1.5 } });
    expect(stats.pieceBonusFrom).toBe('process');
    expect(stats.pieceBonus).toBeCloseTo(1.25);
    expect(stats.production.div(plain.production).toNumber()).toBeCloseTo(1.25);
  });
});

describe('the processor from the Tape-out', () => {
  // a full processor: 64 bits, 32 registers, 5 stages, predictor, superscalar
  const cpuAt = (clock: number) => {
    const state = createInitialState(0, 'cpu');
    state.levels = { [CPU.oscillator]: 1, [CPU.clock]: clock, [CPU.width]: 4, [CPU.registers]: 5, [CPU.pipeline]: 4, [CPU.predictor]: 2, [CPU.superscalar]: 2 };
    return state;
  };
  /** The lowest clock level at which this processor hits the memory wall (efficiency < 40%). */
  const wall = (() => {
    for (let level = 0; ; level++) if (cpuLogic.computeStats(cpuAt(level), {}).memEfficiency < 0.4) return level;
  })();

  it('is ready at the memory wall, not before', () => {
    const state = cpuAt(wall - 1);
    expect(cpuLogic.transition!.isReady(state, cpuLogic.computeStats(state, {}))).toBe(false);
    setFlag(state, CPU_FLAGS.complete);
    expect(cpuLogic.transition!.isReady(state, cpuLogic.computeStats(state, {}))).toBe(true);
  });

  it('freezes the processor with the clock levels bought after the wall', () => {
    const atWall = cpuAt(wall);
    expect(cpuLogic.transition!.result(atWall, cpuLogic.computeStats(atWall, {}))).toMatchObject({ widthBits: 64, extraClockLevels: 0 });
    const beyond = cpuAt(wall + 2);
    const piece = cpuLogic.transition!.result(beyond, cpuLogic.computeStats(beyond, {}));
    expect(piece.extraClockLevels).toBe(2);
    expect(tapeoutInMemory(readTapeout({ cpu: piece }))).toEqual({ wordBytes: 8, bonus: 1.25 ** 2 });
  });

  it('counts as a 64-bit processor with no extra clock when there is none', () => {
    expect(readTapeout({})).toBeNull();
    expect(tapeoutInMemory(null)).toEqual({ wordBytes: 8, bonus: 1 });
  });
});

describe('the memory from the first boot', () => {
  it('counts as ×1 without it, or with a slow one', () => {
    expect(readBoot({})).toBeNull();
    expect(bootBonus(null)).toBe(1);
    expect(bootBonus({ averageCycles: 1.5 })).toBe(1);
    expect(bootBonus({ averageCycles: 3 })).toBe(1);
  });

  it('is worth × (1,5 ÷ average access time)²', () => {
    expect(bootBonus({ averageCycles: 1.25 })).toBeCloseTo(1.44);
  });

  it('is ready once the hierarchy hides the RAM, and freezes the average access time', () => {
    const state = createInitialState(0, 'memoria');
    state.levels = { [MEMORIA.controller]: 1, [MEMORIA.cache('l1')]: 7, [MEMORIA.cache('l2')]: 7, [MEMORIA.cache('l3')]: 6, [MEMORIA.ways]: 3, [MEMORIA.prefetcher]: 3 };
    const stats = memoriaLogic.computeStats(state, {});
    expect(memoriaLogic.transition!.isReady(state, stats)).toBe(false);
    setFlag(state, MEMORIA_FLAGS.complete);
    expect(memoriaLogic.transition!.isReady(state, stats)).toBe(true);
    expect(memoriaLogic.transition!.result(state, stats)).toEqual({ averageCycles: stats.averageCycles });
  });
});

describe('the computer from the connection', () => {
  it('reads nothing before Era 4 ends, and then counts as the minimum', () => {
    expect(readConnection({})).toBeNull();
    expect(connectionBonus(null)).toBe(1);
  });

  it('makes the server faster with a faster disk: hard disk ×1, SSD ×1,42, never below ×1', () => {
    expect(connectionBonus({ waitShare: 0.4 })).toBeCloseTo(1);
    expect(connectionBonus({ waitShare: 0.15 })).toBeCloseTo(0.85 / 0.6);
    expect(connectionBonus({ waitShare: 0.6 })).toBe(1); // a floppy with virtual memory: still ×1
  });

  it('is the disk of the computer that finished Era 4', () => {
    const state = createInitialState(0, 'computador');
    state.levels = { ...COMPUTADOR_DEBUG.end };
    const stats = computadorLogic.computeStats(state, {});
    computadorLogic.updateProgress(state, stats);
    expect(computadorLogic.transition!.isReady(state, stats)).toBe(hasFlag(state, COMPUTADOR_FLAGS.complete));
    expect(computadorLogic.transition!.isReady(state, stats)).toBe(true);
    expect(computadorLogic.transition!.result(state, stats)).toEqual({ waitShare: stats.waitShare });
    expect(readConnection({ computador: computadorLogic.transition!.result(state, stats) })).toEqual({ waitShare: 0.15 });
  });
});

describe('the office from going online', () => {
  it('reads nothing before Era 5 ends, and then counts as the minimum', () => {
    expect(readOnline({})).toBeNull();
    expect(onlineBonus(null)).toBe(1);
  });

  it('values the SLA in nines: 90% ×1, 95% ×2, 98% ×5, never past ×5', () => {
    expect(onlineBonus({ satisfaction: 0.9 })).toBeCloseTo(1);
    expect(onlineBonus({ satisfaction: 0.95 })).toBeCloseTo(Math.SQRT2);
    expect(onlineBonus({ satisfaction: 0.975 })).toBeCloseTo(2);
    expect(onlineBonus({ satisfaction: 0.999 })).toBe(2);
    expect(onlineBonus({ satisfaction: 0.5 })).toBe(1);
  });

  it('is the satisfaction of the office that finished Era 5', () => {
    const state = createInitialState(0, 'rede');
    state.levels = { ...REDE_DEBUG.end };
    const stats = redeLogic.computeStats(state, {});
    redeLogic.updateProgress(state, stats);
    expect(hasFlag(state, REDE_FLAGS.complete)).toBe(true);
    expect(redeLogic.transition!.isReady(state, stats)).toBe(true);
    expect(redeLogic.transition!.result(state, stats)).toEqual({ satisfaction: stats.satisfaction });
    expect(readOnline({ rede: redeLogic.transition!.result(state, stats) })).toEqual({ satisfaction: stats.satisfaction });
  });
});

describe('the campus from the deploy', () => {
  it('reads nothing before Era 6 ends, and then counts as the minimum', () => {
    expect(readDeploy({})).toBeNull();
    expect(deployBonus(null)).toBe(1);
  });

  it('makes the campus faster by the datacenter’s speedup over the 2.048 it needed', () => {
    expect(deployBonus({ speedup: 2_048 })).toBeCloseTo(1);
    expect(deployBonus({ speedup: 3_072 })).toBeCloseTo(1.5);
    expect(deployBonus({ speedup: 1_000 })).toBe(1);
  });

  it('is the speedup of the datacenter that finished Era 6', () => {
    const state = createInitialState(0, 'datacenter');
    state.levels = { ...DATACENTER_DEBUG.end };
    const stats = datacenterLogic.computeStats(state, {});
    datacenterLogic.updateProgress(state, stats);
    expect(hasFlag(state, DATACENTER_FLAGS.complete)).toBe(true);
    expect(datacenterLogic.transition!.isReady(state, stats)).toBe(true);
    expect(datacenterLogic.transition!.result(state, stats)).toEqual({ speedup: stats.speedup });
    expect(readDeploy({ datacenter: { speedup: stats.speedup } })).toEqual({ speedup: stats.speedup });
    expect(deployBonus(readDeploy({ datacenter: { speedup: stats.speedup } }))).toBeGreaterThanOrEqual(1);
  });
});
