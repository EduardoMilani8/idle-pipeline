import { describe, expect, it } from 'vitest';
import { fieldSide, flashSeconds, stepperKeyframes, stepperPath, TRANSISTOR_MOTION } from './motion';

describe('Era 1 motion', () => {
  it('flashes at the real rate while it is slow enough to see', () => {
    expect(flashSeconds(0)).toBe(TRANSISTOR_MOTION.maxFlashSeconds);
    expect(flashSeconds(1)).toBe(1);
    expect(flashSeconds(2)).toBe(0.5);
    expect(flashSeconds(1e6)).toBe(TRANSISTOR_MOTION.minFlashSeconds);
  });

  it('exposes a bigger field as the lens gives more copies per exposure', () => {
    expect(fieldSide(1)).toBe(1);
    expect(fieldSide(2.78)).toBe(2); // 6 µm
    expect(fieldSide(11.1)).toBe(3); // 3 µm
    expect(fieldSide(156)).toBe(TRANSISTOR_MOTION.maxFieldSide);
  });

  it('walks the wafer in a serpentine and skips fields with no chip', () => {
    const all = () => true;
    expect(stepperPath(4, 2, all)).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 2 },
      { row: 2, col: 2 },
      { row: 2, col: 0 },
    ]);
    // only the top-left chip exists
    expect(stepperPath(4, 2, (r, c) => r === 0 && c === 0)).toEqual([{ row: 0, col: 0 }]);
  });

  it('jumps the field from one position to the next and back to the start', () => {
    const frames = stepperKeyframes([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ]);
    expect(frames.map((f) => f.offset)).toEqual([0, 0.5, 1]);
    expect(frames.every((f) => f.easing === 'steps(1, end)')).toBe(true);
    expect(frames.at(-1)!.transform).toBe(frames[0].transform);
  });
});
