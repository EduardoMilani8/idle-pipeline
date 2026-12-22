import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../core/state';
import { IA_BALANCE as B } from './balance';
import { lossOf, xOf, yOf } from './chart';
import { IA_DEBUG } from './debug';
import { iaLogic } from './logic';
import { drawSeconds, gpuWaits, IA_MOTION, penCycle, penTrace, runCurve, weightAt, weightKeyframes, weightMoves } from './motion';

const statsOf = (levels: Record<string, number>) => {
  const state = createInitialState(0, 'ia');
  state.levels = { ...levels };
  return iaLogic.computeStats(state, {});
};
const x = (ops: number) => xOf(ops) * 540;
const y = (loss: number) => (1 - yOf(loss)) * 380;

describe('Era 7 motion: the pen draws the run of now', () => {
  it('goes down all the way and ends at the run of now', () => {
    for (const levels of [{}, IA_DEBUG.middle, IA_DEBUG.end]) {
      const stats = statsOf(levels);
      const run = runCurve(stats.params, stats.tokens, stats.architectureFactor);
      expect(run.length).toBeGreaterThan(5);
      for (let i = 1; i < run.length; i++) {
        expect(run[i].loss).toBeLessThan(run[i - 1].loss);
        expect(run[i].ops).toBeGreaterThan(run[i - 1].ops);
      }
      expect(run.at(-1)!.loss).toBeCloseTo(stats.loss);
      expect(run.at(-1)!.ops / stats.trainingOps).toBeCloseTo(1);
    }
  });

  it('touches the frontier only at the end: before that, the same compute trains a smaller model better', () => {
    const stats = statsOf(IA_DEBUG.end);
    for (const { share, ops, loss } of runCurve(stats.params, stats.tokens, stats.architectureFactor)) {
      const params = Math.sqrt(ops / 120);
      const frontier = lossOf(params, 20 * params, stats.architectureFactor);
      if (share < 0.5) expect(loss).toBeGreaterThan(frontier);
      if (share === 1) expect(loss).toBeCloseTo(frontier);
    }
  });

  it('is slower the longer the run takes: 2 s for minutes, 8 s for the whole 30 days', () => {
    expect(drawSeconds(3 / 1440)).toBe(2);
    expect(drawSeconds(1 / 24)).toBe(2);
    expect(drawSeconds(1)).toBeGreaterThan(drawSeconds(0.3));
    expect(drawSeconds(30)).toBeCloseTo(8);
    expect(drawSeconds(300)).toBe(8);
  });

  it('spends the time as the run spends its compute: half the time, half the tokens', () => {
    const stats = statsOf(IA_DEBUG.end);
    const cycle = penCycle(stats.trainingDays);
    const run = runCurve(stats.params, stats.tokens, stats.architectureFactor);
    const trace = penTrace(run, x, y, cycle);
    run.forEach((point, i) => expect((trace.nib[i].offset as number) / cycle.draw).toBeCloseTo(point.share, 3));
  });

  it('draws the whole line, holds it and fades it, with offsets in order', () => {
    const stats = statsOf(IA_DEBUG.middle);
    const cycle = penCycle(stats.trainingDays);
    const { line, nib, length } = penTrace(runCurve(stats.params, stats.tokens, stats.architectureFactor), x, y, cycle);
    for (const frames of [line, nib]) {
      const offsets = frames.map((f) => f.offset as number);
      expect(offsets[0]).toBe(0);
      expect(offsets.at(-1)).toBe(1);
      for (let i = 1; i < offsets.length; i++) expect(offsets[i]).toBeGreaterThanOrEqual(offsets[i - 1]);
    }
    expect(Number(line[0].strokeDashoffset)).toBeCloseTo(length, 0);
    expect(Number(line.at(-3)!.strokeDashoffset)).toBe(0);
    expect(line.at(-1)!.opacity).toBe(0);
    expect(nib.at(-1)!.transform).toBe(`translate(${x(stats.trainingOps).toFixed(1)}px, ${y(stats.loss).toFixed(1)}px)`);
  });
});

describe('Era 7 motion: the GPUs and the weights', () => {
  it('has the interconnect\u2019s share of the GPUs computing, on average', () => {
    for (const efficiency of B.interconnect.efficiency) {
      for (const squares of [1, 4, 64]) {
        const waits = gpuWaits(squares, efficiency).flat();
        const working = waits.filter((wait) => !wait).length / waits.length;
        expect(Math.abs(working - efficiency)).toBeLessThanOrEqual(1 / IA_MOTION.gpuSlots);
      }
    }
  });

  it('settles the weights: big moves at the start of a run, none at the end', () => {
    const moves = weightKeyframes(3, 56, { draw: 0.8 }).map((f) => Math.abs(Number(/\((-?[\d.]+)px/.exec(f.transform as string)![1])));
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    expect(mean(moves.slice(0, 4))).toBeGreaterThan(mean(moves.slice(8, 12)));
    expect(moves.at(-1)).toBe(0);
  });

  it('adjusts one weight per click, in turns', () => {
    const moves = (clicks: number) => Array.from({ length: 8 }, (_, i) => weightMoves(i, 8, clicks));
    expect(moves(0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(moves(1)).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
    expect(moves(10)).toEqual([2, 2, 1, 1, 1, 1, 1, 1]);
    expect(weightAt(0, 1)).not.toBe(weightAt(0, 0));
  });
});
