// Timing of the Era 5 animations, derived from the real stats:
//
// - The queue in front of the server grows and shrinks one request at a
//   time: at each event a request arrives (chance ρ ÷ (1 + ρ)) or one is
//   answered and leaves. That walk spends a share ∝ ρᵏ of the time with k
//   requests (a geometric distribution), so on average there are ρ ÷ (1 − ρ)
//   waiting, the queue of the formula, and the server is busy (one or more)
//   ρ of the time. A cycle plays half a walk forward and then back, so the
//   loop has no jump.
// - Packets travel along the cables, desk → row cable → concentrator →
//   server, faster with faster cabling. On a shared cable (bus, hub) some of
//   them collide halfway and are lost, more the busier the cable.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { noise } from '../shared-motion';

export const REDE_MOTION = {
  /** Slots in one cycle of the queue animation, seconds per slot, and arrivals or departures per slot. */
  slots: 40,
  slotSeconds: 0.35,
  eventsPerSlot: 2,
  /** The longest queue drawn. */
  maxQueue: 10,
  /** Packets on the cables at once, at most. */
  maxPackets: 8,
  /** Pixels per second along the cables, per cabling level (10 Mb/s … 10 Gb/s). */
  cableSpeed: [150, 230, 320, 420],
  /** Most of the packets that can collide on a shared cable, and how long the ✕ stays. */
  maxCollisionShare: 0.6,
  collisionHoldSeconds: 0.7,
} as const;

export type Point = readonly [number, number];

/**
 * The queue's walk, event by event: +1 with chance ρ ÷ (1 + ρ), else −1 (not
 * below 0). Its long-run share of time with k waiting is ∝ ρᵏ. Utilization at
 * or above 1 counts as 0,99 (a full queue); the walk stops growing at 50.
 */
export function queueWalk(utilization: number, events: number, start = 0, seed = 0): number[] {
  const rho = Math.min(Math.max(utilization, 0), 0.99);
  const up = rho / (1 + rho);
  let n = start;
  return Array.from({ length: events }, (_, i) => {
    n = noise(i, seed + 7) < up ? Math.min(50, n + 1) : Math.max(0, n - 1);
    return n;
  });
}

/**
 * How many requests wait in each slot of one cycle: half a walk (from the
 * average queue) forward, then back, so the loop has no jump.
 */
export function queueTimeline(utilization: number, slots: number = REDE_MOTION.slots, seed = 0): number[] {
  const rho = Math.min(Math.max(utilization, 0), 0.99);
  const start = Math.min(REDE_MOTION.maxQueue, Math.round(rho / (1 - rho)));
  const half = Math.ceil(slots / 2);
  const walk = queueWalk(rho, half * REDE_MOTION.eventsPerSlot, start, seed).filter((_, i) => i % REDE_MOTION.eventsPerSlot === 0);
  return [...walk, ...walk.slice(0, slots - half).reverse()];
}

/**
 * Moving along a broken line at `speed` px/s: one keyframe per corner, timed
 * by distance, then `holdSeconds` standing at the end. `arrive` is the share
 * of the cycle at which it gets there.
 */
export function pathTrip(points: readonly Point[], speed: number, holdSeconds = 0): { seconds: number; arrive: number; keyframes: Keyframe[] } {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const travel = Math.max(0.2, total / speed);
  const seconds = travel + holdSeconds;
  const arrive = travel / seconds;
  let done = 0;
  const keyframes: Keyframe[] = points.map((p, i) => {
    if (i > 0) done += lengths[i - 1];
    const along = total === 0 ? i / Math.max(1, points.length - 1) : done / total;
    return { offset: along * arrive, transform: `translate(${p[0]}px, ${p[1]}px)` };
  });
  if (holdSeconds > 0) keyframes.push({ offset: 1, transform: keyframes.at(-1)!.transform });
  return { seconds, arrive, keyframes };
}

/** How many packets to draw, from which desks, and which of them collide. */
export function packetPlan(computers: number, sharedCable: boolean, networkUtilization: number): { desk: number; collides: boolean }[] {
  const count = Math.min(REDE_MOTION.maxPackets, Math.max(1, Math.ceil(computers / 3)));
  const collisionShare = sharedCable ? Math.min(REDE_MOTION.maxCollisionShare, networkUtilization) : 0;
  return Array.from({ length: count }, (_, i) => ({
    desk: Math.floor((i * computers) / count),
    collides: noise(i, 99) < collisionShare,
  }));
}

/** A request carried by hand, from a desk to the server (a click): an arc. */
export function carriedKeyframes(from: Point, to: Point): Keyframe[] {
  const mid: Point = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 40];
  return [
    { transform: `translate(${from[0]}px, ${from[1]}px)`, opacity: 1 },
    { transform: `translate(${mid[0]}px, ${mid[1]}px)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${to[0]}px, ${to[1]}px)`, opacity: 1, offset: 0.92 },
    { transform: `translate(${to[0]}px, ${to[1]}px)`, opacity: 0 },
  ];
}

/** A collision: the ✕ shows from the moment the lost packet hits (`arrive`) to the end of its cycle. */
export function collisionKeyframes(arrive: number): Keyframe[] {
  return [{ opacity: 0 }, { opacity: 0, offset: arrive }, { opacity: 1, offset: Math.min(1, arrive + 0.02) }, { opacity: 1, offset: 0.95 }, { opacity: 0 }];
}

/** The lost packet itself disappears as it hits. */
export function lostKeyframes(arrive: number): Keyframe[] {
  return [{ opacity: 1 }, { opacity: 1, offset: arrive }, { opacity: 0, offset: Math.min(1, arrive + 0.02) }, { opacity: 0 }];
}
