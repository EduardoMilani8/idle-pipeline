import { describe, expect, it } from 'vitest';
import { D } from './decimal';
import {
  LEGACY_MATERIALS_RESULT,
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
  state.balance = D('1.5e40');
  state.eraTotal = D(123_456.75);
  state.levels = { 'cpu.oscillator': 1, 'cpu.clock': 12 };
  state.flags = { 'cpu.registersRevealed': true };
  state.settings.reduceMotion = true;
  state.playTimeSeconds = 321.5;
  state.era = 'cpu';
  state.results = { materia: { nines: 10, waferMm: 450 } };
  state.planet = 'marte';
  state.planetSeconds = 99.5;
  state.colonies = { terra: { levels: { 'cpu.clock': 22 }, results: { cpu: { clockHz: 5e6 } }, seconds: 12_000 } };
  state.patents = 61.25;
  state.lab = { nobreak: 2 };
  state.settings.autoBuy = false;
  return state;
}

describe('save round trip', () => {
  it('restores every field, big numbers included', () => {
    const { state, savedAt } = deserialize(serialize(sampleState(), 5_000));
    expect(savedAt).toBe(5_000);
    expect(state.balance.eq(D('1.5e40'))).toBe(true);
    expect(state.eraTotal.toNumber()).toBeCloseTo(123_456.75);
    expect(state.levels).toEqual({ 'cpu.oscillator': 1, 'cpu.clock': 12 });
    expect(state.flags).toEqual({ 'cpu.registersRevealed': true });
    expect(state.settings.reduceMotion).toBe(true);
    expect(state.playTimeSeconds).toBe(321.5);
    expect(state.createdAt).toBe(1_000);
    expect(state.era).toBe('cpu');
    expect(state.results).toEqual({ materia: { nines: 10, waferMm: 450 } });
    expect(state.planet).toBe('marte');
    expect(state.planetSeconds).toBe(99.5);
    expect(state.colonies).toEqual(sampleState().colonies);
    expect(state.patents).toBe(61.25);
    expect(state.lab).toEqual({ nobreak: 2 });
    expect(state.settings.autoBuy).toBe(false);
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
    expect(state.balance.toNumber()).toBe(0);
    expect(state.eraTotal.toNumber()).toBe(0);
    expect(state.levels).toEqual({ 'cpu.width': 2 });
    expect(state.flags).toEqual({ a: true });
    expect(state.settings.reduceMotion).toBe(false);
    expect(state.playTimeSeconds).toBe(0);
  });
});

describe('v0.1 saves (version 1)', () => {
  const v1 = {
    v: 1,
    instructions: '12345',
    runTotal: '99999',
    levels: { 'cpu.oscillator': 1, 'cpu.clock': 7 },
    flags: { 'cpu.registersRevealed': true },
    settings: { reduceMotion: true },
    playTimeSeconds: 600,
    createdAt: 1_000,
    savedAt: 2_000,
  };

  it('keep playing the processor era with everything they had', () => {
    const { state, savedAt } = deserialize(JSON.stringify(v1));
    expect(state.era).toBe('cpu');
    expect(state.balance.toNumber()).toBe(12345);
    expect(state.eraTotal.toNumber()).toBe(99999);
    expect(state.levels).toEqual({ 'cpu.oscillator': 1, 'cpu.clock': 7 });
    expect(state.flags).toEqual({ 'cpu.registersRevealed': true });
    expect(state.settings.reduceMotion).toBe(true);
    expect(savedAt).toBe(2_000);
  });

  it('get the minimum wafer of the raw materials era, which did not exist yet', () => {
    const { state } = deserialize(JSON.stringify(v1));
    expect(state.results).toEqual({ materia: { ...LEGACY_MATERIALS_RESULT } });
  });

  it('import from an old export too', () => {
    const { state } = importSave(btoa(JSON.stringify(v1)));
    expect(state.era).toBe('cpu');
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
