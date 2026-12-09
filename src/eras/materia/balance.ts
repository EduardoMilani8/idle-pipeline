// Every number of the raw materials era (era 0) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

/** The five stations of the production line, in order. */
export const STATIONS = ['extracao', 'forno', 'purificacao', 'cristal', 'fatiamento'] as const;
export type Station = (typeof STATIONS)[number];

export interface StationBalance {
  /** Capacity in grams of silicon per second at level 0 (the station built with the conveyor). */
  baseCapacity: number;
  /** Each level multiplies the capacity by this. */
  capacityGrowth: number;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
}

export const MATERIA_BALANCE = {
  /** The conveyor: the line starts running by itself (like the processor's oscillator). */
  conveyor: { baseCost: 10 },

  stations: {
    extracao: { baseCapacity: 1, capacityGrowth: 2, maxLevel: 40, baseCost: 1.2, costGrowth: 2.4 },
    forno: { baseCapacity: 1.3, capacityGrowth: 2, maxLevel: 40, baseCost: 2.4, costGrowth: 2.4 },
    purificacao: { baseCapacity: 1.6, capacityGrowth: 2, maxLevel: 40, baseCost: 4.8, costGrowth: 2.4 },
    cristal: { baseCapacity: 2.1, capacityGrowth: 2, maxLevel: 40, baseCost: 9.6, costGrowth: 2.4 },
    fatiamento: { baseCapacity: 2.6, capacityGrowth: 2, maxLevel: 40, baseCost: 19.2, costGrowth: 2.4 },
  } satisfies Record<Station, StationBalance>,

  purity: {
    /** Metallurgical silicon is 99% pure: two nines. Each level adds one nine. */
    startNines: 2,
    /** Up to 11 nines (11N, the best electronic-grade silicon). */
    maxLevel: 9,
    /** Level needed to move on: 9 nines (99,9999999%). */
    requiredLevel: 7,
    /** Share of the silicon lost as scrap at 2 nines; each nine multiplies it by `scrapFactor`. */
    startScrap: 0.5,
    scrapFactor: 0.75,
    /** Each nine needs more purification passes: the station's capacity × this. */
    purificationSlowdown: 0.82,
    baseCost: 180,
    costGrowth: 2.6,
  },

  diameter: {
    /** Wafer diameter by level. 450 mm exists only as an experiment in real life. */
    mm: [100, 150, 200, 300, 450],
    /** Share of the wafer that is not lost at the round edge, by level. */
    edgeYield: [0.7, 0.78, 0.84, 0.9, 0.94],
    /** Level needed to move on: 300 mm. */
    requiredLevel: 3,
    /** A bigger ingot needs a bigger crystal puller: crystal level needed for each next diameter. */
    crystalLevelNeeded: [2, 3, 6, 11],
    baseCost: 50,
    costGrowth: 10.5,
  },
};

export type MateriaBalance = typeof MATERIA_BALANCE;
