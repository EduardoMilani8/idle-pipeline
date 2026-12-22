// Timing of the Era 7 animations, derived from the real stats:
//
// - The pen draws the run of now: the same model after a small part of its
//   tokens, then more, up to all of them (loss of P and f × D, at 6 × P × f × D
//   operations). It touches the frontier from above only at the end: the
//   frontier is the envelope of the runs, as in the Chinchilla paper.
// - Time along the curve is the compute already spent, so the loss falls fast
//   at first and then crawls, as in a real run. The whole curve takes longer
//   the longer the run takes on this campus: a slow pen means few GPUs.
// - The GPUs compute only the interconnect's share of the time; the rest they
//   wait for each other.
// - The weights move a lot at the start of a run and settle by its end.
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).
import { noise } from '../shared-motion';
import { IA_BALANCE as B } from './balance';
import { lossOf, OPS_RANGE, REDUCIBLE_RANGE } from './chart';
import { trainingOps } from './logic';

export const IA_MOTION = {
  /** Seconds the pen takes to draw a run of an hour or less, and one of 30 days. */
  draw: { min: 2, max: 8 },
  /** Seconds the finished curve stays, and then fades, before the next run. */
  holdSeconds: 1,
  fadeSeconds: 0.4,
  /** The curve starts at this share of the tokens. */
  firstShare: 1e-4,
  /** The GPUs: slots of their loop, and seconds per slot. */
  gpuSlots: 20,
  gpuSlotSeconds: 0.4,
  /** Moves of each weight along a run. */
  weightSteps: 12,
} as const;

/** Seconds to draw a run: by the logarithm of how long it takes, from an hour (or less) to 30 days. */
export function drawSeconds(trainingDays: number): number {
  const { min, max } = IA_MOTION.draw;
  const windowHours = B.trainingWindowSeconds / 3600;
  const share = Math.log(Math.max(1, trainingDays * 24)) / Math.log(windowHours);
  return min + (max - min) * Math.min(1, share);
}

/** The whole loop of the pen: draw, hold, fade. `draw` and `hold` are the offsets where those parts end. */
export function penCycle(trainingDays: number): { seconds: number; draw: number; hold: number } {
  const draw = drawSeconds(trainingDays);
  const seconds = draw + IA_MOTION.holdSeconds + IA_MOTION.fadeSeconds;
  return { seconds, draw: draw / seconds, hold: (draw + IA_MOTION.holdSeconds) / seconds };
}

export interface RunPoint {
  /** Share of the run's tokens (and so of its compute and its time) already seen, 0 … 1. */
  share: number;
  ops: number;
  loss: number;
}

/** The run of a model of P parameters on D tokens, from its first tokens to all of them; only what the chart shows. */
export function runCurve(params: number, tokens: number, architectureFactor: number, points = 33): RunPoint[] {
  const start = Math.log10(IA_MOTION.firstShare);
  return Array.from({ length: points }, (_, i) => {
    const share = 10 ** (start * (1 - i / (points - 1)));
    return { share, ops: trainingOps(params, tokens * share), loss: lossOf(params, tokens * share, architectureFactor) };
  }).filter(
    ({ share, ops, loss }) => share === 1 || (ops >= 10 ** OPS_RANGE.minLog && loss - B.law.floor <= REDUCIBLE_RANGE.max),
  );
}

export interface Trace {
  /** The curve as an SVG path, and its length. */
  d: string;
  length: number;
  /** Draws the line (stroke-dashoffset, for a dash as long as the path), holds it and fades it. */
  line: Keyframe[];
  /** Moves the nib (drawn at 0, 0) along the line. */
  nib: Keyframe[];
}

/** Turns a run into the pen's line and nib, with the chart's scales and the pen's loop. */
export function penTrace(
  run: readonly RunPoint[],
  x: (ops: number) => number,
  y: (loss: number) => number,
  cycle: { draw: number; hold: number },
): Trace {
  const at = run.map((point) => ({ share: point.share, x: x(point.ops), y: y(point.loss) }));
  const first = at[0].share;
  let length = 0;
  const steps = at.map((point, i) => {
    if (i > 0) length += Math.hypot(point.x - at[i - 1].x, point.y - at[i - 1].y);
    // the time is the compute spent: linear in the share of the tokens
    const time = first < 1 ? (point.share - first) / (1 - first) : 1;
    return { ...point, length, offset: time * cycle.draw };
  });
  const end = steps.at(-1)!;
  const move = (point: { x: number; y: number }) => `translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px)`;
  const fade = [
    { offset: cycle.hold, opacity: 1 },
    { offset: 1, opacity: 0 },
  ];
  return {
    d: at.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' '),
    length,
    line: [
      ...steps.map((step) => ({ offset: step.offset, strokeDashoffset: `${(length - step.length).toFixed(1)}`, opacity: 1 })),
      ...fade.map((frame) => ({ ...frame, strokeDashoffset: '0' })),
    ],
    nib: [
      ...steps.map((step) => ({ offset: step.offset, transform: move(step), opacity: 1 })),
      ...fade.map((frame) => ({ ...frame, transform: move(end) })),
    ],
  };
}

/** For each GPU square, the slots in which it waits for the others. On average, `efficiency` of them compute. */
export function gpuWaits(squares: number, efficiency: number): boolean[][] {
  const { gpuSlots } = IA_MOTION;
  const waits = Array.from({ length: squares }, () => Array<boolean>(gpuSlots).fill(true));
  for (let slot = 0; slot < gpuSlots; slot++) {
    // whole squares only: what does not fit in one slot goes to the next ones
    const total = (n: number) => Math.floor(n * squares * efficiency + 1e-9);
    const working = total(slot + 1) - total(slot);
    const order = waits.map((_, i) => i).sort((a, b) => noise(a, slot) - noise(b, slot));
    for (const i of order.slice(0, working)) waits[i][slot] = false;
  }
  return waits;
}

/** Where a weight sits after being adjusted by hand `moves` times, 0 (top) … 1 (bottom). */
export const weightAt = (weight: number, moves = 0) => 0.15 + 0.7 * noise(weight, 7 + moves);

/** How many times each weight was adjusted after that many clicks: one weight per click, in turns. */
export const weightMoves = (weight: number, weights: number, clicks: number) => Math.floor((clicks + weights - 1 - weight) / weights);

/** A weight along a run, in px from where it ends: big moves first, then smaller and smaller. */
export function weightKeyframes(weight: number, height: number, cycle: { draw: number }): Keyframe[] {
  const { weightSteps } = IA_MOTION;
  const end = weightAt(weight);
  const frames = Array.from({ length: weightSteps + 1 }, (_, step) => {
    const left = 1 - step / weightSteps;
    const target = 0.1 + 0.8 * noise(weight, 100 + step);
    return { offset: (step / weightSteps) * cycle.draw, transform: `translateY(${((target - end) * left * height).toFixed(1)}px)` };
  });
  return [...frames, { offset: 1, transform: 'translateY(0.0px)' }];
}

/** The run's dot after a click (one training step by hand): a hop down, less loss, and back. */
export const HOP: Keyframe[] = [
  { transform: 'translateY(0)' },
  { transform: 'translateY(12px)', offset: 0.3 },
  { transform: 'translateY(0)' },
];
export const HOP_SECONDS = 0.35;
