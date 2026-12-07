// Pacing simulator: plays Phase 1 with no UI, using the same core as the game.
//
// Strategy (from the design doc): always buy the upgrade that gives the most
// extra IPS per instruction spent, waiting until it is affordable. Before the
// oscillator, the player clicks the clock at a fixed rate.
//
// The simulation is event-based: production is constant between purchases, so
// it jumps straight to the moment the next purchase becomes affordable.
import { CLICK_GAIN } from '../core/constants';
import { D, type Decimal } from '../core/decimal';
import {
  buyUpgrade,
  computeStats,
  isManualClock,
  listUpgrades,
  updateProgress,
  type UpgradeStatus,
} from '../core/engine';
import type { PhaseLogic } from '../core/phase';
import { createInitialState, hasFlag, type GameState } from '../core/state';
import { PHASE1_BALANCE, type Phase1Balance } from '../phases/phase1-cpu/balance';
import { CPU_FLAGS, createPhase1Logic } from '../phases/phase1-cpu/logic';

export interface PacingGoals {
  firstPurchaseMaxSeconds: number;
  maxWaitSeconds: number;
  /** Target for the whole phase, with an accepted range. */
  phaseTargetSeconds: number;
  phaseMinSeconds: number;
  phaseMaxSeconds: number;
}

export const PACING_GOALS: PacingGoals = {
  firstPurchaseMaxSeconds: 10,
  maxWaitSeconds: 90,
  phaseTargetSeconds: 20 * 60,
  phaseMinSeconds: 17 * 60,
  phaseMaxSeconds: 23 * 60,
};

export interface PurchaseRow {
  index: number;
  /** Seconds since the start when this purchase happened. */
  time: number;
  /** Seconds waited since the previous purchase. */
  wait: number;
  upgradeId: string;
  level: number;
  cost: Decimal;
  ipsAfter: Decimal;
  clockHzAfter: number;
  efficiencyAfter: number;
}

export interface PacingResult {
  rows: PurchaseRow[];
  firstPurchaseSeconds: number;
  maxWaitSeconds: number;
  /** When the "?" card appeared (efficiency < 60%), or null. */
  teaserSeconds: number | null;
  /** When Phase 1 completed (efficiency < 40%), or null if it never did. */
  completeSeconds: number | null;
  finalState: GameState;
}

export interface PacingOptions {
  balance?: Phase1Balance;
  /** Clicks per second on the clock crystal before the oscillator. */
  clicksPerSecond?: number;
  /** Safety stop, in simulated seconds. */
  maxSeconds?: number;
}

/** Extra IPS that buying `status` would give right now. */
function ipsGain(state: GameState, phases: readonly PhaseLogic[], status: UpgradeStatus, current: Decimal): Decimal {
  const trial: GameState = { ...state, levels: { ...state.levels, [status.def.id]: status.level + 1 } };
  return computeStats(trial, phases).ips.sub(current);
}

function chooseNext(state: GameState, phases: readonly PhaseLogic[]): UpgradeStatus | null {
  const candidates = listUpgrades(state, phases).filter((u) => u.revealed && u.available && !u.maxed);
  if (candidates.length === 0) return null;

  const current = computeStats(state, phases).ips;
  let best: UpgradeStatus | null = null;
  let bestRatio = -Infinity;
  for (const candidate of candidates) {
    // Before any production the only meaningful move is the cheapest item.
    const ratio = current.eq(0)
      ? -candidate.cost.toNumber()
      : ipsGain(state, phases, candidate, current).div(candidate.cost).toNumber();
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = candidate;
    }
  }
  return bestRatio > 0 || current.eq(0) ? best : null;
}

export function simulatePhase1(options: PacingOptions = {}): PacingResult {
  const balance = options.balance ?? PHASE1_BALANCE;
  const clicksPerSecond = options.clicksPerSecond ?? 4;
  const maxSeconds = options.maxSeconds ?? 4 * 60 * 60;
  const phases = [createPhase1Logic(balance)];

  const state = createInitialState(0);
  updateProgress(state, phases);

  const rows: PurchaseRow[] = [];
  let time = 0;
  let lastPurchase = 0;
  let teaserSeconds: number | null = null;
  let completeSeconds: number | null = null;

  while (time < maxSeconds) {
    const next = chooseNext(state, phases);
    if (!next) break;

    // Wait until the chosen upgrade is affordable.
    const missing = next.cost.sub(state.instructions);
    if (missing.gt(0)) {
      const manual = isManualClock(state, phases);
      const rate = manual ? D(clicksPerSecond * CLICK_GAIN) : computeStats(state, phases).ips;
      if (rate.lte(0)) break;
      const wait = missing.div(rate).toNumber();
      time += wait;
      state.instructions = state.instructions.add(rate.mul(wait));
      // Float error can leave us a hair short of the price.
      if (state.instructions.lt(next.cost)) state.instructions = next.cost;
    }

    const result = buyUpgrade(state, phases, next.def.id);
    if (result !== 'bought') throw new Error(`Simulator could not buy ${next.def.id}: ${result}`);

    const stats = computeStats(state, phases);
    rows.push({
      index: rows.length + 1,
      time,
      wait: time - lastPurchase,
      upgradeId: next.def.id,
      level: next.level + 1,
      cost: next.cost,
      ipsAfter: stats.ips,
      clockHzAfter: stats.clockHz,
      efficiencyAfter: stats.memEfficiency,
    });
    lastPurchase = time;

    if (teaserSeconds === null && hasFlag(state, CPU_FLAGS.cacheTeaser)) teaserSeconds = time;
    if (hasFlag(state, CPU_FLAGS.complete)) {
      completeSeconds = time;
      break;
    }
  }

  return {
    rows,
    firstPurchaseSeconds: rows[0]?.time ?? Infinity,
    maxWaitSeconds: rows.reduce((max, row) => Math.max(max, row.wait), 0),
    teaserSeconds,
    completeSeconds,
    finalState: state,
  };
}

export interface GoalCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export function checkGoals(result: PacingResult, goals: PacingGoals = PACING_GOALS): GoalCheck[] {
  const total = result.completeSeconds;
  return [
    {
      label: 'first purchase',
      ok: result.firstPurchaseSeconds < goals.firstPurchaseMaxSeconds,
      detail: `${result.firstPurchaseSeconds.toFixed(1)} s (goal < ${goals.firstPurchaseMaxSeconds} s)`,
    },
    {
      label: 'longest wait',
      ok: result.maxWaitSeconds <= goals.maxWaitSeconds,
      detail: `${result.maxWaitSeconds.toFixed(1)} s (goal ≤ ${goals.maxWaitSeconds} s)`,
    },
    {
      label: 'phase 1 length',
      ok: total !== null && total >= goals.phaseMinSeconds && total <= goals.phaseMaxSeconds,
      detail:
        total === null
          ? 'never completed'
          : `${(total / 60).toFixed(1)} min (goal ~${goals.phaseTargetSeconds / 60} min)`,
    },
  ];
}
