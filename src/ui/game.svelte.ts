// The bridge between the pure core and Svelte. Holds the GameState in a
// reactive `$state`, runs the fixed-step logic loop, saves to localStorage
// and credits the time away (closed game or hidden tab).
import { AUTOSAVE_SECONDS, OFFLINE_REPORT_MIN_SECONDS, TICK_SECONDS } from '../core/constants';
import { ZERO, type Decimal } from '../core/decimal';
import { buyUpgrade, canAdvance, click, clickGain, computeStats, isManual, listUpgrades, nextUpgrade, type BuyResult } from '../core/engine';
import { FixedStepLoop } from '../core/loop';
import { exportSave, importSave, loadFromStorage, SAVE_STORAGE_KEY, writeToStorage } from '../core/save';
import { createInitialState, setFlag, type GameState } from '../core/state';
import { LAB_IDS, type LabId } from '../worlds/balance';
import {
  advanceGame, arrive, buyLab, canBuyLab, canDepart, creditOffline, cycleNow, depart, erasOf, normalizeGame, tickGame, type GameOfflineResult,
} from '../worlds/logic';
import type { WorldId } from '../worlds/worlds';

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** localStorage, or null when the browser blocks it (private mode, file://). */
export function browserStorage(): SaveStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Timer functions of the window that drives the loop (main window or the mini window). */
export type TimerHost = {
  setInterval(handler: () => void, timeout: number): number;
  clearInterval(id: number): void;
};

export class Game {
  state: GameState = $state(createInitialState());

  /** The route of the world being played, with its prices and the Laboratory's bonuses. */
  eras = $derived(erasOf(this.state.planet));
  /** The current era's numbers. Recomputed only when what the formula reads (levels, era) changes. */
  stats = $derived(computeStats(this.state, this.eras));
  upgrades = $derived(listUpgrades(this.state, this.eras));
  next = $derived(nextUpgrade(this.state, this.eras));
  /** No automatic production yet: the player does it by hand ("tu é o clock"). */
  manual = $derived(isManual(this.state, this.eras));
  /** What the next click on the era's manual action is worth. */
  clickValue = $derived(clickGain(this.state, this.eras));
  /** The bottleneck is reached and the next era is built: the transition can happen. */
  advanceReady = $derived(canAdvance(this.state, this.eras));
  /** The last era of this world is complete: the ship can leave. */
  departReady = $derived(canDepart(this.state));
  /** What the counter really grows by: the production, times the day or the night of this world. */
  production = $derived(this.stats.production.mul(cycleNow(this.state.planet, this.state.planetSeconds).factor));
  /** The map of the worlds has something to show. */
  worldsOpen = $derived(this.departReady || Object.keys(this.state.colonies).length > 0);
  /** Laboratory items the Patentes can buy now. */
  labBuyable = $derived(LAB_IDS.filter((id) => canBuyLab(this.state, id)).length);
  /** Clicks in this session (not saved): drives the click animations. */
  clicks = $state(0);

  /** Set when the player comes back after a while: the printed report. */
  offlineReport: GameOfflineResult | null = $state(null);
  /** Epoch ms of the last successful save (0 = never). */
  lastSavedAt = $state(0);

  /** While the mini window is open the game keeps running with the tab hidden. */
  keepRunningWhenHidden = false;

  /** Test panel only (?debug): how many seconds of play each real second is worth. */
  timeScale = $state(1);

  private loop = new FixedStepLoop((dt) => tickGame(this.state, dt), TICK_SECONDS);
  private host: TimerHost | null = null;
  private timer: number | null = null;
  private saveTimer: ReturnType<typeof setInterval> | null = null;
  private lastTime = 0;
  private pausedAt: number | null = null;

  constructor(
    private readonly storage: SaveStorage | null = null,
    now: number = Date.now(),
  ) {
    let savedAt: number | null = null;
    if (storage) {
      try {
        const loaded = loadFromStorage(storage, now);
        if (loaded) {
          this.state = loaded.state;
          savedAt = loaded.savedAt;
        }
      } catch {
        // A damaged or newer save is kept aside instead of being overwritten.
        const raw = storage.getItem(SAVE_STORAGE_KEY);
        if (raw !== null) storage.setItem(`${SAVE_STORAGE_KEY}:backup-${now}`, raw);
      }
    }
    normalizeGame(this.state);
    if (savedAt !== null) this.creditAway((now - savedAt) / 1000);
  }

  // ------------------------------------------------------------ the loop

  /** Starts the 10 ticks/s logic loop on `host` (rendering runs separately). */
  start(host: TimerHost = window): void {
    this.stopTimers();
    this.host = host;
    this.pausedAt = null;
    this.lastTime = performance.now();
    this.loop.reset();
    this.timer = host.setInterval(() => this.step(), TICK_SECONDS * 1000);
    this.saveTimer = setInterval(() => this.save(), AUTOSAVE_SECONDS * 1000);
  }

  /** Stops the loop and saves (page closing). */
  stop(): void {
    this.stopTimers();
    this.save();
  }

  private stopTimers(): void {
    if (this.timer !== null) this.host?.clearInterval(this.timer);
    if (this.saveTimer !== null) clearInterval(this.saveTimer);
    this.timer = null;
    this.saveTimer = null;
  }

  private step(): void {
    const now = performance.now();
    const { overflowSeconds } = this.loop.advance(((now - this.lastTime) / 1000) * this.timeScale);
    this.lastTime = now;
    // The computer slept or the browser froze the page: that time counts as away.
    // (Not while the test panel speeds time up: that overflow is the speed-up itself.)
    if (overflowSeconds > 0 && this.timeScale === 1) this.creditAway(overflowSeconds);
  }

  /** The tab was hidden: save and pause (unless the mini window is showing the game). */
  pause(now: number = Date.now()): void {
    this.save(now);
    if (this.keepRunningWhenHidden || this.pausedAt !== null) return;
    this.stopTimers();
    this.pausedAt = now;
  }

  /** The tab is visible again: credit the time away and restart. */
  resume(now: number = Date.now()): void {
    if (this.pausedAt === null) return;
    const away = (now - this.pausedAt) / 1000;
    this.start(this.host ?? window);
    this.creditAway(away);
  }

  /** Offline production (capped by the No-break) and the colonies' Patentes; a report when it was long enough to matter. */
  creditAway(seconds: number): void {
    if (!(seconds > 1)) return;
    const result = creditOffline(this.state, seconds);
    if (seconds < OFFLINE_REPORT_MIN_SECONDS || (!result.gained.gt(0) && result.patents < 1)) return;
    // Several absences before the player reads the report add up.
    const previous = this.offlineReport;
    this.offlineReport = previous
      ? {
          awaySeconds: previous.awaySeconds + result.awaySeconds,
          creditedSeconds: previous.creditedSeconds + result.creditedSeconds,
          capSeconds: result.capSeconds,
          capped: previous.capped || result.capped,
          gained: previous.gained.add(result.gained),
          patents: previous.patents + result.patents,
        }
      : result;
  }

  dismissReport(): void {
    this.offlineReport = null;
  }

  // ------------------------------------------------------------ saving

  save(now: number = Date.now()): void {
    if (!this.storage) return;
    try {
      writeToStorage(this.storage, this.state, now);
      this.lastSavedAt = now;
    } catch (error) {
      // Storage full or blocked: keep playing, try again at the next autosave.
      console.warn('Idle Pipeline: could not save', error);
    }
  }

  exportSave(): string {
    return exportSave(this.state);
  }

  /** Throws SaveError when the text is not a valid save. */
  importSave(text: string): void {
    this.replaceState(importSave(text).state);
  }

  /** Erases everything and starts over. */
  reset(): void {
    this.storage?.removeItem(SAVE_STORAGE_KEY);
    this.clicks = 0;
    this.offlineReport = null;
    this.replaceState(createInitialState());
  }

  private replaceState(state: GameState): void {
    this.state = state;
    normalizeGame(this.state);
    this.loop.reset();
    this.save();
  }

  // ------------------------------------------------------------ actions

  click(): Decimal {
    this.clicks += 1;
    return click(this.state, this.eras);
  }

  buy(id: string): BuyResult {
    return buyUpgrade(this.state, this.eras, id);
  }

  /** Moves to the next era (one way) and saves. Returns false when it is not allowed yet. */
  advance(): boolean {
    if (!advanceGame(this.state)) return false;
    this.clicks = 0;
    this.loop.reset();
    this.save();
    return true;
  }

  /** Leaves for another world (one way) and saves. This one becomes a colony. */
  depart(to: WorldId): boolean {
    if (!depart(this.state, to)) return false;
    this.clicks = 0;
    this.offlineReport = null;
    this.loop.reset();
    this.save();
    return true;
  }

  buyLab(id: LabId): boolean {
    if (!buyLab(this.state, id)) return false;
    this.save();
    return true;
  }

  setAutoBuy(on: boolean): void {
    this.state.settings.autoBuy = on;
    this.save();
  }

  /** Debug only (?debug): start a world from zero, without the departure. */
  jumpToWorld(id: WorldId): void {
    arrive(this.state, id);
    this.clicks = 0;
    this.loop.reset();
    this.save();
  }

  /**
   * Debug only (?debug): play another era right away, in either direction,
   * with an empty balance. The pieces of earlier eras stay as they are (a
   * missing one counts as the minimum); levels bought in each era are kept.
   */
  jumpToEra(eraId: string): void {
    if (this.state.era === eraId || !this.eras.some((era) => era.id === eraId)) return;
    this.state.era = eraId;
    this.state.balance = ZERO;
    this.state.eraTotal = ZERO;
    this.clicks = 0;
    this.loop.reset();
    this.save();
  }

  setReduceMotion(on: boolean): void {
    this.state.settings.reduceMotion = on;
    this.save();
  }

  /** Marks a one-time screen as seen ("orbita.departSeen"). */
  acknowledge(flag: string): void {
    setFlag(this.state, flag);
    this.save();
  }
}
