// Guards the tuned balance of every era: if someone changes a cost or effect
// in an era's balance.ts and breaks the pacing goals, this fails.
import { describe, expect, it } from 'vitest';
import { CPU } from '../eras/cpu/logic';
import { STATIONS } from '../eras/materia/balance';
import { MATERIA } from '../eras/materia/logic';
import { cpuSetup, materiaSetup, SIM_ERAS } from './eras';
import { checkGoals, simulateEra } from './pacing';

describe.each(SIM_ERAS().map((setup) => [setup.label, setup] as const))('%s pacing (same as `npm run sim`)', (_label, setup) => {
  const result = simulateEra(setup);

  it('meets every pacing goal', () => {
    for (const check of checkGoals(result, setup.goals)) expect(check.ok, `${check.label}: ${check.detail}`).toBe(true);
  });
});

describe('Era 0 · Matéria-prima, in detail', () => {
  const result = simulateEra(materiaSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);

  it('starts with the conveyor, bought by digging by hand', () => {
    expect(result.rows[0].upgradeId).toBe(MATERIA.conveyor);
  });

  it('upgrades every station several times as the bottleneck moves around', () => {
    for (const station of STATIONS) expect(bought(MATERIA.station(station)).length, station).toBeGreaterThanOrEqual(5);
  });

  it('raises the purity along the era, not all at the end', () => {
    const purity = bought(MATERIA.purity);
    expect(purity).toHaveLength(7);
    expect(purity[3].time).toBeLessThan(result.doneSeconds! * 0.7);
  });
});

describe('Era 2 · Processador, in detail', () => {
  const result = simulateEra(cpuSetup());

  it('shows the "?" card before the era completes', () => {
    const teaser = result.milestones['card "?" (Cache)'];
    expect(teaser).not.toBeNull();
    expect(teaser!).toBeLessThan(result.doneSeconds!);
  });

  it('buys every kind of upgrade during the era', () => {
    const bought = new Set(result.rows.map((row) => row.upgradeId));
    for (const id of Object.values(CPU)) expect(bought.has(id), id).toBe(true);
  });

  it('starts with the oscillator, bought by clicking', () => {
    expect(result.rows[0].upgradeId).toBe(CPU.oscillator);
  });
});
