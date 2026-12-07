import { describe, expect, it } from 'vitest';
import { OFFLINE_CAP_SECONDS } from '../core/constants';
import { D } from '../core/decimal';
import { computeStats } from '../core/engine';
import { SAVE_STORAGE_KEY, serialize } from '../core/save';
import { createInitialState } from '../core/state';
import { PHASE_LOGICS } from '../phases/logic-registry';
import { CPU } from '../phases/phase1-cpu/logic';
import { Game, type SaveStorage } from './game.svelte';

function memoryStorage(initial: Record<string, string> = {}): SaveStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** A save written at `savedAt` with the oscillator and some clock. */
function savedGame(savedAt: number) {
  const state = createInitialState(0);
  state.levels = { [CPU.oscillator]: 1, [CPU.clock]: 10 };
  state.instructions = D(100);
  const ips = computeStats(state, PHASE_LOGICS).ips.toNumber();
  return { storage: memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, savedAt) }), ips };
}

const HOUR = 3600 * 1000;

describe('Game: loading and time away', () => {
  it('starts a new game when there is no save', () => {
    const game = new Game(memoryStorage(), 0);
    expect(game.state.instructions.toNumber()).toBe(0);
    expect(game.offlineReport).toBeNull();
  });

  it('credits the time away at full production, capped at 2 h, with a report', () => {
    const { storage, ips } = savedGame(0);
    const game = new Game(storage, 3 * HOUR);
    expect(game.offlineReport?.capped).toBe(true);
    expect(game.offlineReport?.awaySeconds).toBe(3 * 3600);
    expect(game.state.instructions.toNumber()).toBeCloseTo(100 + ips * OFFLINE_CAP_SECONDS, 0);
  });

  it('credits short absences silently (no report under a minute)', () => {
    const { storage, ips } = savedGame(0);
    const game = new Game(storage, 30_000);
    expect(game.offlineReport).toBeNull();
    expect(game.state.instructions.toNumber()).toBeCloseTo(100 + ips * 30, 3);
  });

  it('keeps a damaged save aside instead of overwriting it', () => {
    const storage = memoryStorage({ [SAVE_STORAGE_KEY]: '{not json' });
    const game = new Game(storage, 42);
    expect(game.state.levels).toEqual({});
    expect(storage.data.get(`${SAVE_STORAGE_KEY}:backup-42`)).toBe('{not json');
  });
});

describe('Game: hidden tab', () => {
  const fakeHost = { setInterval: () => 1, clearInterval: () => {} };

  it('pauses while hidden and credits the time on return', () => {
    const { storage, ips } = savedGame(0);
    const game = new Game(storage, 0);
    game.start(fakeHost);
    const before = game.state.instructions.toNumber();
    game.pause(1_000);
    game.resume(1_000 + 10 * 60 * 1000);
    expect(game.offlineReport?.awaySeconds).toBe(600);
    expect(game.state.instructions.toNumber()).toBeCloseTo(before + ips * 600, 0);
    game.stop();
  });

  it('keeps running while the mini window is open', () => {
    const { storage } = savedGame(0);
    const game = new Game(storage, 0);
    game.start(fakeHost);
    game.keepRunningWhenHidden = true;
    game.pause(1_000);
    game.resume(1_000 + 10 * 60 * 1000);
    expect(game.offlineReport).toBeNull();
    game.stop();
  });

  it('saves when the tab is hidden', () => {
    const storage = memoryStorage();
    const game = new Game(storage, 0);
    game.pause(5_000);
    expect(JSON.parse(storage.data.get(SAVE_STORAGE_KEY)!).savedAt).toBe(5_000);
    expect(game.lastSavedAt).toBe(5_000);
  });
});

describe('Game: settings actions', () => {
  it('exports and imports the save', () => {
    const { storage } = savedGame(0);
    const text = new Game(storage, 0).exportSave();
    const other = new Game(memoryStorage(), 0);
    other.importSave(text);
    expect(other.state.levels[CPU.clock]).toBe(10);
  });

  it('erases everything on reset', () => {
    const { storage } = savedGame(0);
    const game = new Game(storage, 0);
    game.reset();
    expect(game.state.levels).toEqual({});
    expect(game.state.instructions.toNumber()).toBe(0);
    expect(JSON.parse(storage.data.get(SAVE_STORAGE_KEY)!).levels).toEqual({});
  });

  it('remembers "reduce animations"', () => {
    const storage = memoryStorage();
    new Game(storage, 0).setReduceMotion(true);
    expect(new Game(storage, 1).state.settings.reduceMotion).toBe(true);
  });
});
