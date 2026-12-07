// Guards the tuned balance: if someone changes a cost or effect in
// phases/phase1-cpu/balance.ts and breaks the pacing goals, this fails.
import { describe, expect, it } from 'vitest';
import { CPU } from '../phases/phase1-cpu/logic';
import { checkGoals, simulatePhase1 } from './pacing';

describe('Phase 1 pacing (same strategy as `npm run sim`)', () => {
  const result = simulatePhase1();

  it('meets every pacing goal', () => {
    for (const check of checkGoals(result)) expect(check.ok, `${check.label}: ${check.detail}`).toBe(true);
  });

  it('shows the "?" card before the phase completes', () => {
    expect(result.teaserSeconds).not.toBeNull();
    expect(result.teaserSeconds!).toBeLessThan(result.completeSeconds!);
  });

  it('buys every kind of upgrade during the phase', () => {
    const bought = new Set(result.rows.map((row) => row.upgradeId));
    for (const id of Object.values(CPU)) expect(bought.has(id), id).toBe(true);
  });

  it('starts with the oscillator, bought by clicking', () => {
    expect(result.rows[0].upgradeId).toBe(CPU.oscillator);
  });
});
