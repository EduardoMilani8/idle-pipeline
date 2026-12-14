// The transistor era (era 1 of the route): from the first transistor to a
// 4-bit ALU, printed with UV light in the yellow room. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, type GameState } from '../../core/state';
import { readWafer, WAFER } from '../pieces';
import { MASKS, TRANSISTOR_BALANCE, type TransistorBalance } from './balance';
import type { TransistorStats } from './stats';

export const TRANSISTOR_ERA_ID = 'transistor';

export const TRANSISTOR = {
  shutter: 'transistor.obturador',
  lamp: 'transistor.lampada',
  lens: 'transistor.lente',
  cleanroom: 'transistor.sala',
  mask: 'transistor.mascara',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

/** The last mask: the 4-bit ALU. */
export const LAST_MASK = MASKS.length - 1;

// ---------------------------------------------------------------- selectors

export function shutterRunning(state: GameState): boolean {
  return getLevel(state, TRANSISTOR.shutter) > 0;
}

export function featureUm(state: GameState, b: TransistorBalance = TRANSISTOR_BALANCE): number {
  return at(b.lens.featureUm, getLevel(state, TRANSISTOR.lens));
}

/** Share of the circuits with all their transistors working (Poisson). */
export function circuitYield(transistors: number, defectsPerTransistor: number): number {
  return Math.exp(-defectsPerTransistor * transistors);
}

/** Working transistors one copy of a circuit gives, on average. */
export function maskValue(transistors: number, defectsPerTransistor: number): number {
  return transistors * circuitYield(transistors, defectsPerTransistor);
}

/**
 * Defects per transistor: the clean room's, lowered by a purer wafer (each
 * nine above the minimum). A missing wafer counts as the minimum one.
 */
export function defectsPerTransistor(state: GameState, inputs: EraResults, b: TransistorBalance = TRANSISTOR_BALANCE): number {
  const wafer = readWafer(inputs);
  const extraNines = Math.max(0, (wafer?.nines ?? WAFER.baseNines) - WAFER.baseNines);
  return at(b.cleanroom.defectsPerTransistor, getLevel(state, TRANSISTOR.cleanroom)) * b.wafer.defectsPerExtraNine ** extraNines;
}

/** Copies per exposure: × (10 µm ÷ feature)² from the lens, × the wafer's area. */
export function copiesPerExposure(state: GameState, inputs: EraResults, b: TransistorBalance = TRANSISTOR_BALANCE): number {
  const wafer = readWafer(inputs);
  const area = Math.max(1, ((wafer?.waferMm ?? WAFER.baseMm) / WAFER.baseMm) ** 2);
  return (b.lens.featureUm[0] / featureUm(state, b)) ** 2 * area;
}

/** The mask the stepper uses: the one that yields the most among those bought. */
export function bestMask(maskLevel: number, defects: number): number {
  let best = 0;
  for (let i = 1; i <= Math.min(maskLevel, LAST_MASK); i++) {
    if (maskValue(MASKS[i].transistors, defects) > maskValue(MASKS[best].transistors, defects)) best = i;
  }
  return best;
}

/** The move-on requirement: the 4-bit ALU working at least half the time, on the required process. */
export function integratedCircuitReady(state: GameState, inputs: EraResults, b: TransistorBalance = TRANSISTOR_BALANCE): boolean {
  return (
    getLevel(state, TRANSISTOR.mask) >= LAST_MASK &&
    getLevel(state, TRANSISTOR.lens) >= b.lens.requiredLevel &&
    circuitYield(MASKS[LAST_MASK].transistors, defectsPerTransistor(state, inputs, b)) >= b.transition.minYield
  );
}

// ------------------------------------------------------------------- the era

/**
 * Builds the transistor era from a balance table. The game uses
 * TRANSISTOR_BALANCE; the simulator can build variants to tune the pacing.
 */
export function createTransistorLogic(b: TransistorBalance = TRANSISTOR_BALANCE): EraLogic<TransistorStats> {
  const always = () => true;
  const afterShutter = (state: GameState) => shutterRunning(state);

  const upgrades: UpgradeDef[] = [
    {
      id: TRANSISTOR.shutter,
      maxLevel: 1,
      baseCost: b.shutter.baseCost,
      costGrowth: 1,
      isRevealed: always,
      isAvailable: always,
    },
    {
      id: TRANSISTOR.lamp,
      maxLevel: b.lamp.maxLevel,
      baseCost: b.lamp.baseCost,
      costGrowth: b.lamp.costGrowth,
      endless: true,
      isRevealed: afterShutter,
      isAvailable: afterShutter,
    },
    {
      id: TRANSISTOR.mask,
      maxLevel: LAST_MASK,
      baseCost: b.mask.baseCost,
      costGrowth: b.mask.costGrowth,
      isRevealed: afterShutter,
      isAvailable: afterShutter,
    },
    {
      id: TRANSISTOR.cleanroom,
      maxLevel: b.cleanroom.classes.length - 1,
      baseCost: b.cleanroom.baseCost,
      costGrowth: b.cleanroom.costGrowth,
      isRevealed: afterShutter,
      isAvailable: afterShutter,
    },
    {
      id: TRANSISTOR.lens,
      maxLevel: b.lens.featureUm.length - 1,
      baseCost: b.lens.baseCost,
      costGrowth: b.lens.costGrowth,
      isRevealed: afterShutter,
      isAvailable: afterShutter,
    },
  ];

  return {
    id: TRANSISTOR_ERA_ID,
    upgrades,

    computeStats(state: GameState, inputs: EraResults): TransistorStats {
      const running = shutterRunning(state);
      const exposuresPerSecond = running ? b.lamp.baseExposures * b.lamp.growth ** getLevel(state, TRANSISTOR.lamp) : 0;
      const defects = defectsPerTransistor(state, inputs, b);
      const copies = copiesPerExposure(state, inputs, b);
      const mask = bestMask(getLevel(state, TRANSISTOR.mask), defects);
      const maskTransistors = MASKS[mask].transistors;
      const yieldShare = circuitYield(maskTransistors, defects);
      return {
        production: running ? D(exposuresPerSecond * copies * maskTransistors * yieldShare) : ZERO,
        offlineCapSeconds: OFFLINE_CAP_SECONDS,
        manual: !running,
        exposuresPerSecond,
        featureUm: featureUm(state, b),
        copies,
        cleanroomClass: at(b.cleanroom.classes, getLevel(state, TRANSISTOR.cleanroom)),
        defectsPerTransistor: defects,
        mask,
        maskTransistors,
        yield: yieldShare,
      };
    },

    updateProgress(): void {},

    isComplete: (state) => integratedCircuitReady(state, state.results, b),

    transition: {
      isReady: (state, stats) =>
        getLevel(state, TRANSISTOR.mask) >= LAST_MASK &&
        getLevel(state, TRANSISTOR.lens) >= b.lens.requiredLevel &&
        circuitYield(MASKS[LAST_MASK].transistors, stats.defectsPerTransistor) >= b.transition.minYield,
      result: (_state, stats) => ({ featureUm: stats.featureUm }),
    },
  };
}

export const transistorLogic: EraLogic<TransistorStats> = createTransistorLogic();
