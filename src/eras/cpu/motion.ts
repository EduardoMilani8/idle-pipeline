// Timing of the Phase 1 animations, derived from the real stats so the
// drawing tells the truth about the formula:
//
// - The crystal pulses at the real clock frequency while it is slow enough to
//   see (1 Hz, 1,6 Hz…), then caps at a readable speed.
// - Instructions wait at IF while a packet goes to memory and back. The wait
//   grows as memory efficiency drops: the memory wall becomes visible.
// - One instruction in flight per pipeline stage (1 stage = no pipelining).
//
// Pure functions, no DOM: the keyframes are plain objects for the Web
// Animations API (element.animate).

export const MOTION = {
  /** Instruction cycle on screen (seconds) at 1 Hz and at `fastAtHz`. */
  slowCycleSeconds: 4,
  fastCycleSeconds: 0.9,
  fastAtHz: 1e6,
  /** The crystal follows the real clock between these periods (seconds). */
  minPulseSeconds: 0.12,
  maxPulseSeconds: 1.2,
  /** Share of the cycle an instruction waits at IF, from efficiency 1 to 0. */
  minWait: 0.2,
  maxWait: 0.8,
  /** Distance between pipeline stage centres in the drawing. */
  stagePitch: 94,
  /** With a single stage the instruction still moves a little. */
  minTravel: 28,
  /** From the IF box to the memory, along the bus. */
  busLength: 176,
} as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How long one instruction takes to cross the drawing. Faster clock, faster dots. */
export function cycleSeconds(clockHz: number): number {
  const { slowCycleSeconds: slow, fastCycleSeconds: fast, fastAtHz } = MOTION;
  if (!(clockHz > 0)) return slow;
  const progress = clamp(Math.log10(Math.max(clockHz, 1)) / Math.log10(fastAtHz), 0, 1);
  return slow * (fast / slow) ** progress;
}

/** Period of the crystal pulse and of the square wave: the real one, within limits. */
export function pulseSeconds(clockHz: number): number {
  if (!(clockHz > 0)) return MOTION.maxPulseSeconds;
  return clamp(1 / clockHz, MOTION.minPulseSeconds, MOTION.maxPulseSeconds);
}

/** Share of the cycle spent waiting for memory at IF. */
export function waitFraction(memEfficiency: number): number {
  const efficiency = clamp(memEfficiency, 0, 1);
  return MOTION.minWait + (MOTION.maxWait - MOTION.minWait) * (1 - efficiency);
}

/** How far an instruction travels: to the centre of the last stage bought. */
export function tokenTravel(stages: number): number {
  return Math.max(MOTION.minTravel, (stages - 1) * MOTION.stagePitch);
}

/** Instructions: appear at IF, wait for memory, then cross the stages and fade. */
export function tokenKeyframes(wait: number, travel: number): Keyframe[] {
  return [
    { offset: 0, transform: 'translateX(0px)', opacity: 0 },
    { offset: 0.06, opacity: 1 },
    { offset: wait, transform: 'translateX(0px)' },
    { offset: 0.92, opacity: 1 },
    { offset: 1, transform: `translateX(${travel}px)`, opacity: 0 },
  ];
}

/** Memory packet: goes along the bus to memory and back while the instruction waits. */
export function packetKeyframes(wait: number): Keyframe[] {
  const out = wait * 0.45;
  const back = wait * 0.9;
  return [
    { offset: 0, transform: 'translateX(0px)', opacity: 0 },
    { offset: 0.02, opacity: 1 },
    { offset: out, transform: `translateX(${-MOTION.busLength}px)` },
    { offset: back, transform: 'translateX(0px)', opacity: 1 },
    { offset: Math.min(back + 0.02, 1), opacity: 0 },
    { offset: 1, transform: 'translateX(0px)', opacity: 0 },
  ];
}

/** ALU glow, one flash per instruction. Peak at half of its period. */
export const ALU_KEYFRAMES: Keyframe[] = [
  { offset: 0, fillOpacity: 0 },
  { offset: 0.3, fillOpacity: 0 },
  { offset: 0.5, fillOpacity: 0.3 },
  { offset: 0.75, fillOpacity: 0 },
  { offset: 1, fillOpacity: 0 },
];

/** Share of the cycle when an instruction passes the EX stage (where the ALU works). */
export function executeFraction(wait: number, stages: number): number {
  const travel = tokenTravel(stages);
  const exDistance = stages >= 3 ? 2 * MOTION.stagePitch : travel / 2;
  return wait + (1 - wait) * (exDistance / travel);
}

export interface PipelineTiming {
  /** Seconds per instruction cycle. */
  cycle: number;
  wait: number;
  travel: number;
  /** Instructions in flight per pipeline line (= stages). */
  inFlight: number;
  /** Start offset (seconds, ≤ 0) of instruction i. */
  delays: number[];
  /** ALU flash: one per instruction, aligned with EX. */
  alu: { duration: number; delay: number };
}

export function pipelineTiming(clockHz: number, memEfficiency: number, stages: number): PipelineTiming {
  const cycle = cycleSeconds(clockHz);
  const wait = waitFraction(memEfficiency);
  const inFlight = Math.max(1, stages);
  const step = cycle / inFlight;
  const delays = Array.from({ length: inFlight }, (_, i) => -i * step);

  // Peak of the ALU flash (half its period) must land when instruction 0 is at EX.
  const peakAt = executeFraction(wait, stages) * cycle;
  const aluDelay = ((((peakAt - step / 2) % step) + step) % step) - step;

  return { cycle, wait, travel: tokenTravel(stages), inFlight, delays, alu: { duration: step, delay: aluDelay } };
}
