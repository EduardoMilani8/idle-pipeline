import { describe, expect, it } from 'vitest';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { listUpgrades, updateProgress } from '../../core/engine';
import { t } from '../../i18n';
import { REDE_BALANCE as B } from './balance';
import { REDE_DEBUG } from './debug';
import { describeUpgrade } from './describe';
import { MAX_UTILIZATION, queueSeconds, REDE, REDE_FLAGS, redeLogic, satisfactionFor } from './logic';

function office(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'rede');
  state.levels = { [REDE.cable]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = {}) => redeLogic.computeStats(state, inputs);

describe('Era 5: the queue', () => {
  it('starts by hand: no production until the cable', () => {
    const state = createInitialState(0, 'rede');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(stats(office()).production.toNumber()).toBeGreaterThan(0);
  });

  it('waits the service time ÷ (1 − utilization): twice at 50%, ten times at 90%', () => {
    expect(queueSeconds(1, 0)).toBe(1);
    expect(queueSeconds(1, 0.5)).toBeCloseTo(2);
    expect(queueSeconds(1, 0.9)).toBeCloseTo(10);
    // a full queue counts as 99% busy: long, but not infinite
    expect(queueSeconds(1, 1.5)).toBeCloseTo(1 / (1 - MAX_UTILIZATION));
    expect(satisfactionFor(2, 2)).toBeCloseTo(0.5);
  });

  it('sends requests from every computer to the server', () => {
    const s = stats(office({ [REDE.computers]: 1 }));
    expect(s.computers).toBe(B.computers.base + 1);
    expect(s.serverUtilization).toBeLessThan(1);
    expect(s.requests).toBeCloseTo(s.computers * B.computers.requestsPerSecond);
    expect(s.serverUtilization).toBeCloseTo(s.requests / s.serverCapacity);
    expect(s.queueLength).toBeCloseTo(s.serverUtilization / (1 - s.serverUtilization));
  });

  it('has a knee: past it, one more computer answers less', () => {
    // a server for a few computers: adding them helps, then hurts
    const production = (computers: number) => stats(office({ [REDE.computers]: computers, [REDE.topology]: 2 })).production.toNumber();
    expect(production(1)).toBeGreaterThan(production(0));
    let best = 0;
    for (let n = 1; n <= 10; n++) if (production(n) > production(best)) best = n;
    expect(best).toBeLessThan(10);
    expect(production(best + 2)).toBeLessThan(production(best));
    // the best point keeps the server below 100% busy
    expect(stats(office({ [REDE.computers]: best, [REDE.topology]: 2 })).serverUtilization).toBeLessThan(1);
  });

  it('a faster server moves the knee', () => {
    const slow = stats(office({ [REDE.computers]: 6 }));
    const fast = stats(office({ [REDE.computers]: 6, [REDE.server]: 2 }));
    expect(fast.serverCapacity).toBeCloseTo(slow.serverCapacity * B.server.factor ** 2);
    expect(fast.satisfaction).toBeGreaterThan(slow.satisfaction);
  });

  it('on a shared cable the requests queue too; a switch gives each computer its port', () => {
    const hub = stats(office({ [REDE.computers]: 5, [REDE.topology]: 1 }));
    const sw = stats(office({ [REDE.computers]: 5, [REDE.topology]: 2 }));
    expect(hub.networkUtilization).toBeGreaterThan(0.5);
    expect(sw.networkUtilization).toBeLessThan(hub.networkUtilization / 4);
    expect(sw.responseSeconds).toBeLessThan(hub.responseSeconds);
    // faster cabling: less time on the wire
    expect(stats(office({ [REDE.computers]: 5, [REDE.topology]: 1, [REDE.cabling]: 1 })).networkUtilization).toBeCloseTo(hub.networkUtilization / 10);
  });

  it('makes each service worth more, but heavier for the server', () => {
    const before = stats(office());
    const after = stats(office({ [REDE.services]: 2 }));
    expect(after.value / before.value).toBeCloseTo(B.services.valueGrowth ** 2);
    expect(after.serviceSeconds / before.serviceSeconds).toBeCloseTo(B.services.heavinessGrowth ** 2);
    expect(after.serverUtilization).toBeGreaterThan(before.serverUtilization);
  });

  it('opens the internet only with a router; it brings requests from outside, worth more', () => {
    const internet = redeLogic.upgrades.find((u) => u.id === REDE.internet)!;
    expect(internet.isAvailable(office({ [REDE.topology]: 2 }))).toBe(false);
    expect(internet.isAvailable(office({ [REDE.topology]: 3 }))).toBe(true);
    const local = stats(office({ [REDE.topology]: 3 }));
    const online = stats(office({ [REDE.topology]: 3, [REDE.internet]: 2 }));
    expect(online.requests).toBeCloseTo(local.requests * (1 + B.internet.extraLoad[2]));
    expect(online.value / local.value).toBeCloseTo(B.internet.value[2]);
  });

  it('an overloaded office answers little, never a negative or a NaN', () => {
    const s = stats(office({ [REDE.computers]: 30, [REDE.services]: 10 }));
    expect(s.serverUtilization).toBeGreaterThan(1);
    expect(s.served).toBeCloseTo(s.serverCapacity);
    expect(Number.isFinite(s.production.toNumber())).toBe(true);
    expect(s.satisfaction).toBeLessThan(0.1);
  });

  it('does not sell what the server or the shared cable could never keep up with', () => {
    const card = (state: GameState, id: string) => {
      const status = listUpgrades(state, [redeLogic]).find((u) => u.def.id === id)!;
      return { available: status.available, requirement: describeUpgrade(status, state).requirement };
    };
    // 3 computers on a server for 4: one more would fill it
    const small = office({ [REDE.computers]: 1 });
    expect(stats(small).serverUtilization).toBeCloseTo(0.75);
    expect(card(small, REDE.computers)).toEqual({ available: false, requirement: t.rede.serverFull });
    expect(card(office({ [REDE.computers]: 1, [REDE.services]: 1 }), REDE.services).requirement).toBe(t.rede.serverFull);
    // the way out is always for sale
    expect(card(small, REDE.server)).toEqual({ available: true, requirement: null });
    // a big server on the coaxial cable (7 requests per second): now the cable is the limit
    const cable = office({ [REDE.computers]: 4, [REDE.server]: 10 });
    expect(card(cable, REDE.computers)).toEqual({ available: false, requirement: t.rede.cableFull });
    expect(card(cable, REDE.topology).available).toBe(true);
    // past the knee, but within the capacity: still the player's choice
    const knee = office({ [REDE.computers]: 20, [REDE.server]: 5, [REDE.topology]: 2, [REDE.cabling]: 1 });
    expect(stats(knee).serverUtilization).toBeLessThan(B.overload);
    // complete pieces say so, whatever the load
    const full = office({ [REDE.computers]: B.computers.maxLevel, [REDE.server]: 4 });
    expect(card(full, REDE.computers).requirement).toBeNull();
  });

  it('runs the server faster with the computer from Era 4 (its disk)', () => {
    const plain = stats(office());
    const ssd = stats(office(), { computador: { waitShare: 0.15 } });
    expect(ssd.connectionBonus).toBeCloseTo(0.85 / 0.6);
    expect(ssd.serverCapacity / plain.serverCapacity).toBeCloseTo(0.85 / 0.6);
  });

  it('ends with fiber and the users satisfied', () => {
    const state = office({ ...REDE_DEBUG.end });
    updateProgress(state, [redeLogic]);
    expect(hasFlag(state, REDE_FLAGS.complete)).toBe(true);
    expect(redeLogic.isComplete(state)).toBe(true);
    const unhappy = office({ ...REDE_DEBUG.end, [REDE.server]: 0 });
    updateProgress(unhappy, [redeLogic]);
    expect(redeLogic.isComplete(unhappy)).toBe(false);
  });

  it('the test panel presets: the middle runs and is not over', () => {
    const state = office({ ...REDE_DEBUG.middle });
    updateProgress(state, [redeLogic]);
    expect(stats(state).manual).toBe(false);
    expect(redeLogic.isComplete(state)).toBe(false);
  });
});
