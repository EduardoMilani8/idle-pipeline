// The bridge between the pure core and Svelte. Holds the GameState in a
// reactive `$state`, runs the fixed-step logic loop and exposes derived
// values (stats, upgrade list) that the components read.
import { TICK_SECONDS } from '../core/constants';
import {
  buyUpgrade,
  clickClock,
  clickGain,
  computeStats,
  isManualClock,
  listUpgrades,
  normalizeLevels,
  tick,
  updateProgress,
  type BuyResult,
} from '../core/engine';
import type { Decimal } from '../core/decimal';
import { FixedStepLoop } from '../core/loop';
import { createInitialState, setFlag, type GameState } from '../core/state';
import { PHASE_LOGICS } from '../phases/logic-registry';

export class Game {
  state: GameState = $state(createInitialState());

  /** Recomputed only when what the formula reads (levels) changes. */
  stats = $derived(computeStats(this.state, PHASE_LOGICS));
  upgrades = $derived(listUpgrades(this.state, PHASE_LOGICS));
  manualClock = $derived(isManualClock(this.state, PHASE_LOGICS));
  /** What the next click on the crystal is worth. */
  clickValue = $derived(clickGain(this.state, PHASE_LOGICS));
  /** Clicks in this session (not saved): drives the click animations. */
  clicks = $state(0);

  private loop = new FixedStepLoop((dt) => tick(this.state, PHASE_LOGICS, dt), TICK_SECONDS);
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTime = 0;

  constructor(initial?: GameState) {
    if (initial) this.state = initial;
    normalizeLevels(this.state, PHASE_LOGICS);
    updateProgress(this.state, PHASE_LOGICS);
  }

  /** Starts the 10 ticks/s logic loop (rendering runs separately). */
  start(): void {
    if (this.timer) return;
    this.lastTime = performance.now();
    this.timer = setInterval(() => {
      const now = performance.now();
      this.loop.advance((now - this.lastTime) / 1000);
      this.lastTime = now;
    }, TICK_SECONDS * 1000);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  click(): Decimal {
    this.clicks += 1;
    return clickClock(this.state, PHASE_LOGICS);
  }

  /** Marks a one-time screen as seen ("cpu.comingSoonSeen"). */
  acknowledge(flag: string): void {
    setFlag(this.state, flag);
  }

  buy(id: string): BuyResult {
    return buyUpgrade(this.state, PHASE_LOGICS, id);
  }
}
