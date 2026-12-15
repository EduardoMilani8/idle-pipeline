// The AI era's production formula: the scaling law.
//
//   loss          = floor + A ÷ Pᵅ + B ÷ Dᵝ    (Chinchilla, P parameters, D tokens)
//   quality       = the first model's reducible loss ÷ the reducible loss now
//   compute       = GPUs × operations per GPU × interconnect efficiency × deploy
//   production    = answers of the first campus × compute ratio × quality
//   a run fits if 6 × P × D ≤ compute × 30 days
//
// Each doubling of the model takes away less loss than the one before, and
// no model goes below the floor. Parameters and data have to grow together:
// if only one grows, the other's part of the loss takes over.
import type { EraStats } from '../../core/era';

export interface IaStats extends EraStats {
  /** Parameters and training tokens of the model, and tokens per parameter. */
  params: number;
  tokens: number;
  tokensPerParam: number;
  /** Architecture level (0 perceptron … 3 Transformer) and its factor on the reducible loss. */
  architecture: number;
  architectureFactor: number;
  /** The loss, its two reducible parts, and the quality (the first model's reducible loss ÷ now). */
  loss: number;
  paramsLoss: number;
  dataLoss: number;
  quality: number;
  /** The campus: GPUs, precision level, interconnect level and efficiency. */
  gpus: number;
  precision: number;
  interconnect: number;
  efficiency: number;
  /** Operations per second of the whole campus, and of one training run (6 × P × D). */
  flops: number;
  trainingOps: number;
  /** Days the current run takes on this campus (fits when ≤ 30). */
  trainingDays: number;
  /** Power the campus draws, in MW (display only: the bottleneck to the next era). */
  powerMw: number;
  /** The datacenter from Era 6: × compute. */
  deployBonus: number;
}
