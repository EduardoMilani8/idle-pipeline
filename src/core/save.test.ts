import { describe, expect, it } from 'vitest';
import { D } from './decimal';
import {
  SAVE_VERSION,
  SaveError,
  deserialize,
  exportSave,
  importSave,
  loadFromStorage,
  migrateSave,
  serialize,
  writeToStorage,
  type Migration,
} from './save';
import { createInitialState } from './state';

function sampleState() {
  const state = createInitialState(1_000);
  state.instructions = D('1.5e40');
  state.runTotal = D(123_456.75);
  state.levels = { 'cpu.oscillator': 1, 'cpu.clock': 12 };
  state.flags = { 'cpu.registersRevealed': true };
  state.settings.reduceMotion = true;
  state.playTimeSeconds = 321.5;
  return state;
}

describe('save round trip', () => {
  it('restores every field, big numbers included', () => {
    const { state, savedAt } = deserialize(serialize(sampleState(), 5_000));
    expect(savedAt).toBe(5_000);
    expect(state.instructions.eq(D('1.5e40'))).toBe(true);
    expect(state.runTotal.toNumber()).toBeCloseTo(123_456.75);
    expect(state.levels).toEqual({ 'cpu.oscillator': 1, 'cpu.clock': 12 });
    expect(state.flags).toEqual({ 'cpu.registersRevealed': true });
    expect(state.settings.reduceMotion).toBe(true);
    expect(state.playTimeSeconds).toBe(321.5);
    expect(state.createdAt).toBe(1_000);
  });

  it('writes the current version number', () => {
    expect(JSON.parse(serialize(sampleState())).v).toBe(SAVE_VERSION);
  });

  it('round-trips through export/import (base64), tolerating whitespace', () => {
    const exported = exportSave(sampleState(), 7_000);
    expect(exported).toMatch(/^[A-Za-z0-9+/=]+$/);
    const spaced = exported.replace(/(.{20})/g, '$1\n  ');
    const { state, savedAt } = importSave(`  ${spaced}  `);
    expect(savedAt).toBe(7_000);
    expect(state.levels['cpu.clock']).toBe(12);
  });

  it('uses localStorage-like storage', () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => void memory.set(key, value),
    };
    expect(loadFromStorage(storage)).toBeNull();
    writeToStorage(storage, sampleState(), 9_000);
    expect(loadFromStorage(storage)?.state.levels['cpu.clock']).toBe(12);
  });
});

describe('damaged saves', () => {
  it('rejects text that is not a save', () => {
    expect(() => importSave('not a save!')).toThrow(SaveError);
    expect(() => importSave(btoa('{"hello": 1}'))).toThrow(SaveError);
    expect(() => deserialize('{')).toThrow(SaveError);
    expect(() => deserialize('[1, 2]')).toThrow(SaveError);
  });

  it('falls back to defaults for damaged fields instead of crashing', () => {
    const { state } = deserialize(
      JSON.stringify({
        v: SAVE_VERSION,
        instructions: 'banana',
        runTotal: -50,
        levels: { 'cpu.clock': 'x', 'cpu.width': 2.7, 'cpu.pipeline': -1 },
        flags: { a: true, b: 'yes' },
        settings: null,
        playTimeSeconds: 'NaN',
      }),
    );
    expect(state.instructions.toNumber()).toBe(0);
    expect(state.runTotal.toNumber()).toBe(0);
    expect(state.levels).toEqual({ 'cpu.width': 2 });
    expect(state.flags).toEqual({ a: true });
    expect(state.settings.reduceMotion).toBe(false);
    expect(state.playTimeSeconds).toBe(0);
  });
});

describe('migrations', () => {
  // A fake history: v1 stored the balance as "inst", v2 renamed it, v3 added flags.
  const migrations: Record<number, Migration> = {
    1: ({ inst, ...rest }) => ({ ...rest, instructions: inst }),
    2: (save) => ({ ...save, flags: { migrated: true } }),
  };

  it('runs every step in order up to the target version', () => {
    const migrated = migrateSave({ v: 1, inst: '42' }, migrations, 3);
    expect(migrated).toEqual({ v: 3, instructions: '42', flags: { migrated: true } });
  });

  it('leaves a current save untouched', () => {
    expect(migrateSave({ v: 3, instructions: '1' }, migrations, 3)).toEqual({ v: 3, instructions: '1' });
  });

  it('refuses saves from a newer version of the game', () => {
    expect(() => migrateSave({ v: 4 }, migrations, 3)).toThrow(expect.objectContaining({ code: 'newer-version' }));
  });

  it('fails clearly when a migration step is missing', () => {
    expect(() => migrateSave({ v: 0 }, migrations, 3)).toThrow(
      expect.objectContaining({ code: 'missing-migration' }),
    );
  });

  it('requires a version number', () => {
    expect(() => migrateSave({ instructions: '1' })).toThrow(expect.objectContaining({ code: 'invalid' }));
  });
});
