// Frozen pieces: what a finished era hands to the next ones, and how much it
// counts there. Kept apart from the eras so none imports another's rules (the
// processor only needs to know what a process size is worth).
//
// Like a foreign key with a default: if the piece is missing (an old save, or
// a test that starts in the processor), it counts as the minimum one.
import type { EraResult, EraResults } from '../core/era';
import { ERA_IDS } from './ids';
import { TRANSISTOR_BALANCE } from './transistor/balance';

/** The wafer from Era 0: the minimum to leave it is 9 nines and 300 mm (it changes nothing). */
export const WAFER = {
  baseNines: 9,
  /** In Era 1, each nine above the minimum multiplies the defects per transistor by this. */
  defectsPerExtraNine: 0.8,
  /** Area grows with the square of the diameter: more copies per exposure in Era 1. */
  baseMm: 300,
  /** Saves that skipped Era 1 (already in the processor): ×1,25 production per extra nine. */
  perNine: 1.25,
} as const;

export interface WaferPiece {
  nines: number;
  waferMm: number;
}

/** The wafer frozen at the end of Era 0, if there is one. */
export function readWafer(results: EraResults): WaferPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.materia];
  if (!piece || !(piece.nines > 0) || !(piece.waferMm > 0)) return null;
  return { nines: piece.nines, waferMm: piece.waferMm };
}

/** What the wafer does in Era 1: fewer defects (purity) and more copies (area). ×1 for the minimum. */
export function waferInFab(piece: WaferPiece | null): { defects: number; copies: number } {
  if (!piece) return { defects: 1, copies: 1 };
  return {
    defects: WAFER.defectsPerExtraNine ** Math.max(0, piece.nines - WAFER.baseNines),
    copies: Math.max(1, (piece.waferMm / WAFER.baseMm) ** 2),
  };
}

/**
 * What a wafer multiplies in the processor when the save skipped Era 1
 * (it reached the processor before v0.3): ×1,25 per extra nine × (diameter ÷ 300)².
 */
export function waferBonus(piece: WaferPiece | null): number {
  if (!piece) return 1;
  const nines = WAFER.perNine ** Math.max(0, piece.nines - WAFER.baseNines);
  const area = Math.max(1, (piece.waferMm / WAFER.baseMm) ** 2);
  return nines * area;
}

/**
 * The process from Era 1: the size of the smallest transistor, in µm. The
 * minimum to leave Era 1 is 3 µm (bonus ×1); each lens beyond it is worth
 * ×1,25 production in the processor.
 */
export const PROCESS = { perLevel: 1.25 } as const;

export interface ProcessPiece {
  featureUm: number;
}

/** The process frozen at the end of Era 1, if there is one. */
export function readProcess(results: EraResults): ProcessPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.transistor];
  if (!piece || !(piece.featureUm > 0)) return null;
  return { featureUm: piece.featureUm };
}

/** ×1,25 per lens level beyond the one Era 1 requires (3 µm). */
export function processBonus(piece: ProcessPiece | null): number {
  if (!piece) return 1;
  const { featureUm, requiredLevel } = TRANSISTOR_BALANCE.lens;
  const level = featureUm.filter((um) => um > piece.featureUm).length;
  return PROCESS.perLevel ** Math.max(0, level - requiredLevel);
}

/**
 * What the processor gets from the eras before it: the process from Era 1;
 * for saves that reached the processor before Era 1 existed, their wafer.
 */
export function pieceBonus(results: EraResults): { multiplier: number; from: 'process' | 'wafer' | null } {
  const process = readProcess(results);
  if (process) return { multiplier: processBonus(process), from: 'process' };
  const wafer = readWafer(results);
  if (wafer) return { multiplier: waferBonus(wafer), from: 'wafer' };
  return { multiplier: 1, from: null };
}

/**
 * The processor from Era 2 (the Tape-out): its numbers, and how many clock
 * levels were bought after the memory wall. Each of those is worth ×1,25 in
 * the memory era; its data width sets the size of a word there.
 */
export const TAPEOUT = { perExtraClockLevel: 1.25, defaultWidthBits: 64 } as const;

export interface TapeoutPiece {
  clockHz: number;
  ipc: number;
  widthBits: number;
  extraClockLevels: number;
}

/** The processor frozen at the Tape-out, if there is one. */
export function readTapeout(results: EraResults): TapeoutPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.cpu];
  if (!piece || !(piece.widthBits > 0)) return null;
  return { clockHz: piece.clockHz, ipc: piece.ipc, widthBits: piece.widthBits, extraClockLevels: piece.extraClockLevels ?? 0 };
}

/** In the memory era: bytes per word (64 bits = 8 bytes) and the production bonus. */
export function tapeoutInMemory(piece: TapeoutPiece | null): { wordBytes: number; bonus: number } {
  const widthBits = piece?.widthBits ?? TAPEOUT.defaultWidthBits;
  return {
    wordBytes: widthBits / 8,
    bonus: TAPEOUT.perExtraClockLevel ** Math.max(0, piece?.extraClockLevels ?? 0),
  };
}

/**
 * The memory from Era 3 (the first boot): its average access time. In the
 * computer era the CPU runs × (1,5 ÷ average)², never less than ×1: the
 * better the hierarchy, the faster the machine.
 */
export const BOOT = { referenceCycles: 1.5, exponent: 2 } as const;

export interface BootPiece {
  averageCycles: number;
}

/** The memory frozen at the first boot, if there is one. */
export function readBoot(results: EraResults): BootPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.memoria];
  if (!piece || !(piece.averageCycles > 0)) return null;
  return { averageCycles: piece.averageCycles };
}

/** The speed multiplier in the computer era: × (1,5 ÷ average)², at least ×1. */
export function bootBonus(piece: BootPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, (BOOT.referenceCycles / piece.averageCycles) ** BOOT.exponent);
}

/**
 * The computer from Era 4 (the connection): its disk. In the office the
 * computer becomes the file server, and a file server lives off its disk: it
 * waits for it a share p of the time (the same p as in Era 4). The server's
 * capacity is × (1 − p) ÷ (1 − 0,4), never less than ×1: a hard disk gives
 * ×1, an SSD ×1,42.
 */
export const CONNECTION = { referenceWaitShare: 0.4 } as const;

export interface ConnectionPiece {
  waitShare: number;
}

/** The computer frozen at the connection, if there is one. */
export function readConnection(results: EraResults): ConnectionPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.computador];
  if (!piece || !(piece.waitShare >= 0 && piece.waitShare < 1)) return null;
  return { waitShare: piece.waitShare };
}

/** The server's capacity multiplier in the local network era: × (1 − p) ÷ 0,6, at least ×1. */
export function connectionBonus(piece: ConnectionPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, (1 - piece.waitShare) / (1 - CONNECTION.referenceWaitShare));
}

/**
 * The office from Era 5 (going online): its users' satisfaction, which in the
 * datacenter becomes the SLA, the service level the contracts promise. Each
 * task is worth × 0,1 ÷ (1 − satisfaction), from ×1 (90%, the minimum to go
 * online) up to ×5 (98%): customers pay for the nines.
 */
export const ONLINE = { referenceSatisfaction: 0.9, maxBonus: 2 } as const;

export interface OnlinePiece {
  satisfaction: number;
}

/** The office frozen when it went online, if there is one. */
export function readOnline(results: EraResults): OnlinePiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.rede];
  if (!piece || !(piece.satisfaction > 0 && piece.satisfaction <= 1)) return null;
  return { satisfaction: piece.satisfaction };
}

/**
 * What a task is worth in the datacenter: × √(0,1 ÷ (1 − satisfaction)), from
 * ×1 at 90% to ×2 from 97,5% on. Without the square root it went up to ×5,
 * and since everyone arrives above 97%, the era was over in five minutes.
 */
export function onlineBonus(piece: OnlinePiece | null): number {
  if (!piece) return 1;
  const bonus = Math.sqrt((1 - ONLINE.referenceSatisfaction) / Math.max(1e-9, 1 - piece.satisfaction));
  return Math.min(ONLINE.maxBonus, Math.max(1, bonus));
}

/**
 * The datacenter from Era 6 (the deploy): the speedup it reached. Making
 * thousands of machines work together is what a GPU campus needs: its
 * computing power is × speedup ÷ 2.048, never less than ×1 (about ×1,5 with
 * 8.192 servers on the smallest sequential part).
 */
export const DEPLOY = { referenceSpeedup: 2048 } as const;

export interface DeployPiece {
  speedup: number;
}

/** The datacenter frozen at the deploy, if there is one. */
export function readDeploy(results: EraResults): DeployPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.datacenter];
  if (!piece || !(piece.speedup > 0)) return null;
  return { speedup: piece.speedup };
}

/** The computing power multiplier in the AI era: × speedup ÷ 2.048, at least ×1. */
export function deployBonus(piece: DeployPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, piece.speedup / DEPLOY.referenceSpeedup);
}

/**
 * The model from Era 7 (the finished training): its loss. The minimum to
 * leave Era 7 is 1,95, which is worth ×1; what counts is how much of the
 * reducible loss (above the 1,69 floor) is left.
 */
export const MODEL = { floor: 1.69, referenceLoss: 1.95 } as const;

export interface ModelPiece {
  loss: number;
}

/** The model frozen at the end of the training, if there is one. */
export function readModel(results: EraResults): ModelPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.ia];
  if (!piece || !(piece.loss > MODEL.floor)) return null;
  return { loss: piece.loss };
}

/** What the model adds to every connection in the city: ×(0,26 ÷ reducible loss), at least ×1. */
export function modelBonus(piece: ModelPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, (MODEL.referenceLoss - MODEL.floor) / (piece.loss - MODEL.floor));
}

/**
 * The city from Era 8 (the connected city): its latency. The minimum to leave
 * Era 8 is 10 ms, worth ×1; a request that starts in a faster city is worth
 * more on the continent.
 */
export const CITY = { referenceMs: 10 } as const;

export interface CityPiece {
  latencyMs: number;
}

/** The city frozen at the end of Era 8, if there is one. */
export function readCity(results: EraResults): CityPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.cidade];
  if (!piece || !(piece.latencyMs > 0)) return null;
  return { latencyMs: piece.latencyMs };
}

/** What the city adds to every request on the continent: ×√(10 ms ÷ latency), at least ×1. */
export function cityBonus(piece: CityPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, Math.sqrt(CITY.referenceMs / piece.latencyMs));
}

/**
 * The continent from Era 9 (the submarine cable): its mean latency. The
 * minimum to leave Era 9 is 7,5 ms, worth ×1; the best network, about 5,8 ms.
 */
export const CONTINENT = { referenceMs: 7.5 } as const;

export interface ContinentPiece {
  latencyMs: number;
}

/** The continent frozen at the end of Era 9, if there is one. */
export function readContinent(results: EraResults): ContinentPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.continente];
  if (!piece || !(piece.latencyMs > 0)) return null;
  return { latencyMs: piece.latencyMs };
}

/** What the continent adds to every calculation of the planet: ×(7,5 ms ÷ latency), at least ×1. */
export function continentBonus(piece: ContinentPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, CONTINENT.referenceMs / piece.latencyMs);
}

/**
 * The planet from Era 10 (the way to orbit): its power. The minimum to leave
 * Era 10 is type I, 10¹⁶ W, worth ×1.
 */
export const PLANET = { referenceWatts: 1e16 } as const;

export interface PlanetPiece {
  watts: number;
}

/** The planet frozen at the end of Era 10, if there is one. */
export function readPlanet(results: EraResults): PlanetPiece | null {
  const piece: EraResult | undefined = results[ERA_IDS.planeta];
  if (!piece || !(piece.watts > 0)) return null;
  return { watts: piece.watts };
}

/** What the planet's energy adds to the launches: ×√(power ÷ 10¹⁶ W), at least ×1. */
export function planetBonus(piece: PlanetPiece | null): number {
  if (!piece) return 1;
  return Math.max(1, Math.sqrt(piece.watts / PLANET.referenceWatts));
}
