import { describe, expect, it } from 'vitest';
import { updateProgress } from '../../core/engine';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { ERA_LOGICS } from '../logic-registry';
import { cityBonus } from '../pieces';
import { CONTINENTE_BALANCE as B } from './balance';
import { CONTINENTE_DEBUG } from './debug';
import { CONTINENTE, CONTINENTE_FLAGS, continenteLogic, latencyOf } from './logic';

function network(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'continente');
  state.levels = { [CONTINENTE.repeater]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = state.results) => continenteLogic.computeStats(state, inputs);
const upgrade = (id: string) => continenteLogic.upgrades.find((u) => u.id === id)!;

describe('Era 9: the speed of light', () => {
  it('starts by hand: no production until the optical repeater', () => {
    const state = createInitialState(0, 'continente');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(stats(network()).production.toNumber()).toBeGreaterThan(0.5);
  });

  it('gets slower as the network reaches farther cities', () => {
    const latencies = [0, 2, 4, 6, 8].map((level) => stats(network({ [CONTINENTE.cities]: level })).latencyMs);
    for (let i = 1; i < latencies.length; i++) expect(latencies[i]).toBeGreaterThan(latencies[i - 1]);
  });

  it('charges consistency: a second region that waits for every copy makes the network slower', () => {
    const at = (regions: number, consistency: number) => latencyOf({ cities: 23, regions, cdnHit: 0, consistency }).latencyMs;
    expect(at(2, 0)).toBeGreaterThan(at(1, 0));
    // the same regions with a weaker consistency pay off
    expect(at(5, 1)).toBeLessThan(at(5, 0));
    expect(at(5, 2)).toBeLessThan(at(5, 1));
    expect(at(5, 2)).toBeLessThan(at(1, 2));
    // with one region there is no copy to wait for
    expect(at(1, 0)).toBeCloseTo(at(1, 2));
  });

  it('lets the CDN answer the files at home, never the reads and writes', () => {
    const none = latencyOf({ cities: 38, regions: 1, cdnHit: 0, consistency: 2 });
    const all = latencyOf({ cities: 38, regions: 1, cdnHit: 1, consistency: 2 });
    expect(all.parts.files).toBe(0);
    expect(all.parts.region).toBe(none.parts.region);
    const { server, files, region, copies } = none.parts;
    expect(server + files + region + copies).toBeCloseTo(none.latencyMs);
  });

  it("grows with the pairs of cities (Metcalfe), capped by the backbone", () => {
    expect(stats(network()).pairs).toBe(1);
    expect(stats(network({ [CONTINENTE.cities]: 9 })).pairs).toBe((48 * 47) / 2);
    const jammed = stats(network({ [CONTINENTE.cities]: 5 }));
    expect(jammed.served).toBeLessThan(0.2);
    expect(stats(network({ [CONTINENTE.cities]: 5, [CONTINENTE.backbone]: 5 })).served).toBe(1);
  });

  it('opens a region only after its city is on the network', () => {
    expect(upgrade(CONTINENTE.regions).isAvailable(network())).toBe(false);
    expect(upgrade(CONTINENTE.regions).isAvailable(network({ [CONTINENTE.cities]: 4 }))).toBe(true);
  });

  it('counts the city from Era 8: ×1 at 10 ms, ×1,58 at 4 ms', () => {
    expect(cityBonus(null)).toBe(1);
    expect(cityBonus({ latencyMs: 10 })).toBe(1);
    expect(cityBonus({ latencyMs: 4 })).toBeCloseTo(1.58, 2);
  });

  it('is over with 38 cities within 7,5 ms', () => {
    const early = network(CONTINENTE_DEBUG.middle);
    updateProgress(early, ERA_LOGICS);
    expect(hasFlag(early, CONTINENTE_FLAGS.complete)).toBe(false);
    const end = network(CONTINENTE_DEBUG.end);
    updateProgress(end, ERA_LOGICS);
    expect(stats(end).cities).toBeGreaterThanOrEqual(B.complete.cities);
    expect(stats(end).latencyMs).toBeLessThanOrEqual(B.complete.latencyMs);
    expect(hasFlag(end, CONTINENTE_FLAGS.complete)).toBe(true);
  });
});
