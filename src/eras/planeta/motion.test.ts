import { describe, expect, it } from 'vitest';
import { CITY_COUNT_BY_CONTINENT, CONTINENTS, sunHeight, terminator, WORLD_CITIES } from './world';
import { heatX, mapX, mapY, PLANETA_LAYOUT as L, scaleX } from './layout';
import { cableTrip, groundTrack, lightAt, lightKeyframes, lightsOn, noonAt, PLANETA_MOTION, PORTHOLE_LIGHTS, satelliteKeyframes, satellitesOf } from './motion';
import { CABLES } from './world';

describe('the turning Earth', () => {
  it('has noon over 180° at the start and goes once around, westwards', () => {
    expect(noonAt(0)).toBe(180);
    expect(noonAt(0.5)).toBe(0);
    expect(noonAt(1)).toBe(-180);
  });

  it('draws the line between day and night where the Sun touches the horizon', () => {
    for (const lon of [-150, -60, 0, 45, 120]) expect(sunHeight(lon, terminator(lon), 0)).toBeCloseTo(0, 6);
  });

  it('lights a city at night only, and longer in the north in December', () => {
    expect(lightAt(-46.6, -23.5, (180 + 46.6) / 360)).toBe(0); // noon in São Paulo
    expect(lightAt(-46.6, -23.5, (180 + 46.6 + 180) / 360)).toBe(1); // midnight
    const hours = (lon: number, lat: number) => lightKeyframes(lon, lat).slice(1).filter((frame) => Number(frame.opacity) > 0.5).length;
    expect(hours(18.1, 59.3)).toBeGreaterThan(hours(151.2, -33.9) + 6); // Stockholm, Sydney
  });

  it('loops without a jump', () => {
    const frames = lightKeyframes(2.3, 48.9);
    expect(Number(frames[0].opacity)).toBeCloseTo(Number(frames.at(-1)!.opacity), 6);
    expect(groundTrack(-180, 0.3)).toBeCloseTo(groundTrack(180, 0.3), 6);
  });
});

describe('satellites and cables', () => {
  it('has more satellites with more traffic on them, never past the inclination of their orbit', () => {
    expect(satellitesOf(0)).toBe(0);
    expect(satellitesOf(1)).toBe(PLANETA_MOTION.satellites);
    for (const frame of satelliteKeyframes(4)) {
      const y = Number(/, (-?[\d.]+)px/.exec(String(frame.transform))![1]);
      expect(y).toBeGreaterThanOrEqual(mapY(53) - 0.1);
      expect(y).toBeLessThanOrEqual(mapY(-53) + 0.1);
    }
  });

  it('lays cables for every continent after the first, inside the map', () => {
    for (let level = 1; level < CONTINENTS.length; level++) expect(CABLES.some((cable) => cable.level === level)).toBe(true);
    for (const cable of CABLES) {
      expect(cableTrip(cable.path).seconds).toBeGreaterThan(1);
      for (const [lon, lat] of cable.path) {
        expect(mapX(lon)).toBeGreaterThanOrEqual(0);
        expect(mapX(lon)).toBeLessThanOrEqual(L.map.width);
        expect(mapY(lat)).toBeLessThanOrEqual(L.map.height);
      }
    }
  });

  it('has cities on every continent', () => {
    for (const { id } of CONTINENTS) expect(CITY_COUNT_BY_CONTINENT[id]).toBeGreaterThanOrEqual(5);
    expect(Object.values(CITY_COUNT_BY_CONTINENT).reduce((a, b) => a + b, 0)).toBe(WORLD_CITIES.length);
  });
});

describe('the porthole and the scales', () => {
  it('lights a few more lights per click by hand, all of them with the grid', () => {
    expect(lightsOn(0, false)).toBe(0);
    expect(lightsOn(2, false)).toBe(10);
    expect(lightsOn(99, false)).toBe(PORTHOLE_LIGHTS.length);
    expect(lightsOn(0, true)).toBe(PORTHOLE_LIGHTS.length);
    for (const light of PORTHOLE_LIGHTS) expect(Math.hypot(light.x, light.y)).toBeLessThan(L.porthole.r);
  });

  it('clamps the scale and the thermometer to their ends', () => {
    expect(scaleX(0.5)).toBe(0);
    expect(scaleX(2)).toBe(690);
    expect(heatX(9)).toBe(690);
  });
});
