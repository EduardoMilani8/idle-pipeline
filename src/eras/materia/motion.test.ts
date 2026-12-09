import { describe, expect, it } from 'vitest';
import { STATIONS, type Station } from './balance';
import { beltSeconds, MATERIA_MOTION, pieceKeyframes, pileGrains, PIECE_COLORS } from './motion';

const capacities = (values: number[]) => Object.fromEntries(STATIONS.map((s, i) => [s, values[i]])) as Record<Station, number>;

describe('Era 0 motion', () => {
  it('runs the belt faster as production grows, within limits', () => {
    expect(beltSeconds(0)).toBe(MATERIA_MOTION.slowSeconds);
    expect(beltSeconds(0.5)).toBe(MATERIA_MOTION.slowSeconds);
    expect(beltSeconds(100)).toBeLessThan(beltSeconds(10));
    expect(beltSeconds(1e4)).toBeCloseTo(MATERIA_MOTION.fastSeconds);
    expect(beltSeconds(1e9)).toBeCloseTo(MATERIA_MOTION.fastSeconds);
  });

  it('piles material in front of the bottleneck when the stations before it are faster', () => {
    // extraction is the bottleneck: nothing before it
    expect(pileGrains(capacities([1, 2, 2, 2, 2]), 'extracao')).toBe(0);
    // purification is 4× slower than the slowest station before it: two doublings
    expect(pileGrains(capacities([8, 10, 2, 9, 9]), 'purificacao')).toBe(7);
    // a tie: nothing waits
    expect(pileGrains(capacities([2, 2, 2, 9, 9]), 'purificacao')).toBe(0);
    // a huge surplus: capped
    expect(pileGrains(capacities([1e6, 1e6, 1e6, 1e6, 1]), 'fatiamento')).toBe(MATERIA_MOTION.maxGrains);
  });

  it('turns sand into raw silicon after the furnace and polysilicon after the purification', () => {
    const frames = pieceKeyframes(0, 1000, { extracao: 100, forno: 300, purificacao: 500, cristal: 700, fatiamento: 900 });
    const offsets = frames.map((f) => f.offset as number);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    const colourAt = (offset: number) => frames.filter((f) => f.fill && (f.offset as number) <= offset).at(-1)?.fill;
    expect(colourAt(0.2)).toBe(PIECE_COLORS.sand);
    expect(colourAt(0.4)).toBe(PIECE_COLORS.raw);
    expect(colourAt(0.8)).toBe(PIECE_COLORS.poly);
    expect(frames.at(-1)?.transform).toBe('translateX(1000px)');
  });
});
