// Every number of the AI era (era 7) in one place, so the pacing simulator
// (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const IA_BALANCE = {
  /** The training script: the model trains by itself (like the oscillator). */
  script: { baseCost: 10 },

  /**
   * The scaling law from the Chinchilla paper (Hoffmann et al., DeepMind,
   * 2022): loss = floor + A ÷ Pᵅ + B ÷ Dᵝ, P parameters, D training tokens.
   * The floor is what no model learns (the randomness in the data itself).
   */
  law: { floor: 1.69, a: 406.4, b: 410.7, alpha: 0.34, beta: 0.28 },

  /** Parameters: base × 2^level (1 million … 1 trillion). */
  params: { base: 1e6, maxLevel: 20, baseCost: 10, costGrowth: 2.4 },
  /** Training data in tokens: base × 2^level (20 million … 20 trillion). */
  data: { base: 2e7, maxLevel: 20, baseCost: 10, costGrowth: 2.4 },

  /**
   * Architecture (perceptron, MLP, LSTM, Transformer): how much more each
   * learns from the same parameters and data. × the reducible part of the
   * loss; the Transformer is the paper's own numbers (× 1).
   */
  architecture: { factor: [2, 1.5, 1.2, 1], baseCost: 3_000, costGrowth: 50 },

  /** GPUs: 2^level. */
  gpus: { maxLevel: 16, baseCost: 65, costGrowth: 3.1 },
  /**
   * Useful operations per second of one GPU at FP32 (what a real run gets
   * out of it), × factor per precision (FP32, TF32, FP16, FP8, FP4).
   */
  flopsPerGpu: 2e12,
  precision: { factor: [1, 2, 4, 8, 16], baseCost: 1_300, costGrowth: 135 },
  /** How much of the campus works together (PCIe, NVLink, InfiniBand, NVLink switch). */
  interconnect: { efficiency: [0.35, 0.6, 0.8, 0.95], baseCost: 80_000, costGrowth: 1_300 },

  /** A training run must fit in this window of the campus: 6 × P × D operations ≤ compute × window. */
  trainingWindowSeconds: 30 * 24 * 3600,

  /** Answers per second of the first campus with the first model; the rest scales from it. */
  baseAnswers: 1,

  /** Power drawn by one GPU with its share of the building, for the display (kW). */
  kwPerGpu: 1,

  /** The era is over (v0.8: "Em breve: Cidade") at this loss, about the Chinchilla model's. */
  complete: { maxLoss: 1.95 },

  /** The "?" card shows past this many parameters. */
  teaserParams: 1e9,
};

export type IaBalance = typeof IA_BALANCE;
