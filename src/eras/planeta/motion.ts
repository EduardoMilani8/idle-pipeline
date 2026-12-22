// Timing of the Era 10 animations: one turn of the Earth.
//
// - The night crosses the map in a day of 24 s, with the curve of the
//   December solstice; each city's lights go on when it is really night there.
// - The satellites follow the ground track of an inclined orbit: a sine wave.
//   There are more of them as they carry more of the traffic.
// - A pulse crosses each submarine cable, and the radiators send the heat up.
import { noise } from '../shared-motion';
import { PLANETA_LAYOUT, placeOf } from './layout';
import { sunHeight, type Point } from './world';

export const PLANETA_MOTION = {
  /** Seconds of a turn of the Earth. */
  daySeconds: 24,
  /** Seconds a satellite takes around the world, and the inclination of its orbit. */
  orbitSeconds: 9,
  inclination: 53,
  /** Satellites drawn with all the traffic on them. */
  satellites: 16,
  /** Pixels per second of a pulse in a cable. */
  cableSpeed: 110,
  /** Seconds a wave of heat takes to leave. */
  heatSeconds: 3,
} as const;

const M = PLANETA_LAYOUT.map;

/** Longitude of noon at a moment of the day (0 to 1): the Earth turns east, so noon moves west. */
export const noonAt = (moment: number) => 180 - 360 * moment;

/** The slide of the night (NIGHT, in layout.ts) over a day. */
export const NIGHT_SLIDE: Keyframe[] = [{ transform: 'translateX(0px)' }, { transform: `translateX(${-M.width}px)` }];
/** The same slide, stopped at a moment, for reduced motion. */
export const nightOffset = (moment: number) => -M.width * moment;

/** How bright a city's lights are, 0 to 1: they go on at dusk. */
export function lightAt(lon: number, lat: number, moment: number): number {
  const height = sunHeight(lon, lat, noonAt(moment));
  return Math.min(1, Math.max(0, (0.06 - height) / 0.16));
}

/** The lights of a city over the day. */
export function lightKeyframes(lon: number, lat: number): Keyframe[] {
  const steps = 24;
  return Array.from({ length: steps + 1 }, (_, i) => ({ offset: i / steps, opacity: 0.12 + 0.88 * lightAt(lon, lat, i / steps) }));
}

export const satellitesOf = (share: number) => Math.round(share * PLANETA_MOTION.satellites);

/** Latitude of an orbit's ground track at a longitude, for a satellite `phase` of a turn ahead. */
export const groundTrack = (lon: number, phase: number) => PLANETA_MOTION.inclination * Math.sin(((lon + 180) / 360) * 4 * Math.PI + phase * 2 * Math.PI);

/** A satellite once around the map (it leaves on the right, comes back on the left). */
export function satelliteKeyframes(index: number): Keyframe[] {
  const phase = noise(index, 3);
  const steps = 36;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const lon = -180 + (360 * i) / steps;
    const [x, y] = placeOf([lon, groundTrack(lon, phase)]);
    return { offset: i / steps, transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` };
  });
}
export const satelliteDelay = (index: number) => -PLANETA_MOTION.orbitSeconds * ((index * 0.618) % 1);

/** A pulse along a cable, and how long it takes. */
export function cableTrip(path: readonly Point[]): { frames: Keyframe[]; seconds: number } {
  const points = path.map(placeOf);
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let done = 0;
  const frames = points.map((p, i) => {
    if (i > 0) done += lengths[i - 1];
    return { offset: Math.min(1, done / total), transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)` };
  });
  return { frames, seconds: Math.max(1.2, total / PLANETA_MOTION.cableSpeed) };
}

/** Heat leaving through the infrared window. */
export const HEAT_WAVE: Keyframe[] = [
  { transform: 'translateY(0px)', opacity: 0 },
  { transform: 'translateY(-8px)', opacity: 0.9, offset: 0.25 },
  { transform: 'translateY(-34px)', opacity: 0 },
];

/** The lights in the porthole: a city spreads out from a few centers. */
export interface PortholeLight {
  x: number;
  y: number;
  r: number;
}
export const PORTHOLE_LIGHTS: readonly PortholeLight[] = Array.from({ length: 60 }, (_, i) => {
  const center = i % 5;
  const angle = noise(i, 7) * 2 * Math.PI;
  const away = noise(i, 11) ** 1.6 * 20;
  const r = PLANETA_LAYOUT.porthole.r;
  return { x: -r * 0.62 + center * r * 0.31 + Math.cos(angle) * away, y: 14 + (center % 2) * 20 + noise(center, 5) * 8 + Math.sin(angle) * away * 0.5, r: 0.8 + noise(i, 13) * 1.4 };
});

/** By hand, each click lights a few more; with the grid, all of them are on. */
export const lightsOn = (clicks: number, running: boolean) => (running ? PORTHOLE_LIGHTS.length : Math.min(PORTHOLE_LIGHTS.length, clicks * 5));

/** A click: a city flares up. */
export const FLARE: Keyframe[] = [
  { transform: 'scale(0.2)', opacity: 1 },
  { transform: 'scale(1)', opacity: 0.5, offset: 0.5 },
  { transform: 'scale(1.2)', opacity: 0 },
];
export const CLICK_SECONDS = 0.7;
