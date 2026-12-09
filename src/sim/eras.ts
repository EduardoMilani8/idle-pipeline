// How the simulator plays each era, in route order. To tune an era, edit its
// balance.ts and run `npm run sim`.
import { formatHz, formatMass, formatNumber, formatPercent } from '../core/format';
import { getLevel, hasFlag } from '../core/state';
import { CPU_BALANCE, type CpuBalance } from '../eras/cpu/balance';
import { CPU_FLAGS, createCpuLogic } from '../eras/cpu/logic';
import type { CpuStats } from '../eras/cpu/stats';
import { MATERIA_BALANCE, type MateriaBalance } from '../eras/materia/balance';
import { createMateriaLogic, firstWaferReady, MATERIA } from '../eras/materia/logic';
import type { MateriaStats } from '../eras/materia/stats';
import type { EraSimSetup, PacingGoals } from './pacing';

/** 15 to 20 minutes per era (docs/design/ROTA.md), adjusted while playing. */
const ERA_GOALS: PacingGoals = {
  firstPurchaseMaxSeconds: 10,
  maxWaitSeconds: 90,
  targetSeconds: 17.5 * 60,
  minSeconds: 15 * 60,
  maxSeconds: 20 * 60,
};

export function materiaSetup(balance: MateriaBalance = MATERIA_BALANCE): EraSimSetup {
  return {
    id: 'materia',
    label: 'Era 0 · Matéria-prima',
    logic: createMateriaLogic(balance),
    goals: ERA_GOALS,
    isDone: (state) => firstWaferReady(state, balance),
    // Chase the requirement: purity, then the diameter (or the crystal puller it needs).
    goalUpgrades(state) {
      const goals: string[] = [];
      if (getLevel(state, MATERIA.purity) < balance.purity.requiredLevel) goals.push(MATERIA.purity);
      const diameter = getLevel(state, MATERIA.diameter);
      if (diameter < balance.diameter.requiredLevel) {
        const crystalNeeded = balance.diameter.crystalLevelNeeded[diameter];
        goals.push(getLevel(state, MATERIA.station('cristal')) >= crystalNeeded ? MATERIA.diameter : MATERIA.station('cristal'));
      }
      return goals;
    },
    // A smooth minimum of the stations (power mean with p = −8): close to the
    // bottleneck, but it also rises when a station tied with it improves.
    score(stats) {
      const s = stats as MateriaStats;
      if (s.manual) return 0;
      const capacities = Object.values(s.capacities);
      const softMin = (capacities.reduce((sum, c) => sum + c ** -8, 0) / capacities.length) ** (-1 / 8);
      return softMin * s.yield;
    },
    detail(stats) {
      const s = stats as MateriaStats;
      return `gargalo ${s.bottleneck.padEnd(11)} ${s.nines}N ${s.waferMm} mm  aprov. ${formatPercent(s.yield)}`;
    },
    formatAmount: (value) => formatMass(value),
  };
}

/**
 * The processor era. Its own goal stays at ~20 min (it was tuned in v0.1 and
 * the route's 15–20 min is a starting point, adjusted while playing).
 */
export function cpuSetup(balance: CpuBalance = CPU_BALANCE): EraSimSetup {
  return {
    id: 'cpu',
    label: 'Era 2 · Processador',
    logic: createCpuLogic(balance),
    goals: { firstPurchaseMaxSeconds: 10, maxWaitSeconds: 90, targetSeconds: 20 * 60, minSeconds: 17 * 60, maxSeconds: 23 * 60 },
    isDone: (state) => hasFlag(state, CPU_FLAGS.complete),
    milestones: { 'card "?" (Cache)': (state) => hasFlag(state, CPU_FLAGS.cacheTeaser) },
    detail(stats) {
      const s = stats as CpuStats;
      return `${formatHz(s.clockHz).padStart(9)}  eficiência ${formatPercent(s.memEfficiency)}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

/** Every simulated era, in route order. */
export const SIM_ERAS = (): EraSimSetup[] => [materiaSetup(), cpuSetup()];
