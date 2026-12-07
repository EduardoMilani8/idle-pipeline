import { describe, expect, it } from 'vitest';
import { FixedStepLoop } from './loop';

describe('FixedStepLoop', () => {
  it('runs whole 0.1 s steps and carries the remainder', () => {
    const steps: number[] = [];
    const loop = new FixedStepLoop((dt) => steps.push(dt));
    expect(loop.advance(0.016).steps).toBe(0);
    expect(loop.advance(0.1).steps).toBe(1); // 0.116 accumulated
    expect(loop.advance(0.084).steps).toBe(1); // 0.016 + 0.084 = 0.1
    expect(steps).toEqual([0.1, 0.1]);
  });

  it('does not lose time to float noise', () => {
    let count = 0;
    const loop = new FixedStepLoop(() => count++);
    for (let i = 0; i < 1000; i++) loop.advance(1 / 60);
    // 1000 frames at 60 fps = 16.67 s → 166 steps.
    expect(count).toBe(166);
  });

  it('caps the steps per call and reports the overflow as offline time', () => {
    let count = 0;
    const loop = new FixedStepLoop(() => count++, 0.1, 600);
    const result = loop.advance(100);
    expect(result.steps).toBe(600);
    expect(result.overflowSeconds).toBeCloseTo(40);
    expect(count).toBe(600);
  });

  it('ignores zero, negative and NaN elapsed time', () => {
    const loop = new FixedStepLoop(() => {
      throw new Error('should not step');
    });
    expect(loop.advance(0).steps).toBe(0);
    expect(loop.advance(-5).steps).toBe(0);
    expect(loop.advance(Number.NaN).steps).toBe(0);
  });
});
