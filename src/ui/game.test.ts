import { describe, expect, it } from 'vitest';
import { OFFLINE_CAP_SECONDS } from '../core/constants';
import { D } from '../core/decimal';
import { computeStats } from '../core/engine';
import { SAVE_STORAGE_KEY, serialize } from '../core/save';
import { createInitialState } from '../core/state';
import { ERA_LOGICS } from '../eras/logic-registry';
import { CPU } from '../eras/cpu/logic';
import { MATERIA } from '../eras/materia/logic';
import { MEMORIA } from '../eras/memoria/logic';
import { COMPUTADOR_DEBUG } from '../eras/computador/debug';
import { DATACENTER_DEBUG } from '../eras/datacenter/debug';
import { PLANETA_DEBUG } from '../eras/planeta/debug';
import { CONTINENTE_DEBUG } from '../eras/continente/debug';
import { CIDADE_DEBUG } from '../eras/cidade/debug';
import { IA_DEBUG } from '../eras/ia/debug';
import { REDE_DEBUG } from '../eras/rede/debug';
import { deployBonus, cityBonus, continentBonus, modelBonus, planetBonus, onlineBonus } from '../eras/pieces';
import { LAST_MASK, TRANSISTOR } from '../eras/transistor/logic';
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

/** A save written at `savedAt`, in the processor era, with the oscillator and some clock. */
function savedGame(savedAt: number) {
  const state = createInitialState(0, 'cpu');
  state.levels = { [CPU.oscillator]: 1, [CPU.clock]: 10 };
  state.balance = D(100);
  const ips = computeStats(state, ERA_LOGICS).production.toNumber();
  return { storage: memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, savedAt) }), ips };
}

const HOUR = 3600 * 1000;

describe('Game: loading and time away', () => {
  it('starts a new game when there is no save', () => {
    const game = new Game(memoryStorage(), 0);
    expect(game.state.balance.toNumber()).toBe(0);
    expect(game.offlineReport).toBeNull();
  });

  it('credits the time away at full production, capped at 2 h, with a report', () => {
    const { storage, ips } = savedGame(0);
    const game = new Game(storage, 3 * HOUR);
    expect(game.offlineReport?.capped).toBe(true);
    expect(game.offlineReport?.awaySeconds).toBe(3 * 3600);
    expect(game.state.balance.toNumber()).toBeCloseTo(100 + ips * OFFLINE_CAP_SECONDS, 0);
  });

  it('credits short absences silently (no report under a minute)', () => {
    const { storage, ips } = savedGame(0);
    const game = new Game(storage, 30_000);
    expect(game.offlineReport).toBeNull();
    expect(game.state.balance.toNumber()).toBeCloseTo(100 + ips * 30, 3);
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
    const before = game.state.balance.toNumber();
    game.pause(1_000);
    game.resume(1_000 + 10 * 60 * 1000);
    expect(game.offlineReport?.awaySeconds).toBe(600);
    expect(game.state.balance.toNumber()).toBeCloseTo(before + ips * 600, 0);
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

describe('Game: from one era to the next', () => {
  it('starts a new game in the raw materials era, by hand', () => {
    const game = new Game(memoryStorage(), 0);
    expect(game.state.era).toBe('materia');
    expect(game.manual).toBe(true);
    expect(game.advanceReady).toBe(false);
  });

  it('goes on to the transistor era with the first wafer, and keeps the wafer', () => {
    const state = createInitialState(0, 'materia');
    // 10 nines (one more than needed), a 300 mm wafer (the crystal can pull it)
    state.levels = { [MATERIA.conveyor]: 1, [MATERIA.purity]: 8, [MATERIA.diameter]: 3, [MATERIA.station('cristal')]: 11 };
    state.balance = D(5000);
    const storage = memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) });
    const game = new Game(storage, 0);
    expect(game.advanceReady).toBe(true);

    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('transistor');
    expect(game.state.balance.toNumber()).toBe(0);
    expect(game.manual).toBe(true); // "tu és o interruptor": by hand again
    expect(game.state.results.materia).toEqual({ nines: 10, waferMm: 300 });
    expect(JSON.parse(storage.data.get(SAVE_STORAGE_KEY)!).era).toBe('transistor'); // saved right away
    expect(game.advance()).toBe(false); // the ALU is far away
  });

  it('goes on to the processor with the integrated circuit, and keeps the process', () => {
    const state = createInitialState(0, 'transistor');
    // the 4-bit ALU in a class 1 room, on a 1,5 µm process (one lens beyond the 3 µm needed)
    state.levels = { [TRANSISTOR.shutter]: 1, [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.cleanroom]: 5, [TRANSISTOR.lens]: 4 };
    state.results = { materia: { nines: 9, waferMm: 300 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('cpu');
    expect(game.manual).toBe(true); // "tu é o clock"
    expect(game.state.results).toEqual({ materia: { nines: 9, waferMm: 300 }, transistor: { featureUm: 1.5 } });
    game.state.levels[CPU.oscillator] = 1;
    expect(game.stats).toMatchObject({ pieceBonus: 1.25, pieceBonusFrom: 'process' });
  });

  it('goes on to the memory era with the Tape-out, and keeps the processor', () => {
    const state = createInitialState(0, 'cpu');
    // a full processor two clock levels past the memory wall (level 33 for it)
    state.levels = { [CPU.oscillator]: 1, [CPU.clock]: 35, [CPU.width]: 4, [CPU.registers]: 5, [CPU.pipeline]: 4, [CPU.predictor]: 2, [CPU.superscalar]: 2 };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true); // loading crosses the wall
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('memoria');
    expect(game.manual).toBe(true); // "tu és o barramento"
    expect(game.state.results.cpu).toMatchObject({ widthBits: 64, extraClockLevels: 2 });
    expect(game.clickValue.toNumber()).toBe(8); // a 64-bit word
  });

  it('goes on to the computer era with the first boot, and keeps the memory', () => {
    const state = createInitialState(0, 'memoria');
    // the L3 cut and the hierarchy hiding the RAM: 1,27 cycles on average
    state.levels = {
      [MEMORIA.controller]: 1,
      [MEMORIA.clock]: 20,
      [MEMORIA.cache('l1')]: 7,
      [MEMORIA.cache('l2')]: 7,
      [MEMORIA.cache('l3')]: 6,
      [MEMORIA.ways]: 3,
      [MEMORIA.prefetcher]: 3,
    };
    state.results = { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true); // loading records the end of the era
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('computador');
    expect(game.manual).toBe(true); // "tu és o usuário"
    const average = (game.state.results.memoria as { averageCycles: number }).averageCycles;
    expect(average).toBeCloseTo(1.27, 2);
    expect(game.state.results.cpu).toMatchObject({ widthBits: 64 }); // the processor stays too
    expect(game.stats).toMatchObject({ bootBonus: (1.5 / average) ** 2 });
    expect(game.advance()).toBe(false); // the compiler is not installed yet
  });

  it('goes on to the local network era with the connection, and keeps the computer', () => {
    const state = createInitialState(0, 'computador');
    // the end of Era 4: the compiler, the CPU busy, an SSD
    state.levels = { ...COMPUTADOR_DEBUG.end };
    state.results = { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 }, memoria: { averageCycles: 1.27 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('rede');
    expect(game.manual).toBe(true); // "tu és o pacote"
    expect(game.state.results.computador).toEqual({ waitShare: 0.15 });
    expect(game.state.results.memoria).toEqual({ averageCycles: 1.27 }); // the memory stays too
    expect(game.stats).toMatchObject({ connectionBonus: 0.85 / 0.6 });
    expect(game.advance()).toBe(false); // the cable is not even bought
  });

  it('goes on to the datacenter era going online, and keeps the office', () => {
    const state = createInitialState(0, 'rede');
    // the end of Era 5: fiber, and the users satisfied
    state.levels = { ...REDE_DEBUG.end };
    state.results = { computador: { waitShare: 0.15 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('datacenter');
    expect(game.manual).toBe(true); // "tu ligas os cabos"
    const satisfaction = (game.state.results.rede as { satisfaction: number }).satisfaction;
    expect(satisfaction).toBeGreaterThanOrEqual(0.9);
    expect(game.state.results.computador).toEqual({ waitShare: 0.15 }); // the computer stays too
    expect(game.stats).toMatchObject({ slaBonus: onlineBonus({ satisfaction }) });
  });

  it('goes on to the AI era with the deploy, and keeps the datacenter', () => {
    const state = createInitialState(0, 'datacenter');
    // the end of Era 6: thousands of servers together, and almost nothing sequential
    state.levels = { ...DATACENTER_DEBUG.end };
    state.results = { rede: { satisfaction: 0.96 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('ia');
    expect(game.manual).toBe(true); // "tu ajustas os pesos"
    const speedup = (game.state.results.datacenter as { speedup: number }).speedup;
    expect(speedup).toBeGreaterThanOrEqual(2048);
    expect(game.state.results.rede).toEqual({ satisfaction: 0.96 }); // the office stays too
    expect(game.stats).toMatchObject({ deployBonus: deployBonus({ speedup }) });
    expect(game.advance()).toBe(false); // the training is only starting
  });

  it('goes on to the city with the finished training, and keeps the campus', () => {
    const state = createInitialState(0, 'ia');
    state.levels = { ...IA_DEBUG.end };
    state.results = { datacenter: { speedup: 3105 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('cidade');
    expect(game.manual).toBe(true); // "tu acendes os postes"
    const loss = (game.state.results.ia as { loss: number }).loss;
    expect(loss).toBeLessThanOrEqual(1.95);
    expect(game.stats).toMatchObject({ aiBonus: modelBonus({ loss }) });
    expect(game.advance()).toBe(false); // the city has only its first homes
  });

  it('goes on to the continent with the connected city', () => {
    const state = createInitialState(0, 'cidade');
    state.levels = { ...CIDADE_DEBUG.end };
    state.results = { ia: { loss: 1.94 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advanceReady).toBe(true);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('continente');
    expect(game.manual).toBe(true); // "tu és o sinal na fibra"
    const { latencyMs } = game.state.results.cidade as { latencyMs: number };
    expect(latencyMs).toBeLessThanOrEqual(10);
    expect(game.stats).toMatchObject({ cityBonus: cityBonus({ latencyMs }) });
    expect(game.advance()).toBe(false); // two cities are not a continent
  });

  it('goes on to the planet with the submarine cable', () => {
    const state = createInitialState(0, 'continente');
    state.levels = { ...CONTINENTE_DEBUG.end };
    state.results = { cidade: { latencyMs: 4 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('planeta');
    expect(game.manual).toBe(true); // "tu acendes as cidades vistas do espaço"
    const { latencyMs } = game.state.results.continente as { latencyMs: number };
    expect(latencyMs).toBeLessThanOrEqual(7.5);
    expect(game.stats).toMatchObject({ continentBonus: continentBonus({ latencyMs }) });
    expect(game.advance()).toBe(false);
  });

  it('leaves the ground with the planet', () => {
    const state = createInitialState(0, 'planeta');
    state.levels = { ...PLANETA_DEBUG.end };
    state.results = { continente: { latencyMs: 7.1 } };
    const game = new Game(memoryStorage({ [SAVE_STORAGE_KEY]: serialize(state, 0) }), 0);
    expect(game.advance()).toBe(true);
    expect(game.state.era).toBe('orbita');
    expect(game.manual).toBe(true); // "tu és o foguete"
    const { watts } = game.state.results.planeta as { watts: number };
    expect(watts).toBeGreaterThanOrEqual(1e16);
    expect(game.stats).toMatchObject({ planetBonus: planetBonus({ watts }) });
    expect(game.advance()).toBe(false);
  });

  it('jumps to any era in debug mode, with an empty balance', () => {
    const storage = memoryStorage();
    const game = new Game(storage, 0);
    game.state.balance = D(500);
    game.jumpToEra('cpu');
    expect(game.state.era).toBe('cpu');
    expect(game.state.balance.toNumber()).toBe(0);
    expect(JSON.parse(storage.data.get(SAVE_STORAGE_KEY)!).era).toBe('cpu');
    game.jumpToEra('materia'); // backwards too
    expect(game.state.era).toBe('materia');
    game.jumpToEra('nope');
    expect(game.state.era).toBe('materia');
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
    expect(game.state.balance.toNumber()).toBe(0);
    expect(JSON.parse(storage.data.get(SAVE_STORAGE_KEY)!).levels).toEqual({});
  });

  it('remembers "reduce animations"', () => {
    const storage = memoryStorage();
    new Game(storage, 0).setReduceMotion(true);
    expect(new Game(storage, 1).state.settings.reduceMotion).toBe(true);
  });
});
