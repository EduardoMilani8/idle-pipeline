import { describe, expect, it } from 'vitest';
import {
  MOTION,
  cycleSeconds,
  executeFraction,
  packetKeyframes,
  pipelineTiming,
  pulseSeconds,
  tokenKeyframes,
  tokenTravel,
  waitFraction,
} from './motion';

const offsets = (frames: Keyframe[]) => frames.map((f) => f.offset as number);

describe('animation timing', () => {
  it('pulses at the real clock while it is slow, then caps', () => {
    expect(pulseSeconds(1)).toBe(1);
    expect(pulseSeconds(1.6)).toBeCloseTo(0.625);
    expect(pulseSeconds(1e6)).toBe(MOTION.minPulseSeconds);
    expect(pulseSeconds(0)).toBe(MOTION.maxPulseSeconds);
  });

  it('speeds the instructions up from 4 s at 1 Hz to 0,9 s at 1 MHz and beyond', () => {
    expect(cycleSeconds(1)).toBeCloseTo(4);
    expect(cycleSeconds(1e3)).toBeLessThan(cycleSeconds(1));
    expect(cycleSeconds(1e6)).toBeCloseTo(0.9);
    expect(cycleSeconds(1e9)).toBeCloseTo(0.9);
  });

  it('makes instructions wait longer at IF as memory efficiency drops', () => {
    expect(waitFraction(1)).toBeCloseTo(MOTION.minWait);
    expect(waitFraction(0.4)).toBeGreaterThan(waitFraction(0.9));
    expect(waitFraction(0)).toBeCloseTo(MOTION.maxWait);
  });

  it('sends instructions to the last stage bought', () => {
    expect(tokenTravel(1)).toBe(MOTION.minTravel);
    expect(tokenTravel(3)).toBe(188);
    expect(tokenTravel(5)).toBe(376);
  });
});

describe('keyframes', () => {
  const isSorted = (values: number[]) => values.every((v, i) => i === 0 || v >= values[i - 1]);

  it('keeps offsets ordered inside [0, 1] for every efficiency', () => {
    for (const efficiency of [1, 0.8, 0.5, 0.2, 0]) {
      const wait = waitFraction(efficiency);
      for (const frames of [tokenKeyframes(wait, 376), packetKeyframes(wait)]) {
        const values = offsets(frames);
        expect(isSorted(values), values.join()).toBe(true);
        expect(values[0]).toBe(0);
        expect(values[values.length - 1]).toBe(1);
      }
    }
  });

  it('brings the packet back before the instruction leaves IF', () => {
    const wait = waitFraction(0.5);
    const backAt = offsets(packetKeyframes(wait))[3];
    expect(backAt).toBeLessThan(wait);
  });
});

describe('pipeline timing', () => {
  it('has one instruction in flight per stage, evenly spread', () => {
    const timing = pipelineTiming(100, 1, 5);
    expect(timing.inFlight).toBe(5);
    expect(timing.delays).toHaveLength(5);
    expect(timing.delays[1] - timing.delays[0]).toBeCloseTo(-timing.cycle / 5);
  });

  it('flashes the ALU when an instruction reaches EX', () => {
    const timing = pipelineTiming(1e5, 0.7, 5);
    const step = timing.cycle / timing.inFlight;
    // Peak happens at half the ALU period, measured from its (negative) delay.
    const peak = timing.alu.delay + step / 2;
    const atEx = executeFraction(timing.wait, 5) * timing.cycle;
    const diff = (((atEx - peak) % step) + step) % step;
    expect(Math.min(diff, step - diff)).toBeLessThan(1e-9);
    expect(timing.alu.delay).toBeLessThanOrEqual(0);
    expect(timing.alu.delay).toBeGreaterThan(-step);
  });
});
