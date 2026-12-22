// How the simulator plays each era, in route order. To tune an era, edit its
// balance.ts and run `npm run sim`.
import { formatHz, formatMass, formatNumber, formatPercent } from '../core/format';
import { getLevel, hasFlag, type GameState } from '../core/state';
import { CPU_BALANCE, type CpuBalance } from '../eras/cpu/balance';
import { CPU_FLAGS, createCpuLogic } from '../eras/cpu/logic';
import type { CpuStats } from '../eras/cpu/stats';
import { MATERIA_BALANCE, type MateriaBalance } from '../eras/materia/balance';
import { createMateriaLogic, firstWaferReady, MATERIA } from '../eras/materia/logic';
import type { MateriaStats } from '../eras/materia/stats';
import { MASKS, TRANSISTOR_BALANCE, type TransistorBalance } from '../eras/transistor/balance';
import {
  createTransistorLogic,
  integratedCircuitReady,
  LAST_MASK,
  maskValue,
  TRANSISTOR,
} from '../eras/transistor/logic';
import type { TransistorStats } from '../eras/transistor/stats';
import { MEMORIA_BALANCE, type MemoriaBalance } from '../eras/memoria/balance';
import { createMemoriaLogic, MEMORIA, MEMORIA_FLAGS } from '../eras/memoria/logic';
import type { MemoriaStats } from '../eras/memoria/stats';
import { upgradeCost } from '../core/engine';
import { COMPUTADOR_BALANCE, type ComputadorBalance } from '../eras/computador/balance';
import { COMPUTADOR, COMPUTADOR_FLAGS, createComputadorLogic } from '../eras/computador/logic';
import type { ComputadorStats } from '../eras/computador/stats';
import { REDE_BALANCE, type RedeBalance } from '../eras/rede/balance';
import { createRedeLogic, REDE, REDE_FLAGS } from '../eras/rede/logic';
import type { RedeStats } from '../eras/rede/stats';
import { DATACENTER_BALANCE, type DatacenterBalance } from '../eras/datacenter/balance';
import { createDatacenterLogic, DATACENTER, DATACENTER_FLAGS } from '../eras/datacenter/logic';
import type { DatacenterStats } from '../eras/datacenter/stats';
import { IA_BALANCE, type IaBalance } from '../eras/ia/balance';
import { createIaLogic, IA, IA_FLAGS } from '../eras/ia/logic';
import type { IaStats } from '../eras/ia/stats';
import { CIDADE_BALANCE, type CidadeBalance } from '../eras/cidade/balance';
import { CIDADE, CIDADE_FLAGS, createCidadeLogic } from '../eras/cidade/logic';
import type { CidadeStats } from '../eras/cidade/stats';
import { CONTINENTE_BALANCE, type ContinenteBalance } from '../eras/continente/balance';
import { CONSISTENCY_LEVELS, CONTINENTE, CONTINENTE_FLAGS, createContinenteLogic } from '../eras/continente/logic';
import type { ContinenteStats } from '../eras/continente/stats';
import { PLANETA_BALANCE, type PlanetaBalance } from '../eras/planeta/balance';
import { createPlanetaLogic, PLANETA, PLANETA_FLAGS } from '../eras/planeta/logic';
import type { PlanetaStats } from '../eras/planeta/stats';
import { ORBITA_BALANCE, type OrbitaBalance } from '../eras/orbita/balance';
import { createOrbitaLogic, ORBITA, ORBITA_FLAGS } from '../eras/orbita/logic';
import type { OrbitaStats } from '../eras/orbita/stats';
import { ERA_LOGICS } from '../eras/logic-registry';
import { adaptEra } from '../worlds/logic';
import type { World } from '../worlds/worlds';
import type { EraSimSetup, PacingGoals } from './pacing';

/** 15 to 20 minutes per era (docs/design/ROTA.md), adjusted while playing. */
const ERA_GOALS: PacingGoals = {
  firstPurchaseMaxSeconds: 10,
  maxWaitSeconds: 90,
  targetSeconds: 17.5 * 60,
  minSeconds: 15 * 60,
  maxSeconds: 20 * 60,
};

export function materiaSetup(balance: MateriaBalance = MATERIA_BALANCE): EraSimSetup {
  return {
    id: 'materia',
    label: 'Era 0 · Matéria-prima',
    logic: createMateriaLogic(balance),
    goals: ERA_GOALS,
    isDone: (state) => firstWaferReady(state, balance),
    // Chase the requirement: purity, then the diameter (or the crystal puller it needs).
    goalUpgrades(state) {
      const goals: string[] = [];
      if (getLevel(state, MATERIA.purity) < balance.purity.requiredLevel) goals.push(MATERIA.purity);
      const diameter = getLevel(state, MATERIA.diameter);
      if (diameter < balance.diameter.requiredLevel) {
        const crystalNeeded = balance.diameter.crystalLevelNeeded[diameter];
        goals.push(getLevel(state, MATERIA.station('cristal')) >= crystalNeeded ? MATERIA.diameter : MATERIA.station('cristal'));
      }
      return goals;
    },
    // A smooth minimum of the stations (power mean with p = −8): close to the
    // bottleneck, but it also rises when a station tied with it improves.
    score(stats) {
      const s = stats as MateriaStats;
      if (s.manual) return 0;
      const capacities = Object.values(s.capacities);
      const softMin = (capacities.reduce((sum, c) => sum + c ** -8, 0) / capacities.length) ** (-1 / 8);
      return softMin * s.yield;
    },
    detail(stats) {
      const s = stats as MateriaStats;
      return `gargalo ${s.bottleneck.padEnd(11)} ${s.nines}N ${s.waferMm} mm  aprov. ${formatPercent(s.yield)}`;
    },
    formatAmount: (value) => formatMass(value),
  };
}

export function transistorSetup(balance: TransistorBalance = TRANSISTOR_BALANCE): EraSimSetup {
  const logic = createTransistorLogic(balance);
  return {
    id: 'transistor',
    label: 'Era 1 · Transistor',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => integratedCircuitReady(state, state.results, balance),
    // Chase the requirement like a player: the lens it needs, then each next
    // mask once it pays off, or the clean room that makes it pay off.
    goalUpgrades(state) {
      const goals: string[] = [];
      if (getLevel(state, TRANSISTOR.lens) < balance.lens.requiredLevel) goals.push(TRANSISTOR.lens);
      const stats = logic.computeStats(state, state.results);
      const maskLevel = getLevel(state, TRANSISTOR.mask);
      const cleanroomMaxed = getLevel(state, TRANSISTOR.cleanroom) >= balance.cleanroom.classes.length - 1;
      if (maskLevel < LAST_MASK) {
        const next = MASKS[maskLevel + 1].transistors;
        const pays = maskValue(next, stats.defectsPerTransistor) > maskValue(stats.maskTransistors, stats.defectsPerTransistor);
        goals.push(pays || cleanroomMaxed ? TRANSISTOR.mask : TRANSISTOR.cleanroom);
      } else if (!cleanroomMaxed) {
        goals.push(TRANSISTOR.cleanroom);
      }
      return goals;
    },
    detail(stats) {
      const s = stats as TransistorStats;
      return `${String(s.featureUm).padStart(3)} µm  classe ${String(s.cleanroomClass).padStart(6)}  ${MASKS[s.mask].id.padEnd(11)} rend. ${formatPercent(s.yield)}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

/**
 * The processor era. Its own goal stays at ~20 min (it was tuned in v0.1 and
 * the route's 15–20 min is a starting point, adjusted while playing).
 */
export function cpuSetup(balance: CpuBalance = CPU_BALANCE): EraSimSetup {
  return {
    id: 'cpu',
    label: 'Era 2 · Processador',
    logic: createCpuLogic(balance),
    goals: { firstPurchaseMaxSeconds: 10, maxWaitSeconds: 90, targetSeconds: 20 * 60, minSeconds: 17 * 60, maxSeconds: 23 * 60 },
    isDone: (state) => hasFlag(state, CPU_FLAGS.complete),
    milestones: { 'card "?" (Cache)': (state) => hasFlag(state, CPU_FLAGS.cacheTeaser) },
    detail(stats) {
      const s = stats as CpuStats;
      return `${formatHz(s.clockHz).padStart(9)}  eficiência ${formatPercent(s.memEfficiency)}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

export function memoriaSetup(balance: MemoriaBalance = MEMORIA_BALANCE): EraSimSetup {
  const logic = createMemoriaLogic(balance);
  const goalPieces = [MEMORIA.cache('l1'), MEMORIA.cache('l2'), MEMORIA.cache('l3'), MEMORIA.ways, MEMORIA.prefetcher];
  return {
    id: 'memoria',
    label: 'Era 3 · Memória',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, MEMORIA_FLAGS.complete),
    // Chase the requirement like a player: build the L1, L2 and L3, then
    // whichever piece cuts the average access time the most for its cost.
    goalUpgrades(state) {
      if (getLevel(state, MEMORIA.controller) === 0) return [];
      for (const cache of ['l1', 'l2', 'l3'] as const) {
        if (getLevel(state, MEMORIA.cache(cache)) === 0) return [MEMORIA.cache(cache)];
      }
      const now = (logic.computeStats(state, state.results) as MemoriaStats).averageCycles;
      let best: { id: string; value: number } | null = null;
      for (const id of goalPieces) {
        const def = logic.upgrades.find((u) => u.id === id)!;
        const level = getLevel(state, id);
        if (level >= def.maxLevel || !def.isAvailable(state)) continue;
        const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
        const gain = now - (logic.computeStats(after, after.results) as MemoriaStats).averageCycles;
        const value = gain / upgradeCost(def, level).toNumber();
        if (gain > 0 && (!best || value > best.value)) best = { id, value };
      }
      return best ? [best.id] : [];
    },
    detail(stats) {
      const s = stats as MemoriaStats;
      const kb = (k: number) => (k === 0 ? '—' : k >= 1024 ? `${k / 1024}M` : `${k}K`);
      return `${formatHz(s.clockHz).padStart(9)}  médio ${s.averageCycles.toFixed(2).padStart(6)} cic  ${s.bottleneck.padEnd(3)}  L1 ${kb(s.cacheKb.l1).padStart(3)} L2 ${kb(s.cacheKb.l2).padStart(3)} L3 ${kb(s.cacheKb.l3).padStart(3)}  ${s.ways}v`;
    },
    formatAmount: (value) => formatNumber(value) + ' B',
  };
}

export function computadorSetup(balance: ComputadorBalance = COMPUTADOR_BALANCE): EraSimSetup {
  const logic = createComputadorLogic(balance);
  const helpers = [COMPUTADOR.os, COMPUTADOR.disk, COMPUTADOR.ram];
  return {
    id: 'computador',
    label: 'Era 4 · Computador',
    logic,
    goals: ERA_GOALS,
    lookaheadPairs: true,
    isDone: (state) => hasFlag(state, COMPUTADOR_FLAGS.complete),
    // Chase the requirement like a player: install up to the compiler, then
    // whichever piece raises the CPU utilization the most for its cost.
    goalUpgrades(state) {
      if (getLevel(state, COMPUTADOR.monitor) === 0) return [];
      if (getLevel(state, COMPUTADOR.programs) < balance.complete.compilerLevel) return [COMPUTADOR.programs];
      const now = (logic.computeStats(state, state.results) as ComputadorStats).utilization;
      if (now >= balance.complete.minUtilization) return [];
      let best: { id: string; value: number } | null = null;
      for (const id of helpers) {
        const def = logic.upgrades.find((u) => u.id === id)!;
        const level = getLevel(state, id);
        if (level >= def.maxLevel) continue;
        const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
        const gain = (logic.computeStats(after, after.results) as ComputadorStats).utilization - now;
        const value = gain / upgradeCost(def, level).toNumber();
        if (gain > 0 && (!best || value > best.value)) best = { id, value };
      }
      return best ? [best.id] : [];
    },
    detail(stats) {
      const s = stats as ComputadorStats;
      return `prog ${String(s.programLevel).padStart(2)}  n ${String(s.programs).padStart(2)}/${String(s.maxPrograms).padStart(2)}  p ${s.waitShare.toFixed(2)}  uso ${formatPercent(s.utilization).padStart(4)}  RAM ${s.ramKb >= 1024 ? `${Math.round(s.ramKb / 1024)}M` : `${s.ramKb}K`}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

export function redeSetup(balance: RedeBalance = REDE_BALANCE): EraSimSetup {
  const logic = createRedeLogic(balance);
  const helpers = [REDE.server, REDE.cabling, REDE.topology];
  const statsOf = (state: Parameters<typeof logic.computeStats>[0]) => logic.computeStats(state, state.results) as RedeStats;
  return {
    id: 'rede',
    label: 'Era 5 · Rede local',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, REDE_FLAGS.complete),
    milestones: { '"?" (modem)': (state) => getLevel(state, REDE.internet) > 0 },
    // Chase the requirement like a player: the router, then the internet up
    // to fiber, then whichever piece lifts the satisfaction most for its cost.
    goalUpgrades(state) {
      if (getLevel(state, REDE.cable) === 0) return [];
      if (getLevel(state, REDE.topology) < balance.internet.requiresTopology) return [REDE.topology];
      if (getLevel(state, REDE.internet) < balance.complete.internetLevel) return [REDE.internet];
      const now = statsOf(state).satisfaction;
      if (now >= balance.complete.minSatisfaction) return [];
      let best: { id: string; value: number } | null = null;
      for (const id of helpers) {
        const def = logic.upgrades.find((u) => u.id === id)!;
        const level = getLevel(state, id);
        if (level >= def.maxLevel) continue;
        const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
        const gain = statsOf(after).satisfaction - now;
        const value = gain / upgradeCost(def, level).toNumber();
        if (gain > 0 && (!best || value > best.value)) best = { id, value };
      }
      return best ? [best.id] : [];
    },
    detail(stats) {
      const s = stats as RedeStats;
      const pct = (x: number) => formatPercent(Math.min(x, 0.99)).padStart(4);
      return `n ${String(s.computers).padStart(2)}  srv ${pct(s.serverUtilization)}  cabo ${pct(s.networkUtilization)}  sat ${pct(s.satisfaction)}  serv ${String(s.services).padStart(2)}  rede ${s.topology}/${s.cabling}  inet ${s.internet}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

export function datacenterSetup(balance: DatacenterBalance = DATACENTER_BALANCE): EraSimSetup {
  const logic = createDatacenterLogic(balance);
  const statsOf = (state: Parameters<typeof logic.computeStats>[0]) => logic.computeStats(state, state.results) as DatacenterStats;
  const cheaper = (state: Parameters<typeof logic.computeStats>[0], ids: string[]) => {
    let best: { id: string; cost: number } | null = null;
    for (const id of ids) {
      const def = logic.upgrades.find((u) => u.id === id)!;
      const level = getLevel(state, id);
      if (level >= def.maxLevel) continue;
      const cost = upgradeCost(def, level).toNumber();
      if (!best || cost < best.cost) best = { id, cost };
    }
    return best ? [best.id] : [];
  };
  return {
    id: 'datacenter',
    label: 'Era 6 · Datacenter',
    logic,
    // everyone leaves the office with at least 97,5% of the users satisfied
    results: { rede: { satisfaction: 0.98 } },
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, DATACENTER_FLAGS.complete),
    milestones: { '"?" (1.024 servidores)': (state) => statsOf(state).servers >= balance.teaserServers },
    // Chase the requirement like a player: lift whichever limit holds the
    // servers working together, then the parallelization for the speedup.
    goalUpgrades(state) {
      if (getLevel(state, DATACENTER.rack) === 0) return [];
      const s = statsOf(state);
      if (s.servers < balance.complete.servers) {
        if (s.limitedBy === 'bought') return [DATACENTER.servers];
        if (s.limitedBy === 'network') return [DATACENTER.network];
        return cheaper(state, [DATACENTER.power, DATACENTER.cooling]);
      }
      return s.speedup < balance.complete.minSpeedup ? [DATACENTER.parallel] : [];
    },
    detail(stats) {
      const s = stats as DatacenterStats;
      const limit = { bought: 'comp', power: 'enrg', network: 'rede' }[s.limitedBy];
      return `N ${String(s.servers).padStart(4)} (${limit})  s ${formatPercent(s.serialShare).padStart(5)}  ace ${s.speedup.toFixed(1).padStart(6)}  ef ${formatPercent(s.efficiency).padStart(4)}  kW ${String(Math.round(s.budgetKw)).padStart(5)}  PUE ${s.pue}  gen ${s.generation}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

export function iaSetup(balance: IaBalance = IA_BALANCE): EraSimSetup {
  const logic = createIaLogic(balance);
  type State = Parameters<typeof logic.computeStats>[0];
  const statsOf = (state: State) => logic.computeStats(state, state.results) as IaStats;
  const next = (state: State, id: string) => {
    const def = logic.upgrades.find((u) => u.id === id)!;
    const level = getLevel(state, id);
    if (level >= def.maxLevel || !def.isAvailable(state)) return null;
    return { def, level, cost: upgradeCost(def, level).toNumber() };
  };
  const short = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(1)}G` : `${(n / 1e6).toFixed(0)}M`);
  return {
    id: 'ia',
    label: 'Era 7 · IA',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, IA_FLAGS.complete),
    milestones: { '"?" (1 bi de parâmetros)': (state) => statsOf(state).params >= balance.teaserParams },
    // Chase the requirement like a player: the Transformer, then whichever of
    // parameters and data takes the most loss away for its cost; when the
    // run no longer fits in the window, the cheapest step up in compute.
    goalUpgrades(state) {
      if (getLevel(state, IA.script) === 0) return [];
      if (getLevel(state, IA.architecture) < balance.architecture.factor.length - 1) return [IA.architecture];
      const now = statsOf(state).loss;
      let best: { id: string; value: number } | null = null;
      for (const id of [IA.params, IA.data]) {
        const step = next(state, id);
        if (!step) continue;
        const after = { ...state, levels: { ...state.levels, [id]: step.level + 1 } };
        const value = (now - statsOf(after).loss) / step.cost;
        if (!best || value > best.value) best = { id, value };
      }
      if (best) return [best.id];
      const compute = [IA.gpus, IA.precision, IA.interconnect].map((id) => ({ id, step: next(state, id) })).filter((c) => c.step);
      compute.sort((x, y) => x.step!.cost - y.step!.cost);
      return compute.length ? [compute[0].id] : [];
    },
    detail(stats) {
      const s = stats as IaStats;
      return `P ${short(s.params).padStart(6)}  D ${short(s.tokens).padStart(6)}  t/p ${String(Math.round(s.tokensPerParam)).padStart(4)}  erro ${s.loss.toFixed(2)}  q ${s.quality.toFixed(1).padStart(5)}  gpus ${String(s.gpus).padStart(5)}  p${s.precision} i${s.interconnect} a${s.architecture}  dias ${s.trainingDays.toFixed(1).padStart(5)}`;
    },
    formatAmount: (value) => formatNumber(value),
  };
}

export function cidadeSetup(balance: CidadeBalance = CIDADE_BALANCE): EraSimSetup {
  const logic = createCidadeLogic(balance);
  const statsOf = (state: GameState) => logic.computeStats(state, state.results) as CidadeStats;
  return {
    id: 'cidade',
    label: 'Era 8 · Cidade',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, CIDADE_FLAGS.complete),
    milestones: { '"?" (250 mil casas)': (state) => statsOf(state).homes >= balance.teaserHomes },
    // The requirement: homes, then a grid that holds the peak, then the latency.
    goalUpgrades(state) {
      if (getLevel(state, CIDADE.relay) === 0) return [];
      const s = statsOf(state);
      const { homes, served, latencyMs } = balance.complete;
      if (s.served < served) return [CIDADE.plants];
      if (s.homes < homes) return [CIDADE.homes];
      return s.latencyMs > latencyMs ? [s.lastMileMs > s.edgeMs ? CIDADE.lastMile : CIDADE.edge] : [];
    },
    detail(stats) {
      const s = stats as CidadeStats;
      return `casas ${String(s.homes).padStart(7)}  usinas ${s.plantsMw.toFixed(1).padStart(6)} MW  pico ${s.peakMw.toFixed(1).padStart(6)}  apagão ${s.darkHours.toFixed(1).padStart(4)} h  b${s.battery} r${s.smartGrid}  ${String(s.latencyMs).padStart(2)} ms  serv ${String(s.services).padStart(2)}`;
    },
    lookaheadPairs: true,
    formatAmount: (value) => formatNumber(value),
  };
}

export function continenteSetup(balance: ContinenteBalance = CONTINENTE_BALANCE): EraSimSetup {
  const logic = createContinenteLogic(balance);
  const statsOf = (state: GameState) => logic.computeStats(state, state.results) as ContinenteStats;
  return {
    id: 'continente',
    label: 'Era 9 · Continente',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, CONTINENTE_FLAGS.complete),
    milestones: { '"?" (23 cidades)': (state) => statsOf(state).cities >= balance.teaserCities },
    // The requirement: the cities and the latency. Regions only pay off with a
    // weaker consistency, so a player going for the latency buys both.
    goalUpgrades(state) {
      if (getLevel(state, CONTINENTE.repeater) === 0) return [];
      const s = statsOf(state);
      const goals: string[] = [];
      if (s.cities < balance.complete.cities) goals.push(CONTINENTE.cities);
      if (getLevel(state, CONTINENTE.consistency) < CONSISTENCY_LEVELS && s.cities >= 5) goals.push(CONTINENTE.consistency);
      if (s.latencyMs > balance.complete.latencyMs) goals.push(CONTINENTE.cdn, CONTINENTE.regions);
      return goals;
    },
    detail(stats) {
      const s = stats as ContinenteStats;
      return `cidades ${String(s.cities).padStart(2)}  regiões ${String(s.regions).padStart(2)}  cdn ${s.cdnHit.toFixed(2)}  cons ${s.consistency}  ${s.latencyMs.toFixed(1).padStart(4)} ms  backbone ${s.backboneTbps.toFixed(0).padStart(5)}/${s.trafficTbps.toFixed(0).padStart(5)} Tb/s  apps ${String(s.apps).padStart(2)}`;
    },
    lookaheadPairs: true,
    formatAmount: (value) => formatNumber(value),
  };
}

export function planetaSetup(balance: PlanetaBalance = PLANETA_BALANCE): EraSimSetup {
  const logic = createPlanetaLogic(balance);
  const statsOf = (state: GameState) => logic.computeStats(state, state.results) as PlanetaStats;
  return {
    id: 'planeta',
    label: 'Era 10 · Planeta',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, PLANETA_FLAGS.complete),
    milestones: { '"?" (Kardashev 0,9)': (state) => statsOf(state).kardashev >= balance.teaserKardashev },
    // The requirement: type I, and the heat within the limit.
    goalUpgrades(state) {
      if (getLevel(state, PLANETA.grid) === 0) return [];
      const s = statsOf(state);
      return s.warmingC > balance.complete.warmingC ? [PLANETA.mix, PLANETA.radiators] : [PLANETA.energy];
    },
    detail(stats) {
      const s = stats as PlanetaStats;
      return `K ${s.kardashev.toFixed(3)}  +${s.warmingC.toFixed(2)} °C (CO2 ${s.co2C.toFixed(2)}, calor ${s.heatC.toFixed(2)})  matriz ${s.mix}  rad ${s.radiators}  efic ${String(s.efficiency).padStart(2)} (${(s.landauerShare * 100).toPrecision(2)}%)  cont ${s.continents}  sat ${s.satellites}`;
    },
    lookaheadPairs: true,
    formatAmount: (value) => formatNumber(value),
  };
}

export function orbitaSetup(balance: OrbitaBalance = ORBITA_BALANCE): EraSimSetup {
  const logic = createOrbitaLogic(balance);
  const statsOf = (state: GameState) => logic.computeStats(state, state.results) as OrbitaStats;
  return {
    id: 'orbita',
    label: 'Era 11 · Órbita',
    logic,
    goals: ERA_GOALS,
    isDone: (state) => hasFlag(state, ORBITA_FLAGS.complete),
    milestones: { '"?" (a Lua)': (state) => statsOf(state).destination >= 2 },
    // The requirement: the Moon, then a rocket that leaves a thousand tonnes there.
    goalUpgrades(state) {
      if (getLevel(state, ORBITA.pad) === 0) return [];
      return statsOf(state).destination < balance.complete.destination ? [] : [ORBITA.rocket];
    },
    detail(stats) {
      const s = stats as OrbitaStats;
      return `foguete ${s.rocketTonnes.toFixed(0).padStart(6)} t  ve ${s.exhaust}  est ${s.stages}  dest ${s.destination}  carga ${(s.payloadShare * 100).toFixed(1).padStart(4)}% = ${s.payloadTonnes.toFixed(1).padStart(7)} t  reuso ${s.reuse}  ecc ${s.ecc} (${s.usefulShare.toFixed(2)})  ${s.launchesPerSecond.toFixed(2)}/s`;
    },
    lookaheadPairs: true,
    formatAmount: (value) => formatNumber(value),
  };
}

/** Every simulated era, in route order. */
export const SIM_ERAS = (): EraSimSetup[] => [
  materiaSetup(),
  transistorSetup(),
  cpuSetup(),
  memoriaSetup(),
  computadorSetup(),
  redeSetup(),
  datacenterSetup(),
  iaSetup(),
  cidadeSetup(),
  continenteSetup(),
  planetaSetup(),
  orbitaSetup(),
];

/** Another world is a second or third time around, with its own prices: wider goals than the Earth's. */
const WORLD_GOALS: PacingGoals = { ...ERA_GOALS, maxWaitSeconds: 240, minSeconds: 9 * 60, maxSeconds: 26 * 60 };

/** The eras of another world, with its prices and an empty Laboratory. */
export function worldSetups(world: World): EraSimSetup[] {
  const last = ERA_LOGICS.findIndex((era) => era.id === world.lastEra);
  return SIM_ERAS()
    .slice(0, last + 1)
    .map((setup) => ({ ...setup, label: `${world.id} · ${setup.label}`, logic: adaptEra(setup.logic, world), goals: WORLD_GOALS }));
}
