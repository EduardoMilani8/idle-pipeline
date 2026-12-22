// Timing of the Era 9 animations: the light slowed down so it can be seen.
//
// - A request leaves a city, follows the fiber to its region and comes back.
//   The trip takes as long as the round trip in ms says (100 times slower).
// - A file the CDN keeps never leaves: a ring opens on the city itself.
// - Between the regions, a write goes to the copies it waits for. With
//   eventual consistency it waits for none, and the copies only get theirs
//   later (a slower, paler pulse).
// - In the strand of fiber, one pulse per color of light.
import type { Reach } from './geo';
import { CONTINENTE_BALANCE as B } from './balance';
import { CITIES, distanceKm, route } from './geo';

export const CONTINENTE_MOTION = {
  /** Requests on the map at once, at most. */
  requests: 12,
  /** Seconds of a trip: at zero distance, and per ms of round trip. */
  tripSeconds: { base: 0.6, perMs: 0.1 },
  /** Seconds a ring of the CDN takes. */
  ringSeconds: 1.6,
  /** Seconds a pulse takes across the strand of fiber. */
  strandSeconds: 2.4,
} as const;

export const tripSeconds = (ms: number) => CONTINENTE_MOTION.tripSeconds.base + ms * CONTINENTE_MOTION.tripSeconds.perMs;
const msOf = (km: number) => km * B.detour * B.roundTripMsPerKm;

export interface Request {
  city: number;
  /** Answered by the CDN in the city itself. */
  local: boolean;
  /** The cities the light goes through, to the region. */
  path: number[];
  seconds: number;
}

/**
 * The requests drawn: cities spread along the network, and as many answered
 * at home as the CDN's share of all requests (files × hits).
 */
export function requestsOf(reach: Reach, cdnHit: number): Request[] {
  const cities = reach.home.length;
  const count = Math.min(CONTINENTE_MOTION.requests, cities);
  const local = Math.round(count * B.mix.files * cdnHit);
  return Array.from({ length: count }, (_, i) => {
    const city = Math.floor((i * cities) / count);
    const { region, km } = reach.home[city];
    // the ones that travel come first in every group of two, so both kinds are spread
    const isLocal = ((i * 5) % count) < local;
    return { city, local: isLocal, path: isLocal ? [city] : route(city, region), seconds: tripSeconds(msOf(km)) };
  });
}

export interface Copy {
  from: number;
  to: number;
  /** The write waits for this copy. */
  waited: boolean;
  seconds: number;
}

/** The copies of a write made in each region: which ones it waits for, by consistency (0 all, 1 majority, 2 none). */
export function copiesOf(regions: readonly number[], consistency: number): Copy[] {
  const needed = consistency >= 2 ? 0 : consistency === 1 ? Math.floor(regions.length / 2) : regions.length - 1;
  const from = regions[0];
  if (from === undefined) return [];
  return regions
    .slice(1)
    .map((to) => ({ to, km: distanceKm(CITIES[from], CITIES[to]) }))
    .sort((a, b) => a.km - b.km)
    .map(({ to, km }, i) => ({ from, to, waited: i < needed, seconds: tripSeconds(msOf(km)) * (i < needed ? 1 : 2.5) }));
}

/** There and back along places on the map, timed by distance. A city with no trip stays still. */
export function lightTrip(points: readonly (readonly [number, number])[]): Keyframe[] {
  const path = [...points, ...points.slice(0, -1).reverse()];
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let done = 0;
  const frames = path.map((p, i) => {
    if (i > 0) done += lengths[i - 1];
    return { offset: Math.min(1, done / total), transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)` };
  });
  return frames.length > 1 ? frames : [frames[0], { ...frames[0], offset: 1 }];
}

/** The CDN answering in the city: a ring that opens and fades. */
export const RING: Keyframe[] = [
  { transform: 'scale(0.3)', opacity: 0.9 },
  { transform: 'scale(1)', opacity: 0, offset: 0.7 },
  { transform: 'scale(1)', opacity: 0 },
];

/** Colors of light in the strand: one more every three levels of backbone, up to eight. */
export const wavesOf = (backbone: number) => Math.min(8, 1 + Math.floor(backbone / 2));

/** A pulse along the strand. */
export const strandKeyframes = (width: number): Keyframe[] => [{ transform: 'translateX(0px)' }, { transform: `translateX(${width}px)` }];

/** A click: a bright pulse crosses the strand once, then fades. */
export const clickPulse = (width: number): Keyframe[] => [
  { transform: 'translateX(0px)', opacity: 1 },
  { transform: `translateX(${width}px)`, opacity: 1, offset: 0.85 },
  { transform: `translateX(${width}px)`, opacity: 0 },
];
export const CLICK_SECONDS = 0.8;
