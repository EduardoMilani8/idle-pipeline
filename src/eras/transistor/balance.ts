// Every number of the transistor era (era 1) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

/**
 * The circuits a mask can carry, from the smallest. Counts are in transistors,
 * built the way the era teaches it: everything out of NAND gates (4
 * transistors each). Each mask needs the ones before it.
 */
export const MASKS = [
  { id: 'transistor', transistors: 1 },
  { id: 'not', transistors: 2 },
  { id: 'nand', transistors: 4 },
  /** 4 NANDs. */
  { id: 'xor', transistors: 16 },
  /** XOR + AND: 5 NANDs. */
  { id: 'meioSomador', transistors: 20 },
  /** An edge-triggered D flip-flop: 6 NANDs. */
  { id: 'flipFlop', transistors: 24 },
  /** 2 half adders + OR: 9 NANDs. */
  { id: 'somador', transistors: 36 },
  /** 4 full adders in a row (ripple carry). */
  { id: 'somador4', transistors: 144 },
  /** A 4-bit ALU like the 74181 (1970): about 75 gates. */
  { id: 'ula4', transistors: 300 },
] as const;
export type MaskId = (typeof MASKS)[number]['id'];

export const TRANSISTOR_BALANCE = {
  /** The automatic shutter: the UV light blinks by itself (like the oscillator). */
  shutter: { baseCost: 10 },

  /** UV lamp: exposures per second. The endless upgrade of the era. */
  lamp: { baseExposures: 1, growth: 1.75, maxLevel: 60, baseCost: 20, costGrowth: 2.2 },

  /**
   * The lens (Moore's law): smallest feature in µm, with the year it reached
   * production. Smaller transistors, more copies per exposure: × (10 ÷ size)².
   */
  lens: {
    featureUm: [10, 8, 6, 3, 1.5, 1, 0.8],
    year: [1971, 1974, 1976, 1979, 1982, 1985, 1989],
    /** Level needed to move on: 3 µm (1979). */
    requiredLevel: 3,
    baseCost: 150_000,
    costGrowth: 300,
  },

  /**
   * The clean room (US FED-STD-209 classes: particles per cubic foot) and the
   * chance that a transistor comes out with a defect in it.
   */
  cleanroom: {
    classes: [100_000, 10_000, 1_000, 100, 10, 1],
    defectsPerTransistor: [0.05, 0.025, 0.0125, 0.00625, 0.003, 0.0015],
    baseCost: 20_000,
    costGrowth: 150,
  },

  /** Each level adds the next circuit of MASKS. */
  mask: { baseCost: 9, costGrowth: 17.5 },

  /** Moving on: the 4-bit ALU working at least this often. */
  transition: { minYield: 0.5 },

  /** The wafer from era 0 (eras/pieces.ts): purer silicon, fewer defects; bigger wafer, more copies. */
  wafer: { defectsPerExtraNine: 0.8 },
};

export type TransistorBalance = typeof TRANSISTOR_BALANCE;
