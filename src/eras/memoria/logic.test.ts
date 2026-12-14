import { describe, expect, it } from 'vitest';
import { createInitialState, hasFlag, type GameState } from '../../core/state';
import { MEMORIA_BALANCE as B } from './balance';
import { MEMORIA, MEMORIA_FLAGS, memoriaLogic, sqrtRule } from './logic';

function memory(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'memoria');
  state.levels = { [MEMORIA.controller]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = {}) => memoriaLogic.computeStats(state, inputs);

describe('Era 3: the memory hierarchy', () => {
  it("starts by hand: a click carries a whole word (the processor's width)", () => {
    const state = createInitialState(0, 'memoria');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    expect(memoriaLogic.clickBase!(state, {})).toBe(8); // 64 bits
    expect(memoriaLogic.clickBase!(state, { cpu: { clockHz: 5e6, ipc: 3, widthBits: 32, extraClockLevels: 0 } })).toBe(4);
  });

  it('with the controller alone, every access goes to the RAM', () => {
    const s = stats(memory());
    expect(s.clockHz).toBe(1);
    expect(s.averageCycles).toBe(B.ram.baseCycles);
    expect(s.bottleneck).toBe('ram');
    expect(s.production.toNumber()).toBeCloseTo((8 * 1) / B.ram.baseCycles); // 8 bytes per 4 cycles
  });

  it('adds up the time of each level for the accesses that reach it', () => {
    const s = stats(memory({ [MEMORIA.cache('l1')]: 1 }));
    const m1 = B.l1Misses.capacity + B.l1Misses.conflict + B.l1Misses.compulsory;
    expect(s.missRate.l1).toBeCloseTo(m1);
    expect(s.averageCycles).toBeCloseTo(1 + m1 * B.ram.baseCycles);
    expect(s.share.l1 + s.share.l2 + s.share.l3 + s.share.ram).toBeCloseTo(s.averageCycles);
  });

  it('follows the square-root rule: 4 × bigger, half the capacity misses', () => {
    expect(sqrtRule(0.2, 4, 1)).toBeCloseTo(0.1);
    const small = stats(memory({ [MEMORIA.cache('l1')]: 1 })).l1Misses.capacity;
    const big = stats(memory({ [MEMORIA.cache('l1')]: 3 })).l1Misses.capacity; // 4 KB
    expect(big).toBeCloseTo(small / 2);
  });

  it('splits the L1 misses in the 3 Cs, each cut by its own piece', () => {
    const plain = stats(memory({ [MEMORIA.cache('l1')]: 1 })).l1Misses;
    const ways = stats(memory({ [MEMORIA.cache('l1')]: 1, [MEMORIA.ways]: 1 })).l1Misses;
    const prefetch = stats(memory({ [MEMORIA.cache('l1')]: 1, [MEMORIA.prefetcher]: 1 })).l1Misses;
    expect(ways.conflict).toBeCloseTo(plain.conflict / 2);
    expect(ways.capacity).toBe(plain.capacity);
    expect(prefetch.compulsory).toBeLessThan(plain.compulsory);
    expect(prefetch.conflict).toBe(plain.conflict);
  });

  it('makes the RAM fall behind as the clock goes up (the memory wall)', () => {
    const slow = stats(memory({ [MEMORIA.cache('l1')]: 7 }));
    const fast = stats(memory({ [MEMORIA.cache('l1')]: 7, [MEMORIA.clock]: 20 }));
    expect(fast.ramCycles).toBeCloseTo(B.ram.baseCycles * fast.clockHz ** B.ram.exponent);
    expect(fast.averageCycles).toBeGreaterThan(slow.averageCycles);
    expect(fast.share.ram / fast.averageCycles).toBeGreaterThan(slow.share.ram / slow.averageCycles);
  });

  it('hides the RAM with the full hierarchy: the L1 becomes the biggest share', () => {
    const full = { [MEMORIA.cache('l1')]: 7, [MEMORIA.cache('l2')]: 7, [MEMORIA.cache('l3')]: 6, [MEMORIA.ways]: 3, [MEMORIA.prefetcher]: 3 };
    const s = stats(memory({ ...full, [MEMORIA.clock]: 20 }));
    expect(s.bottleneck).toBe('l1');
    expect(s.averageCycles).toBeLessThan(B.complete.maxAverageCycles);
  });

  it('uses the processor from the Tape-out: its width and the clock bought after the wall', () => {
    const plain = stats(memory());
    const better = stats(memory(), { cpu: { clockHz: 5e6, ipc: 3.3, widthBits: 64, extraClockLevels: 2 } });
    expect(better.cpuBonus).toBeCloseTo(1.25 ** 2);
    expect(better.production.div(plain.production).toNumber()).toBeCloseTo(1.25 ** 2);
  });

  it('ends (for now) with the L3 built and the average access within 1,5 cycles', () => {
    const almost = memory({ [MEMORIA.cache('l1')]: 7, [MEMORIA.cache('l2')]: 7, [MEMORIA.ways]: 3, [MEMORIA.prefetcher]: 3 });
    memoriaLogic.updateProgress(almost, stats(almost));
    expect(hasFlag(almost, MEMORIA_FLAGS.complete)).toBe(false); // no L3
    const done = memory({ [MEMORIA.cache('l1')]: 7, [MEMORIA.cache('l2')]: 7, [MEMORIA.cache('l3')]: 6, [MEMORIA.ways]: 3, [MEMORIA.prefetcher]: 3 });
    memoriaLogic.updateProgress(done, stats(done));
    expect(memoriaLogic.isComplete(done)).toBe(true);
  });
});
