import { describe, expect, it } from 'vitest';
import { D } from '../core/decimal';
import { computeStats, currentEra, isManual, listUpgrades, updateProgress } from '../core/engine';
import { deserialize, serialize } from '../core/save';
import { createInitialState, type GameState } from '../core/state';
import { ERA_DEBUG_PRESETS } from '../eras/debug-presets';
import { ERA_LOGICS } from '../eras/logic-registry';
import { fillEarlierPieces } from '../ui/debug';
import { LAB, LAB_IDS, PATENTS } from './balance';
import {
  advanceGame, allWorldsDone, arrive, autoBuy, buyLab, canDepart, colonyQuality, creditOffline, cycleNow, depart, destinations, erasOf, labCost, labRevealed,
  normalizeGame, patentsOnLeaving, patentsPerMinute, tickGame, totalPatentsPerMinute,
} from './logic';
import { WORLDS, type WorldId } from './worlds';

/** A world with its last era complete and the pieces of a normal playthrough. */
function finished(planet: WorldId = 'terra', colonies: WorldId[] = []): GameState {
  const state = createInitialState(0, erasOf(planet).at(-1)!.id);
  state.planet = planet;
  state.planetSeconds = 5_000;
  for (const id of colonies) state.colonies[id] = { levels: {}, results: {}, seconds: 100 };
  fillEarlierPieces(state, erasOf(planet), ERA_DEBUG_PRESETS, state.era);
  state.levels = { ...ERA_DEBUG_PRESETS[state.era].end };
  updateProgress(state, erasOf(planet));
  return state;
}

describe('the route of each world', () => {
  it('is the whole route on the Earth and ends with the AI everywhere else', () => {
    expect(erasOf('terra').map(({ id }) => id)).toEqual(ERA_LOGICS.map(({ id }) => id));
    for (const { id } of WORLDS.slice(1)) expect(erasOf(id).map((era) => era.id)).toEqual(ERA_LOGICS.slice(0, 8).map((era) => era.id));
  });

  it('only changes the price of upgrades that exist in its route', () => {
    for (const world of WORLDS) {
      const ids = new Set(erasOf(world.id).flatMap((era) => era.upgrades.map((def) => def.id)));
      for (const [id, cost] of Object.entries(world.costs)) {
        expect(ids, `${world.id}: ${id}`).toContain(id);
        expect(cost).toBeGreaterThan(0);
      }
    }
    const priceOn = (planet: WorldId) => D(erasOf(planet)[6].upgrades.find((def) => def.id === 'datacenter.refrigeracao')!.baseCost).toNumber();
    expect(priceOn('marte')).toBeCloseTo(priceOn('terra') / 10);
    expect(priceOn('lua')).toBeCloseTo(priceOn('terra') * 4);
  });

  it('plays the Earth exactly as before, with an empty Laboratory', () => {
    for (const [i, era] of ERA_LOGICS.entries()) {
      const state = createInitialState(0, era.id);
      state.levels = { ...ERA_DEBUG_PRESETS[era.id].middle };
      expect(erasOf('terra')[i].computeStats(state, {}).production.eq(era.computeStats(state, {}).production)).toBe(true);
      expect(erasOf('terra')[i].computeStats(state, {}).offlineCapSeconds).toBe(2 * 3600);
    }
  });
});

describe('light and dark', () => {
  it('averages ×1 over a turn, so time away is worth the same', () => {
    for (const { id, cycle } of WORLDS) {
      if (!cycle) {
        expect(cycleNow(id, 1234).factor).toBe(1);
        continue;
      }
      let sum = 0;
      for (let s = 0; s < cycle.seconds; s++) sum += cycleNow(id, s + 0.5).factor;
      expect(sum / cycle.seconds, id).toBeCloseTo(1, 5);
      expect(cycleNow(id, 0).dark).toBe(false);
      expect(cycleNow(id, cycle.seconds - 1).dark).toBe(true);
      expect(cycleNow(id, cycle.seconds + 1).dark).toBe(false);
    }
  });

  it('is felt in the production of the game', () => {
    const state = createInitialState(0, 'cpu');
    state.planet = 'lua';
    state.levels = { ...ERA_DEBUG_PRESETS.cpu.middle };
    const rate = computeStats(state, erasOf('lua')).production.toNumber();
    tickGame(state, 1);
    expect(state.balance.toNumber() / rate).toBeCloseTo(1.5);
    state.planetSeconds = 90;
    state.balance = D(0);
    tickGame(state, 1);
    expect(state.balance.toNumber() / rate).toBeCloseTo(0.5);
  });
});

describe('the departure', () => {
  it('only leaves from the last era, complete', () => {
    const state = finished();
    expect(canDepart(state)).toBe(true);
    const early = createInitialState(0, 'orbita');
    expect(canDepart(early)).toBe(false);
    expect(depart(early, 'marte')).toBe(false);
    // on the other worlds the AI is the last one; on the Earth it is not
    expect(canDepart(finished('marte'))).toBe(true);
    const earthAi = createInitialState(0, 'ia');
    earthAi.levels = { ...ERA_DEBUG_PRESETS.ia.end };
    updateProgress(earthAi, erasOf('terra'));
    expect(canDepart(earthAi)).toBe(false);
  });

  it('leaves a colony behind, starts from the sand and keeps what is permanent', () => {
    const state = finished();
    state.lab = { nobreak: 1 };
    state.patents = 5;
    state.playTimeSeconds = 9_999;
    const levels = { ...state.levels };
    expect(destinations(state)).toEqual(['lua', 'marte', 'europa', 'mercurio']);
    expect(depart(state, 'marte')).toBe(true);
    expect(state).toMatchObject({ planet: 'marte', era: 'materia', levels: {}, results: {}, flags: {}, planetSeconds: 0, playTimeSeconds: 9_999, lab: { nobreak: 1 } });
    expect(state.balance.toNumber()).toBe(0);
    expect(state.patents).toBe(5 + PATENTS.founding);
    expect(state.colonies.terra.levels).toEqual(levels);
    expect(state.colonies.terra.seconds).toBe(5_000);
    expect(Object.keys(state.colonies.terra.results)).toContain('planeta');
    expect(isManual(state, erasOf('marte'))).toBe(true);
    expect(canDepart(state)).toBe(false);
  });

  it('promises exactly what the colony will make: the last piece and the antennas count', () => {
    const state = finished('marte', ['terra']);
    state.lab = { antenas: 2 };
    const promised = patentsOnLeaving(state);
    expect(depart(state, 'lua')).toBe(true);
    expect(patentsPerMinute(state, state.colonies.marte)).toBeCloseTo(promised, 10);
  });

  it('opens every world again once all five are done, and keeps the better colony', () => {
    const state = finished('mercurio', ['terra', 'lua', 'marte', 'europa']);
    expect(allWorldsDone(state)).toBe(true);
    expect(destinations(state)).toHaveLength(5);
    state.colonies.marte = { ...finished('marte'), seconds: 1, results: { cpu: { extraClockLevels: 40, widthBits: 64 } } } as never;
    const great = state.colonies.marte;
    expect(depart(state, 'marte')).toBe(true);
    const again = finished('marte', ['terra', 'lua', 'europa', 'mercurio']);
    again.colonies.marte = great;
    expect(colonyQuality(great.results)).toBeGreaterThan(1);
    const before = colonyQuality(again.colonies.marte.results);
    depart(again, 'lua');
    expect(colonyQuality(again.colonies.marte.results)).toBeGreaterThanOrEqual(before);
  });
});

describe('colonies and Patentes', () => {
  it('judges a colony by the geometric mean of its pieces', () => {
    expect(colonyQuality({})).toBeCloseTo(1);
    const earth = finished();
    expect(colonyQuality(earth.results)).toBeGreaterThan(1.05);
    expect(colonyQuality(earth.results)).toBeLessThan(3);
  });

  it('makes Patentes while playing and while away, without the 2 h limit', () => {
    const state = finished();
    depart(state, 'lua');
    const rate = totalPatentsPerMinute(state);
    expect(rate).toBeGreaterThan(1);
    const before = state.patents;
    tickGame(state, 60);
    expect(state.patents - before).toBeCloseTo(rate);
    const offline = creditOffline(state, 10 * 3600);
    expect(offline.patents).toBeCloseTo(rate * 600);
    expect(offline.creditedSeconds).toBe(2 * 3600);
  });

  it('links the colonies with the antennas', () => {
    const state = finished('europa', ['terra', 'lua', 'marte']);
    const alone = patentsPerMinute(state, state.colonies.terra);
    state.lab.antenas = 1;
    expect(patentsPerMinute(state, state.colonies.terra)).toBeCloseTo(alone * (1 + LAB.antenas.values[1] * 2));
  });
});

describe('the Laboratory', () => {
  it('has one value per level, always better, at a growing price', () => {
    for (const id of LAB_IDS) {
      const { costs, values } = LAB[id];
      expect(values).toHaveLength(costs.length + 1);
      for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
      if (id !== 'comprador') for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  it('sells a level for Patentes, up to the maximum', () => {
    const state = createInitialState(0, 'materia');
    expect(buyLab(state, 'nobreak')).toBe(false);
    state.patents = 25;
    expect(buyLab(state, 'nobreak')).toBe(true);
    expect(state.patents).toBe(5);
    expect(computeStats(state, erasOf('terra')).offlineCapSeconds).toBe(4 * 3600);
    state.lab.nobreak = 4;
    expect(labCost(state, 'nobreak')).toBeNull();
    state.patents = 1e6;
    expect(buyLab(state, 'nobreak')).toBe(false);
    expect(labRevealed(state, 'antenas')).toBe(false);
    expect(buyLab(state, 'antenas')).toBe(false);
  });

  it('raises the offline limit with the No-break', () => {
    const state = createInitialState(0, 'cpu');
    state.levels = { ...ERA_DEBUG_PRESETS.cpu.middle };
    state.lab = { nobreak: 2 };
    expect(creditOffline(state, 20 * 3600)).toMatchObject({ creditedSeconds: 8 * 3600, capped: true });
  });

  it('multiplies the production with better tools', () => {
    const state = createInitialState(0, 'cpu');
    state.levels = { ...ERA_DEBUG_PRESETS.cpu.middle };
    const before = computeStats(state, erasOf('terra')).production;
    state.lab = { ferramentas: 2 };
    expect(computeStats(state, erasOf('terra')).production.div(before).toNumber()).toBeCloseTo(2.25);
  });

  it('starts every era with its first automation, in every world', () => {
    for (const { id: planet } of WORLDS) {
      for (const era of erasOf(planet)) {
        const state = createInitialState(0, era.id);
        state.planet = planet;
        state.patents = 40;
        expect(isManual(state, erasOf(planet)), era.id).toBe(true);
        expect(buyLab(state, 'projetos')).toBe(true);
        expect(isManual(state, erasOf(planet)), era.id).toBe(false);
      }
    }
    const state = finished('terra');
    state.lab = { projetos: 1 };
    depart(state, 'marte');
    expect(state.levels).toEqual({ 'materia.esteira': 1 });
    state.levels = { ...ERA_DEBUG_PRESETS.materia.end };
    updateProgress(state, erasOf('marte'));
    expect(advanceGame(state)).toBe(true);
    expect(isManual(state, erasOf('marte'))).toBe(false);
  });

  it('buys the cheapest piece by itself, never one that lowers the production', () => {
    for (const era of ERA_LOGICS) {
      const state = createInitialState(0, era.id);
      state.levels = { ...ERA_DEBUG_PRESETS[era.id].middle };
      state.balance = D(1e9);
      updateProgress(state, erasOf('terra'));
      for (let i = 0; i < 25; i++) {
        const before = computeStats(state, erasOf('terra')).production;
        const cheapest = listUpgrades(state, erasOf('terra')).filter((u) => u.canBuy);
        const id = autoBuy(state);
        if (id === null) break;
        expect(cheapest.map((u) => u.def.id)).toContain(id);
        expect(computeStats(state, erasOf('terra')).production.gte(before), `${era.id}: ${id}`).toBe(true);
      }
    }
  });

  it('buys at its own pace, and only while it is on', () => {
    const state = createInitialState(0, 'cpu');
    state.levels = { 'cpu.oscillator': 1 };
    state.balance = D(1e6);
    const count = () => Object.values(state.levels).reduce((sum, level) => sum + level, 0);
    for (let i = 0; i < 120; i++) tickGame(state, 0.1);
    expect(count()).toBe(1); // not bought yet
    state.lab = { comprador: 2 };
    for (let i = 0; i < 101; i++) tickGame(state, 0.1);
    expect(count()).toBe(3); // one every 5 s
    state.settings.autoBuy = false;
    for (let i = 0; i < 100; i++) tickGame(state, 0.1);
    expect(count()).toBe(3);
  });
});

describe('saves', () => {
  it('brings a v2 save to the Earth, with its time', () => {
    const old = { v: 2, era: 'rede', balance: '10', eraTotal: '10', levels: { 'rede.cabo': 1 }, flags: {}, results: {}, settings: { reduceMotion: true }, playTimeSeconds: 77, createdAt: 1, savedAt: 2 };
    const { state } = deserialize(JSON.stringify(old));
    expect(state).toMatchObject({ planet: 'terra', planetSeconds: 77, colonies: {}, patents: 0, lab: {}, settings: { reduceMotion: true, autoBuy: true } });
  });

  it('survives a save with unknown worlds, eras or items', () => {
    const state = createInitialState(0, 'cidade'); // the city does not exist on Mars
    state.planet = 'marte';
    state.colonies = { plutao: { levels: {}, results: {}, seconds: 1 } };
    state.lab = { nobreak: 99, turbo: 3 };
    const { state: loaded } = deserialize(serialize(state, 0));
    normalizeGame(loaded);
    expect(loaded).toMatchObject({ planet: 'marte', era: 'materia', colonies: {}, lab: { nobreak: 4 } });
    loaded.planet = 'plutao';
    normalizeGame(loaded);
    expect(loaded.planet).toBe('terra');
    expect(currentEra(loaded, erasOf(loaded.planet)).id).toBe('materia');
  });

  it('arrives on each world with a fresh start', () => {
    for (const { id } of WORLDS) {
      const state = finished();
      arrive(state, id);
      expect(state).toMatchObject({ planet: id, era: 'materia', levels: {} });
    }
  });
});
