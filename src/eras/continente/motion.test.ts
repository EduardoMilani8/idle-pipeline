import { describe, expect, it } from 'vitest';
import { CITIES, distanceKm, openRegions, PARENT, reach, REGION_CITIES, route } from './geo';
import { CITY_AT } from './layout';
import { CONTINENTE_MOTION, copiesOf, lightTrip, requestsOf, tripSeconds, wavesOf } from './motion';

const byName = (name: string) => CITIES.findIndex((city) => city.name === name);

describe('the continent map', () => {
  it('has real distances: São Paulo to Rio about 360 km, to Bogotá about 4.300 km', () => {
    expect(distanceKm(CITIES[byName('São Paulo')], CITIES[byName('Rio de Janeiro')])).toBeGreaterThan(330);
    expect(distanceKm(CITIES[byName('São Paulo')], CITIES[byName('Rio de Janeiro')])).toBeLessThan(390);
    expect(Math.abs(distanceKm(CITIES[byName('São Paulo')], CITIES[byName('Bogotá')]) - 4320)).toBeLessThan(120);
  });

  it('joins every city to one already on the network, with every region city among them', () => {
    expect(PARENT[0]).toBe(-1);
    for (let i = 1; i < CITIES.length; i++) expect(PARENT[i]).toBeLessThan(i);
    expect(new Set(CITIES.map((city) => city.name)).size).toBe(CITIES.length);
    for (const index of REGION_CITIES) expect(index).toBeGreaterThanOrEqual(0);
    for (const [x, y] of CITY_AT) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(400);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(600);
    }
  });

  it('routes along the fiber, city by city', () => {
    const path = route(byName('Buenos Aires'), byName('Rio de Janeiro'));
    expect(path[0]).toBe(byName('Buenos Aires'));
    expect(path.at(-1)).toBe(byName('Rio de Janeiro'));
    for (let i = 1; i < path.length; i++) expect(PARENT[path[i]] === path[i - 1] || PARENT[path[i - 1]] === path[i]).toBe(true);
    expect(route(3, 3)).toEqual([3]);
  });

  it('opens regions only in cities already on the network', () => {
    expect(openRegions(2, 5)).toEqual([byName('São Paulo')]);
    expect(openRegions(48, 12)).toHaveLength(12);
    expect(reach(48, 12).meanKm).toBeLessThan(reach(48, 1).meanKm / 3);
  });
});

describe('the light in motion', () => {
  it('draws as many requests answered at home as the CDN keeps', () => {
    const far = reach(48, 1);
    expect(requestsOf(far, 0).filter((r) => r.local)).toHaveLength(0);
    const kept = requestsOf(far, 0.95).filter((r) => r.local).length;
    expect(kept / CONTINENTE_MOTION.requests).toBeCloseTo(0.475, 1);
    for (const request of requestsOf(far, 0.95)) if (request.local) expect(request.path).toEqual([request.city]);
  });

  it('takes longer the farther the region', () => {
    const [near, far] = [reach(38, 8), reach(38, 1)].map((r) => requestsOf(r, 0).reduce((sum, x) => sum + x.seconds, 0));
    expect(near).toBeLessThan(far);
    expect(tripSeconds(40)).toBeCloseTo(4.6);
  });

  it('waits for every copy, for a majority or for none, by consistency', () => {
    const regions = openRegions(48, 5);
    expect(copiesOf(regions, 0).filter((c) => c.waited)).toHaveLength(4);
    expect(copiesOf(regions, 1).filter((c) => c.waited)).toHaveLength(2);
    expect(copiesOf(regions, 2).filter((c) => c.waited)).toHaveLength(0);
    expect(copiesOf(regions, 2)).toHaveLength(4); // the copies still get theirs, later
    expect(copiesOf(openRegions(48, 1), 0)).toEqual([]);
  });

  it('comes back to where it started, and stays still without a trip', () => {
    const frames = lightTrip([[0, 0], [30, 40], [30, 90]]);
    expect(frames[0].transform).toBe(frames.at(-1)!.transform);
    expect(frames.at(-1)!.offset).toBe(1);
    expect(lightTrip([[5, 5]])).toHaveLength(2);
  });

  it('adds colors of light with the backbone, up to eight', () => {
    expect(wavesOf(0)).toBe(1);
    expect(wavesOf(6)).toBe(4);
    expect(wavesOf(30)).toBe(8);
  });
});
