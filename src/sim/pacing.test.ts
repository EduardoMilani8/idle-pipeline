// Guards the tuned balance of every era: if someone changes a cost or effect
// in an era's balance.ts and breaks the pacing goals, this fails.
import { describe, expect, it } from 'vitest';
import { CPU } from '../eras/cpu/logic';
import { STATIONS } from '../eras/materia/balance';
import { MATERIA } from '../eras/materia/logic';
import { LAST_MASK, TRANSISTOR } from '../eras/transistor/logic';
import { MEMORIA } from '../eras/memoria/logic';
import type { MemoriaStats } from '../eras/memoria/stats';
import { computeStats } from '../core/engine';
import { COMPUTADOR } from '../eras/computador/logic';
import type { ComputadorStats } from '../eras/computador/stats';
import { computadorSetup, cpuSetup, datacenterSetup, materiaSetup, memoriaSetup, redeSetup, SIM_ERAS, transistorSetup } from './eras';
import { DATACENTER } from '../eras/datacenter/logic';
import { REDE } from '../eras/rede/logic';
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

describe('Era 1 · Transistor, in detail', () => {
  const result = simulateEra(transistorSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);

  it('starts with the automatic shutter, bought by switching the light by hand', () => {
    expect(result.rows[0].upgradeId).toBe(TRANSISTOR.shutter);
  });

  it('goes through every mask, the 4-bit ALU only in the last part of the era', () => {
    const masks = bought(TRANSISTOR.mask);
    expect(masks).toHaveLength(LAST_MASK);
    expect(masks[2].time).toBeLessThan(result.doneSeconds! * 0.25); // NOT, NAND, XOR early
    expect(masks.at(-1)!.time).toBeGreaterThan(result.doneSeconds! * 0.7);
  });

  it('cleans the room along the era, and shrinks the transistors to at least 3 µm', () => {
    expect(bought(TRANSISTOR.cleanroom).length).toBeGreaterThanOrEqual(4);
    expect(bought(TRANSISTOR.lens).length).toBeGreaterThanOrEqual(3);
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

describe('Era 3 · Memória, in detail', () => {
  const setup = memoriaSetup();
  const result = simulateEra(setup);
  const first = (id: string) => result.rows.find((row) => row.upgradeId === id);

  it('starts with the memory controller, bought by carrying words by hand', () => {
    expect(result.rows[0].upgradeId).toBe(MEMORIA.controller);
  });

  it('builds the hierarchy along the era: L1 first, then L2, then L3', () => {
    expect(first(MEMORIA.cache('l1'))!.time).toBeLessThan(60);
    expect(first(MEMORIA.cache('l2'))!.time).toBeLessThan(first(MEMORIA.cache('l3'))!.time);
    expect(first(MEMORIA.cache('l3'))!.time).toBeGreaterThan(result.doneSeconds! * 0.4);
    for (const id of [MEMORIA.ways, MEMORIA.prefetcher, MEMORIA.channels]) expect(first(id), id).toBeDefined();
  });

  it('ends with the RAM hidden: the L1 is where the time goes', () => {
    const stats = computeStats(result.finalState, [setup.logic]) as MemoriaStats;
    expect(stats.bottleneck).toBe('l1');
  });
});

describe('Era 4 · Computador, in detail', () => {
  const setup = computadorSetup();
  const result = simulateEra(setup);
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);

  it('starts with the batch monitor, bought by typing commands by hand', () => {
    expect(result.rows[0].upgradeId).toBe(COMPUTADOR.monitor);
  });

  it('goes through every level of the operating system along the era, and the disks later', () => {
    const os = bought(COMPUTADOR.os);
    expect(os).toHaveLength(3);
    expect(os[0].time).toBeLessThan(result.doneSeconds! * 0.2);
    expect(os[2].time).toBeLessThan(result.doneSeconds! * 0.7);
    expect(bought(COMPUTADOR.disk).length).toBeGreaterThanOrEqual(2);
  });

  it('shows Wirth\u2019s law: some new programs leave fewer of them in memory, and RAM brings them back', () => {
    const fewer = result.rows.filter((row, i) => row.upgradeId === COMPUTADOR.programs && i > 0 && row.detail.includes(' n  1/'));
    expect(fewer.length).toBeGreaterThan(0);
    expect(bought(COMPUTADOR.ram).length).toBeGreaterThanOrEqual(6);
  });

  it('ends with the CPU busy most of the time', () => {
    const stats = computeStats(result.finalState, [setup.logic]) as ComputadorStats;
    expect(stats.utilization).toBeGreaterThanOrEqual(0.9);
  });
});

describe('Era 5 · Rede local, in detail', () => {
  const result = simulateEra(redeSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const switchAt = bought(REDE.topology).find((row) => row.level === 2)!.time;

  it('starts with the coaxial cable, bought by carrying packets by hand', () => {
    expect(result.rows[0].upgradeId).toBe(REDE.cable);
  });

  it('holds back on computers while they share one cable, and fills the room after the switch', () => {
    const before = bought(REDE.computers).filter((row) => row.time < switchAt).length;
    const after = bought(REDE.computers).filter((row) => row.time >= switchAt).length;
    expect(after).toBeGreaterThan(before * 2);
  });

  it('keeps buying server as the services push it past the knee', () => {
    expect(bought(REDE.server).length).toBeGreaterThanOrEqual(20);
  });

  it('goes online in the last part of the era', () => {
    expect(bought(REDE.internet)[0].time).toBeGreaterThan(result.doneSeconds! * 0.6);
  });
});

describe('Era 6 · Datacenter, in detail', () => {
  const result = simulateEra(datacenterSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);

  it('starts with the first rack, bought by plugging cables by hand', () => {
    expect(result.rows[0].upgradeId).toBe(DATACENTER.rack);
  });

  it('runs into each limit along the era: the servers bought, the power and the network', () => {
    for (const limit of ['(comp)', '(enrg)', '(rede)']) expect(result.rows.some((row) => row.detail.includes(limit)), limit).toBe(true);
    expect(bought(DATACENTER.network).length).toBeGreaterThanOrEqual(3);
    expect(bought(DATACENTER.cooling).length).toBeGreaterThanOrEqual(1);
  });

  it('raises the ceiling all along the era, the last level at the end', () => {
    const parallel = bought(DATACENTER.parallel);
    expect(parallel).toHaveLength(10);
    expect(parallel[4].time).toBeLessThan(result.doneSeconds! * 0.6);
    expect(parallel.at(-1)!.time).toBeCloseTo(result.doneSeconds!, 0);
  });
});
