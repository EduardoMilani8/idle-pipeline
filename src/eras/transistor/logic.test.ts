import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../../core/state';
import { WAFER } from '../pieces';
import { MASKS, TRANSISTOR_BALANCE as B } from './balance';
import { bestMask, circuitYield, LAST_MASK, maskValue, TRANSISTOR, transistorLogic } from './logic';

const ALU = MASKS[LAST_MASK].transistors;

function fab(levels: Record<string, number> = {}): GameState {
  const state = createInitialState(0, 'transistor');
  state.levels = { [TRANSISTOR.shutter]: 1, ...levels };
  return state;
}
const stats = (state: GameState, inputs = {}) => transistorLogic.computeStats(state, inputs);

describe('Era 1: printing transistors with light', () => {
  it('starts by hand: no production until the automatic shutter', () => {
    const state = createInitialState(0, 'transistor');
    expect(stats(state).manual).toBe(true);
    expect(stats(state).production.toNumber()).toBe(0);
    // with the shutter: 1 exposure/s × 1 copy × a 1-transistor mask × its yield
    expect(stats(fab()).production.toNumber()).toBeCloseTo(circuitYield(1, B.cleanroom.defectsPerTransistor[0]));
  });

  it('only counts circuits that came out whole (Poisson yield)', () => {
    expect(circuitYield(20, 0.05)).toBeCloseTo(Math.exp(-1));
    // a bigger circuit is not always better: with 1 defect in 20, ~20 transistors is the best size
    expect(maskValue(20, 0.05)).toBeGreaterThan(maskValue(16, 0.05));
    expect(maskValue(20, 0.05)).toBeGreaterThan(maskValue(36, 0.05));
    expect(maskValue(ALU, 0.05)).toBeLessThan(0.01);
  });

  it('uses the mask that yields the most among those bought', () => {
    const dirty = B.cleanroom.defectsPerTransistor[0];
    expect(MASKS[bestMask(5, dirty)].id).toBe('meioSomador'); // the flip-flop does not pay off yet
    expect(MASKS[bestMask(LAST_MASK, dirty)].id).toBe('meioSomador');
    // a cleaner room makes the bigger masks pay off
    const s = stats(fab({ [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.cleanroom]: 4 }));
    expect(MASKS[s.mask].id).toBe('ula4');
  });

  it('gets more copies per exposure as the lens shrinks the transistors (Moore)', () => {
    expect(stats(fab()).copies).toBe(1);
    expect(stats(fab({ [TRANSISTOR.lens]: 3 })).copies).toBeCloseTo((10 / 3) ** 2);
    expect(stats(fab({ [TRANSISTOR.lens]: 3 })).featureUm).toBe(3);
  });

  it('uses the wafer from Era 0: purer silicon, fewer defects; a bigger wafer, more copies', () => {
    const plain = stats(fab());
    const better = stats(fab(), { materia: { nines: 11, waferMm: 450 } });
    expect(better.defectsPerTransistor).toBeCloseTo(plain.defectsPerTransistor * WAFER.defectsPerExtraNine ** 2);
    expect(better.copies).toBeCloseTo(2.25);
    // the minimum wafer, or none at all, changes nothing
    expect(stats(fab(), { materia: { nines: 9, waferMm: 300 } }).production.eq(plain.production)).toBe(true);
  });
});

describe('Era 1: the way out (integrated circuit)', () => {
  const ready = (state: GameState) => transistorLogic.transition!.isReady(state, stats(state, state.results));

  it('needs the 4-bit ALU working at least half the time, on a 3 µm process', () => {
    const alu = { [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.lens]: B.lens.requiredLevel };
    expect(ready(fab({ ...alu, [TRANSISTOR.cleanroom]: 4 }))).toBe(false); // class 10: 41%
    expect(ready(fab({ ...alu, [TRANSISTOR.cleanroom]: 5 }))).toBe(true); // class 1: 64%
    expect(ready(fab({ [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.cleanroom]: 5, [TRANSISTOR.lens]: 2 }))).toBe(false); // 6 µm
    expect(ready(fab({ [TRANSISTOR.mask]: LAST_MASK - 1, [TRANSISTOR.cleanroom]: 5, [TRANSISTOR.lens]: 3 }))).toBe(false);
  });

  it('lets a purer wafer stand in for the last clean room level', () => {
    const state = fab({ [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.lens]: 3, [TRANSISTOR.cleanroom]: 4 });
    state.results = { materia: { nines: 11, waferMm: 300 } };
    expect(ready(state)).toBe(true);
    expect(transistorLogic.isComplete(state)).toBe(true);
  });

  it('freezes the process size as the piece for the processor', () => {
    const state = fab({ [TRANSISTOR.mask]: LAST_MASK, [TRANSISTOR.lens]: 4, [TRANSISTOR.cleanroom]: 5 });
    expect(transistorLogic.transition!.result(state, stats(state))).toEqual({ featureUm: 1.5 });
  });
});
