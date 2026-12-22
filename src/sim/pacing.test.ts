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
import { cidadeSetup, continenteSetup, computadorSetup, cpuSetup, datacenterSetup, iaSetup, materiaSetup, memoriaSetup, orbitaSetup, planetaSetup, redeSetup, SIM_ERAS, transistorSetup } from './eras';
import { DATACENTER } from '../eras/datacenter/logic';
import { IA } from '../eras/ia/logic';
import { ORBITA } from '../eras/orbita/logic';
import { PLANETA } from '../eras/planeta/logic';
import { CONTINENTE } from '../eras/continente/logic';
import { CIDADE } from '../eras/cidade/logic';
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

describe('Era 7 · IA, in detail', () => {
  const result = simulateEra(iaSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const days = (row: { detail: string }) => Number(/dias +([0-9.]+)/.exec(row.detail)![1]);

  it('starts with the training script, bought by adjusting the weights by hand', () => {
    expect(result.rows[0].upgradeId).toBe(IA.script);
  });

  it('grows the model and the data together, ending at about 20 tokens per parameter (Chinchilla)', () => {
    expect(bought(IA.params).length).toBeGreaterThanOrEqual(12);
    expect(bought(IA.data).length).toBeGreaterThanOrEqual(12);
    const ratio = Number(/t\/p +([0-9.]+)/.exec(result.rows.at(-1)!.detail)![1]);
    expect(ratio).toBeGreaterThanOrEqual(10);
    expect(ratio).toBeLessThanOrEqual(40);
  });

  it('reaches the Transformer near the end, after the other architectures', () => {
    const architecture = bought(IA.architecture);
    expect(architecture).toHaveLength(3);
    expect(architecture[0].time).toBeLessThan(result.doneSeconds! * 0.6);
    expect(architecture.at(-1)!.time).toBeGreaterThan(result.doneSeconds! * 0.7);
  });

  it('runs into the compute limit at the end: the runs take weeks', () => {
    const longest = Math.max(...result.rows.map(days));
    expect(longest).toBeGreaterThan(15);
    expect(longest).toBeLessThanOrEqual(30);
    expect(bought(IA.precision).length).toBeGreaterThanOrEqual(2);
    expect(bought(IA.interconnect).length).toBeGreaterThanOrEqual(1);
  });
});

describe('Era 8 · Cidade, in detail', () => {
  const result = simulateEra(cidadeSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const dark = (row: { detail: string }) => Number(/apagão +([0-9.]+)/.exec(row.detail)![1]);

  it('starts with the photocell relay, bought by lighting the lamps by hand', () => {
    expect(result.rows[0].upgradeId).toBe(CIDADE.relay);
  });

  it('chases the evening peak all along the era: blackouts come and go', () => {
    const blackouts = result.rows.filter((row, i) => i > 0 && dark(row) > 0.5 && dark(result.rows[i - 1]) <= 0.5);
    expect(blackouts.length).toBeGreaterThanOrEqual(5);
    expect(dark(result.rows.at(-1)!)).toBe(0);
    expect(bought(CIDADE.battery).length).toBeGreaterThanOrEqual(2);
    expect(bought(CIDADE.smartGrid).length).toBeGreaterThanOrEqual(2);
  });

  it('brings the latency down step by step, the last ones in the second half', () => {
    for (const id of [CIDADE.lastMile, CIDADE.edge]) {
      expect(bought(id)).toHaveLength(3);
      expect(bought(id)[2].time).toBeGreaterThan(result.doneSeconds! * 0.5);
    }
  });
});

describe('Era 9 · Continente, in detail', () => {
  const result = simulateEra(continenteSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const latency = (row: { detail: string }) => Number(/([0-9.]+) ms/.exec(row.detail)![1]);

  it('starts with the optical repeater, bought by being the signal', () => {
    expect(result.rows[0].upgradeId).toBe(CONTINENTE.repeater);
  });

  it('gets slower with every leg of new cities, and faster with regions, CDN and consistency', () => {
    const steps = result.rows.map((row, i) => ({ id: row.upgradeId, change: i === 0 ? 0 : latency(row) - latency(result.rows[i - 1]) }));
    for (const step of steps.filter((s) => s.id === CONTINENTE.cities)) expect(step.change).toBeGreaterThanOrEqual(-0.1);
    expect(steps.filter((s) => s.id !== CONTINENTE.cities && s.change < -0.5).length).toBeGreaterThanOrEqual(6);
  });

  it('weakens the consistency to open more regions, before the end', () => {
    expect(bought(CONTINENTE.consistency)).toHaveLength(2);
    expect(bought(CONTINENTE.consistency)[1].time).toBeLessThan(result.doneSeconds! * 0.75);
    expect(bought(CONTINENTE.regions).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Era 10 · Planeta, in detail', () => {
  const result = simulateEra(planetaSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const warming = (row: { detail: string }) => Number(/\+([0-9.]+) °C/.exec(row.detail)![1]);

  it('starts with the world grid, bought by lighting the cities by hand', () => {
    expect(result.rows[0].upgradeId).toBe(PLANETA.grid);
  });

  it('goes over the limit with the energy and comes back with each new mix', () => {
    const mixes = bought(PLANETA.mix);
    expect(mixes).toHaveLength(4);
    for (const row of mixes) expect(warming(row)).toBeLessThan(warming(result.rows[result.rows.indexOf(row) - 1]));
    expect(result.rows.filter((row, i) => i > 0 && warming(row) > 1.5 && warming(result.rows[i - 1]) <= 1.5).length).toBeGreaterThanOrEqual(3);
    expect(warming(result.rows.at(-1)!)).toBeLessThanOrEqual(1.5);
  });

  it('reaches every continent and stays far from Landauer', () => {
    expect(bought(PLANETA.cables)).toHaveLength(5);
    expect(bought(PLANETA.satellites)).toHaveLength(4);
    expect(bought(PLANETA.radiators).length).toBeGreaterThanOrEqual(2);
    expect(bought(PLANETA.efficiency).length).toBeLessThan(45);
  });
});

describe('Era 11 · Órbita, in detail', () => {
  const result = simulateEra(orbitaSetup());
  const bought = (id: string) => result.rows.filter((row) => row.upgradeId === id);
  const share = (row: { detail: string }) => Number(/carga +([0-9.]+)%/.exec(row.detail)![1]);

  it('starts with the launch pad, bought by launching by hand', () => {
    expect(result.rows[0].upgradeId).toBe(ORBITA.pad);
  });

  it('goes to the Moon through the geostationary orbit, and less of the rocket arrives each time', () => {
    const trips = bought(ORBITA.destination);
    expect(trips).toHaveLength(2);
    for (const row of trips) {
      expect(share(row)).toBeLessThan(share(result.rows[result.rows.indexOf(row) - 1]));
      expect(share(row)).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('answers with better propellants and stages, and needs the memory code', () => {
    expect(bought(ORBITA.propellant).length).toBeGreaterThanOrEqual(3);
    expect(bought(ORBITA.stages)).toHaveLength(2);
    expect(bought(ORBITA.reuse)).toHaveLength(4);
    expect(bought(ORBITA.ecc)).toHaveLength(3);
  });
});
