// Pacing simulator: plays one era with no UI, using the same core as the game.
//
// Strategy: always buy the upgrade that gives the most extra production per
// unit of currency, waiting until it is affordable. Pieces the era *requires*
// to move on (purity, wafer diameter…) do not always raise production, so the
// simulator also chases them: when one of them is affordable before the
// greedy target, it buys it first, like a player going for the goal. Before
// the era's first automation, the player clicks at a fixed rate.
//
// The simulation is event-based: production is constant between purchases,
// so it jumps straight to the moment the next purchase becomes affordable.
import { CLICK_GAIN } from '../core/constants';
import { D, type Decimal } from '../core/decimal';
import { buyUpgrade, computeStats, isManual, listUpgrades, updateProgress, type UpgradeStatus } from '../core/engine';
import type { AnyEraLogic, EraResults, EraStats } from '../core/era';
import { createInitialState, type GameState } from '../core/state';

export interface PacingGoals {
  firstPurchaseMaxSeconds: number;
  maxWaitSeconds: number;
  /** Target for the whole era, with an accepted range. */
  targetSeconds: number;
  minSeconds: number;
  maxSeconds: number;
}

/** How the simulator plays one era. */
export interface EraSimSetup {
  id: string;
  /** Shown in the report: "Era 0 · Matéria-prima". */
  label: string;
  /** The era's rules (built from a balance table, so a tuner can pass variants). */
  logic: AnyEraLogic;
  goals: PacingGoals;
  /** The era is over for the simulator (transition ready, or content complete). */
  isDone(state: GameState, stats: EraStats): boolean;
  /** What the player must buy next to reach the goal, even if it does not raise production now. */
  goalUpgrades?(state: GameState): string[];
  /** Moments worth reporting ("?" card): label → reached. */
  milestones?: Record<string, (state: GameState) => boolean>;
  /**
   * What the greedy strategy maximizes per unit of currency. Defaults to the
   * production. An era with a bottleneck (min of stations) gives a smooth
   * version, so upgrading one of two tied stations still counts as progress.
   */
  score?(stats: EraStats): number;
  /** Extra column of the report table. */
  detail?(stats: EraStats): string;
  /**
   * Also weigh buying two pieces together, for eras where two pieces only pay
   * off as a pair (the operating system lets more programs run, the RAM lets
   * them fit). Off by default: the tuned eras were balanced without it.
   */
  lookaheadPairs?: boolean;
  /**
   * Pieces from the earlier eras. By default none, the slowest case; an era
   * whose piece weighs a lot starts with the one players really bring.
   */
  results?: EraResults;
  /** How the era's currency reads ("1,25 M", "3,4 kg"). */
  formatAmount(value: Decimal): string;
}

export interface PurchaseRow {
  index: number;
  /** Seconds since the start when this purchase happened. */
  time: number;
  /** Seconds waited since the previous purchase. */
  wait: number;
  upgradeId: string;
  level: number;
  cost: Decimal;
  productionAfter: Decimal;
  detail: string;
}

export interface PacingResult {
  rows: PurchaseRow[];
  firstPurchaseSeconds: number;
  maxWaitSeconds: number;
  /** When each milestone was first reached. */
  milestones: Record<string, number | null>;
  /** When the era was done, or null if it never was. */
  doneSeconds: number | null;
  finalState: GameState;
}

export interface PacingOptions {
  /** Clicks per second on the era's manual action before its first automation. */
  clicksPerSecond?: number;
  /** Safety stop, in simulated seconds. */
  maxSeconds?: number;
}

function scoreOf(setup: EraSimSetup, stats: EraStats): number {
  return setup.score ? setup.score(stats) : stats.production.toNumber();
}

/** How much buying `status` would raise the score right now (can be negative). */
function scoreGain(state: GameState, setup: EraSimSetup, eras: readonly AnyEraLogic[], status: UpgradeStatus, current: number): number {
  const trial: GameState = { ...state, levels: { ...state.levels, [status.def.id]: status.level + 1 } };
  return scoreOf(setup, computeStats(trial, eras)) - current;
}

/** Seconds until `cost` is affordable at `rate`. */
function secondsUntil(state: GameState, cost: Decimal, rate: Decimal): number {
  const missing = cost.sub(state.balance);
  if (missing.lte(0)) return 0;
  return rate.gt(0) ? missing.div(rate).toNumber() : Infinity;
}

function chooseNext(state: GameState, setup: EraSimSetup, eras: readonly AnyEraLogic[]): UpgradeStatus | null {
  const buyable = listUpgrades(state, eras).filter((u) => u.revealed && u.available && !u.maxed);
  if (buyable.length === 0) return null;

  // Before the first automation, the only sensible move is the cheapest piece.
  if (isManual(state, eras)) return buyable.reduce((a, b) => (b.cost.lt(a.cost) ? b : a));

  const stats = computeStats(state, eras);
  const rate = stats.production;
  const current = scoreOf(setup, stats);

  let greedy: UpgradeStatus | null = null;
  let bestRatio = 0;
  for (const candidate of buyable) {
    const ratio = scoreGain(state, setup, eras, candidate, current) / candidate.cost.toNumber();
    if (ratio > bestRatio) {
      bestRatio = ratio;
      greedy = candidate;
    }
  }

  // Two pieces that only pay off together: weigh the pair, buy the cheaper one first.
  if (setup.lookaheadPairs) {
    for (let i = 0; i < buyable.length; i++) {
      for (let j = i + 1; j < buyable.length; j++) {
        const [a, b] = [buyable[i], buyable[j]];
        const trial: GameState = { ...state, levels: { ...state.levels, [a.def.id]: a.level + 1, [b.def.id]: b.level + 1 } };
        const ratio = (scoreOf(setup, computeStats(trial, eras)) - current) / a.cost.add(b.cost).toNumber();
        if (ratio > bestRatio) {
          bestRatio = ratio;
          greedy = a.cost.lte(b.cost) ? a : b;
        }
      }
    }
  }

  const goalIds = new Set(setup.goalUpgrades?.(state) ?? []);
  const goals = buyable.filter((u) => goalIds.has(u.def.id));
  const soonestGoal = goals.length
    ? goals.reduce((a, b) => (secondsUntil(state, b.cost, rate) < secondsUntil(state, a.cost, rate) ? b : a))
    : null;

  if (!greedy) return soonestGoal;
  if (soonestGoal && secondsUntil(state, soonestGoal.cost, rate) <= secondsUntil(state, greedy.cost, rate)) {
    return soonestGoal;
  }
  return greedy;
}

export function simulateEra(setup: EraSimSetup, options: PacingOptions = {}): PacingResult {
  const clicksPerSecond = options.clicksPerSecond ?? 4;
  const maxSeconds = options.maxSeconds ?? 4 * 60 * 60;
  const eras = [setup.logic];

  const state = createInitialState(0, setup.id);
  state.results = { ...setup.results };
  // What a click gives by hand: 1 by default, a whole word in the memory era.
  const clickRate = D(clicksPerSecond * (setup.logic.clickBase?.(state, state.results) ?? CLICK_GAIN));
  updateProgress(state, eras);

  const rows: PurchaseRow[] = [];
  const milestones: Record<string, number | null> = Object.fromEntries(
    Object.keys(setup.milestones ?? {}).map((label) => [label, null]),
  );
  let time = 0;
  let lastPurchase = 0;
  let doneSeconds: number | null = null;

  while (time < maxSeconds) {
    const next = chooseNext(state, setup, eras);
    if (!next) break;

    // Wait until the chosen upgrade is affordable.
    const rate = isManual(state, eras) ? clickRate : computeStats(state, eras).production;
    const wait = secondsUntil(state, next.cost, rate);
    if (!Number.isFinite(wait)) break;
    if (wait > 0) {
      time += wait;
      state.balance = state.balance.add(rate.mul(wait));
      // Float error can leave us a hair short of the price.
      if (state.balance.lt(next.cost)) state.balance = next.cost;
    }

    const result = buyUpgrade(state, eras, next.def.id);
    if (result !== 'bought') throw new Error(`Simulator could not buy ${next.def.id}: ${result}`);

    const stats = computeStats(state, eras);
    rows.push({
      index: rows.length + 1,
      time,
      wait: time - lastPurchase,
      upgradeId: next.def.id,
      level: next.level + 1,
      cost: next.cost,
      productionAfter: stats.production,
      detail: setup.detail?.(stats) ?? '',
    });
    lastPurchase = time;

    for (const [label, reached] of Object.entries(setup.milestones ?? {})) {
      if (milestones[label] === null && reached(state)) milestones[label] = time;
    }
    if (setup.isDone(state, stats)) {
      doneSeconds = time;
      break;
    }
  }

  return {
    rows,
    firstPurchaseSeconds: rows[0]?.time ?? Infinity,
    maxWaitSeconds: rows.reduce((max, row) => Math.max(max, row.wait), 0),
    milestones,
    doneSeconds,
    finalState: state,
  };
}

export interface GoalCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export function checkGoals(result: PacingResult, goals: PacingGoals): GoalCheck[] {
  const total = result.doneSeconds;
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
      label: 'era length',
      ok: total !== null && total >= goals.minSeconds && total <= goals.maxSeconds,
      detail:
        total === null
          ? 'never completed'
          : `${(total / 60).toFixed(1)} min (goal ${goals.minSeconds / 60}–${goals.maxSeconds / 60} min)`,
    },
  ];
}
