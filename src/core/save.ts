// Save format with a version number and a migration chain, so saves from
// v0.1 keep loading when later versions add eras and fields.
//
//   raw JSON ──migrateSave()──▶ current format ──fromSave()──▶ GameState
//
// To change the format: bump SAVE_VERSION and add MIGRATIONS[old] that turns
// a version `old` save into a version `old + 1` save.
import { D } from './decimal';
import type { EraResults } from './era';
import { createInitialState, type Colony, type GameState } from './state';

/**
 * History of the format:
 * - v1 (v0.1): one game, the processor. `instructions` and `runTotal`.
 * - v2 (v0.2): eras. `era`, `balance` and `eraTotal` (currency of the current
 *   era) and `results` (frozen pieces of finished eras).
 * - v3 (v1.0): worlds. `planet`, `planetSeconds`, `colonies`, `patents` and `lab`.
 */
export const SAVE_VERSION = 3;
export const SAVE_STORAGE_KEY = 'idle-pipeline:save';

/** What is written to localStorage (as JSON). */
export interface SaveData {
  v: number;
  era: string;
  balance: string;
  eraTotal: string;
  levels: Record<string, number>;
  flags: Record<string, boolean>;
  results: EraResults;
  planet: string;
  planetSeconds: number;
  colonies: Record<string, Colony>;
  patents: number;
  lab: Record<string, number>;
  settings: { reduceMotion: boolean; autoBuy: boolean };
  playTimeSeconds: number;
  createdAt: number;
  /** Epoch ms of this save, used to compute the time away. */
  savedAt: number;
}

type RawSave = Record<string, unknown>;
export type Migration = (save: RawSave) => RawSave;

/**
 * The piece a v0.1 player is assumed to bring from the raw materials era,
 * which did not exist then: the minimum wafer (9 nines, 300 mm), worth ×1.
 */
export const LEGACY_MATERIALS_RESULT = { nines: 9, waferMm: 300 } as const;

/** MIGRATIONS[n] upgrades a version n save to version n + 1. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v0.1 → v0.2: the game becomes a sequence of eras. A v0.1 player was in the
  // processor era, with the raw materials era already behind them.
  1: ({ instructions, runTotal, ...rest }) => ({
    ...rest,
    era: 'cpu',
    balance: instructions,
    eraTotal: runTotal,
    results: { materia: { ...LEGACY_MATERIALS_RESULT } },
  }),
  // v0.2–v0.12 → v1.0: the game goes on to other worlds. So far everyone is on the Earth.
  2: (save) => ({ ...save, planet: 'terra', planetSeconds: save.playTimeSeconds, colonies: {}, patents: 0, lab: {} }),
};

export type SaveErrorCode = 'invalid' | 'newer-version' | 'missing-migration';

export class SaveError extends Error {
  constructor(
    readonly code: SaveErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'SaveError';
  }
}

function isRecord(value: unknown): value is RawSave {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function migrateSave(
  raw: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  targetVersion: number = SAVE_VERSION,
): RawSave {
  if (!isRecord(raw) || typeof raw.v !== 'number' || !Number.isInteger(raw.v)) {
    throw new SaveError('invalid', 'Save has no valid version number.');
  }
  if (raw.v > targetVersion) {
    throw new SaveError('newer-version', `Save version ${raw.v} is newer than ${targetVersion}.`);
  }
  let save: RawSave = raw;
  while ((save.v as number) < targetVersion) {
    const from = save.v as number;
    const migrate = migrations[from];
    if (!migrate) throw new SaveError('missing-migration', `No migration from version ${from}.`);
    save = { ...migrate(save), v: from + 1 };
  }
  return save;
}

function copyResults(results: EraResults): EraResults {
  return Object.fromEntries(Object.entries(results).map(([era, piece]) => [era, { ...piece }]));
}

export function toSaveData(state: GameState, now: number = Date.now()): SaveData {
  return {
    v: SAVE_VERSION,
    era: state.era,
    balance: state.balance.toString(),
    eraTotal: state.eraTotal.toString(),
    levels: { ...state.levels },
    flags: { ...state.flags },
    // Plain copies: in the browser the state is a Svelte reactive proxy, which
    // structuredClone cannot copy.
    results: copyResults(state.results),
    planet: state.planet,
    planetSeconds: state.planetSeconds,
    colonies: Object.fromEntries(
      Object.entries(state.colonies).map(([id, colony]) => [
        id,
        { levels: { ...colony.levels }, results: copyResults(colony.results), seconds: colony.seconds },
      ]),
    ),
    patents: state.patents,
    lab: { ...state.lab },
    settings: { ...state.settings },
    playTimeSeconds: state.playTimeSeconds,
    createdAt: state.createdAt,
    savedAt: now,
  };
}

// --- tolerant field readers: a damaged field falls back to its default ---

function readDecimal(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return D(0);
  try {
    const d = D(value);
    return Number.isFinite(d.mantissa) && Number.isFinite(d.exponent) && d.sign() >= 0 ? d : D(0);
  } catch {
    return D(0);
  }
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readLevels(value: unknown): Record<string, number> {
  const levels: Record<string, number> = {};
  if (!isRecord(value)) return levels;
  for (const [id, level] of Object.entries(value)) {
    if (typeof level === 'number' && Number.isFinite(level) && level > 0) levels[id] = Math.floor(level);
  }
  return levels;
}

function readResults(value: unknown): EraResults {
  const results: EraResults = {};
  if (!isRecord(value)) return results;
  for (const [era, piece] of Object.entries(value)) {
    if (!isRecord(piece)) continue;
    const clean: Record<string, number> = {};
    for (const [key, number] of Object.entries(piece)) if (typeof number === 'number' && Number.isFinite(number)) clean[key] = number;
    results[era] = clean;
  }
  return results;
}

function readColonies(value: unknown): Record<string, Colony> {
  const colonies: Record<string, Colony> = {};
  if (!isRecord(value)) return colonies;
  for (const [id, colony] of Object.entries(value)) {
    if (!isRecord(colony)) continue;
    colonies[id] = {
      levels: readLevels(colony.levels),
      results: readResults(colony.results),
      seconds: Math.max(0, readNumber(colony.seconds, 0)),
    };
  }
  return colonies;
}

function readFlags(value: unknown): Record<string, boolean> {
  const flags: Record<string, boolean> = {};
  if (!isRecord(value)) return flags;
  for (const [flag, on] of Object.entries(value)) if (on === true) flags[flag] = true;
  return flags;
}

export interface LoadedSave {
  state: GameState;
  savedAt: number;
}

/** Migrates and validates any raw save object into a GameState. */
export function fromSaveData(raw: unknown, now: number = Date.now()): LoadedSave {
  const save = migrateSave(raw);
  const state = createInitialState(readNumber(save.createdAt, now), typeof save.era === 'string' ? save.era : '');
  state.balance = readDecimal(save.balance);
  state.eraTotal = readDecimal(save.eraTotal);
  state.levels = readLevels(save.levels);
  state.flags = readFlags(save.flags);
  state.results = readResults(save.results);
  const settings = isRecord(save.settings) ? save.settings : {};
  state.settings = { reduceMotion: settings.reduceMotion === true, autoBuy: settings.autoBuy !== false };
  if (typeof save.planet === 'string') state.planet = save.planet;
  state.planetSeconds = Math.max(0, readNumber(save.planetSeconds, 0));
  state.colonies = readColonies(save.colonies);
  state.patents = Math.max(0, readNumber(save.patents, 0));
  state.lab = readLevels(save.lab);
  state.playTimeSeconds = Math.max(0, readNumber(save.playTimeSeconds, 0));
  return { state, savedAt: readNumber(save.savedAt, now) };
}

export function serialize(state: GameState, now: number = Date.now()): string {
  return JSON.stringify(toSaveData(state, now));
}

export function deserialize(json: string, now: number = Date.now()): LoadedSave {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SaveError('invalid', 'Save is not valid JSON.');
  }
  return fromSaveData(raw, now);
}

// ------------------------------------------------ export / import (base64)

function toBase64(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text: string): string {
  const binary = atob(text.replace(/\s+/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** A copyable string for Settings → Export. */
export function exportSave(state: GameState, now: number = Date.now()): string {
  return toBase64(serialize(state, now));
}

/** Parses a string from Settings → Import. Throws SaveError when it is not a save. */
export function importSave(text: string, now: number = Date.now()): LoadedSave {
  let json: string;
  try {
    json = fromBase64(text.trim());
  } catch {
    throw new SaveError('invalid', 'Text is not base64.');
  }
  return deserialize(json, now);
}

// -------------------------------------------------------- localStorage

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

/** Returns null when there is no save; throws SaveError when it is damaged. */
export function loadFromStorage(storage: ReadableStorage, now: number = Date.now()): LoadedSave | null {
  const json = storage.getItem(SAVE_STORAGE_KEY);
  return json === null ? null : deserialize(json, now);
}

export function writeToStorage(storage: WritableStorage, state: GameState, now: number = Date.now()): void {
  storage.setItem(SAVE_STORAGE_KEY, serialize(state, now));
}
