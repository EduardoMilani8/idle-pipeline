// Timing of the Era 8 animations: one day of the city in 16 seconds, from
// midnight to midnight, driven by the same hours the rules compute (day.ts).
//
// - The night falls over the map and the homes light up, each group at its
//   own time.
// - In the hours the grid cannot hold, part of the groups go dark. They take
//   turns, like a real rolling blackout.
// - The cursor walks over the day's chart, and the batteries fill at dawn and
//   empty at the evening peak.
// - A packet goes from the computing to a home and back in a time that
//   follows the latency.
import type { Hour } from './day';
import { noise } from '../shared-motion';

export const CIDADE_MOTION = {
  daySeconds: 16,
  /** Groups of blocks that light up and go dark together. */
  groups: 12,
  /** The light needs two slots per hour. */
  slotsPerHour: 2,
  /** Seconds of a packet's round trip: at the lowest latency and per ms above it. */
  tripSeconds: { base: 0.7, perMs: 0.05 },
} as const;

/** How dark the sky is at hour h (0 … 24): 0 by day, 1 at night, with dawn and dusk. */
export function nightAt(h: number): number {
  const hour = ((h % 24) + 24) % 24;
  if (hour < 5) return 1;
  if (hour < 7) return (7 - hour) / 2;
  if (hour < 17.5) return 0;
  if (hour < 19) return (hour - 17.5) / 1.5;
  return 1;
}

/** The night over the map along the day (opacity up to `deepest`). */
export function nightKeyframes(deepest: number): Keyframe[] {
  return Array.from({ length: 49 }, (_, i) => ({ offset: i / 48, opacity: nightAt(i / 2) * deepest }));
}

/** Are the lights of this group on at hour h? On from the evening to bedtime, and a little before dawn. */
export function lightsOn(group: number, h: number): boolean {
  const evening = 17.5 + noise(group, 1) * 2;
  const bed = 21.5 + noise(group, 2) * 2.4;
  const wake = 5.5 + noise(group, 3) * 1;
  return (h >= evening && h < bed) || (h >= wake && h < 7);
}

/** Which groups are in the dark at this hour: as many as the share asks, taking turns. */
export function groupIsDark(group: number, hour: number, dark: number, groups: number = CIDADE_MOTION.groups): boolean {
  if (dark <= 0.005) return false;
  const out = Math.max(1, Math.round(dark * groups));
  return (group + hour * 5) % groups < out;
}

/** The day in slots: true where the group's lights are on (and there is power). */
export function lightSlots(group: number, hours: readonly Hour[]): boolean[] {
  const { slotsPerHour } = CIDADE_MOTION;
  return Array.from({ length: hours.length * slotsPerHour }, (_, i) => {
    const h = i / slotsPerHour;
    return lightsOn(group, h) && !groupIsDark(group, Math.floor(h), hours[Math.floor(h)].dark);
  });
}

/** The hours in which the group is in the dark. */
export const darkSlots = (group: number, hours: readonly Hour[]): boolean[] => hours.map((hour, h) => groupIsDark(group, h, hour.dark));

/** The cursor of the day's chart, from midnight to midnight. */
export const cursorKeyframes = (width: number): Keyframe[] => [{ transform: 'translateX(0px)' }, { transform: `translateX(${width}px)` }];

/** The battery's fill along the day (the charge at the end of each hour). */
export function chargeKeyframes(hours: readonly Hour[]): Keyframe[] {
  const last = hours.at(-1)!.charge;
  return [
    { offset: 0, transform: `scaleX(${last.toFixed(3)})` },
    ...hours.map((hour, i) => ({ offset: (i + 1) / hours.length, transform: `scaleX(${hour.charge.toFixed(3)})` })),
  ];
}

/** Seconds of a packet's trip to a home and back: longer with more latency. */
export function tripSeconds(latencyMs: number): number {
  return CIDADE_MOTION.tripSeconds.base + latencyMs * CIDADE_MOTION.tripSeconds.perMs;
}

/** There and back along a broken line, timed by distance. */
export function roundTrip(points: readonly (readonly [number, number])[]): Keyframe[] {
  const path = [...points, ...points.slice(0, -1).reverse()];
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let done = 0;
  return path.map((p, i) => {
    if (i > 0) done += lengths[i - 1];
    return { offset: Math.min(1, done / total), transform: `translate(${p[0]}px, ${p[1]}px)` };
  });
}

/** A click: a lamp flares and fades. */
export const LAMP_ON: Keyframe[] = [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }];
export const LAMP_SECONDS = 0.9;
