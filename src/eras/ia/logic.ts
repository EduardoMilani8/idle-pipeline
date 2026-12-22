// The AI era (era 7 of the route): a GPU campus training models, the loss
// going down as a power law towards a floor. Pure logic, no UI.
import { OFFLINE_CAP_SECONDS } from '../../core/constants';
import { D, ZERO } from '../../core/decimal';
import type { EraLogic, EraResults, UpgradeDef } from '../../core/era';
import { getLevel, hasFlag, setFlag, type GameState } from '../../core/state';
import { ERA_IDS } from '../ids';
import { deployBonus, readDeploy } from '../pieces';
import { IA_BALANCE, type IaBalance } from './balance';
import type { IaStats } from './stats';

export const IA_ERA_ID = ERA_IDS.ia;

export const IA = {
  script: 'ia.script',
  gpus: 'ia.gpus',
  precision: 'ia.precisao',
  interconnect: 'ia.interconexao',
  params: 'ia.parametros',
  data: 'ia.dados',
  architecture: 'ia.arquitetura',
} as const;

export const IA_FLAGS = {
  /** The loss down to the Chinchilla model's: the training is finished, the way out is ready. */
  complete: 'ia.complete',
} as const;

/** Reads `table[level]`, clamped to the table's range. */
function at<T>(table: readonly T[], level: number): T {
  return table[Math.min(Math.max(level, 0), table.length - 1)];
}

export function scriptRunning(state: GameState): boolean {
  return getLevel(state, IA.script) > 0;
}

/** Operations to train a model of P parameters on D tokens (forward and backward pass): 6 × P × D. */
export const trainingOps = (params: number, tokens: number) => 6 * params * tokens;

/**
 * Builds the AI era from a balance table. The game uses IA_BALANCE; the
 * simulator can build variants to tune the pacing.
 */
export function createIaLogic(b: IaBalance = IA_BALANCE): EraLogic<IaStats> {
  const always = () => true;
  const afterScript = (state: GameState) => scriptRunning(state);
  const law = b.law;
  /** The two reducible parts of the loss, before the architecture's factor. */
  const reducible = (params: number, tokens: number) => ({ p: law.a / params ** law.alpha, d: law.b / tokens ** law.beta });
  const first = reducible(b.params.base, b.data.base);
  const firstReducible = b.architecture.factor[0] * (first.p + first.d);
  const firstFlops = b.flopsPerGpu * b.precision.factor[0] * b.interconnect.efficiency[0];

  const paramsOf = (state: GameState) => b.params.base * 2 ** getLevel(state, IA.params);
  const tokensOf = (state: GameState) => b.data.base * 2 ** getLevel(state, IA.data);
  function flopsOf(state: GameState): number {
    const gpus = 2 ** getLevel(state, IA.gpus);
    const precision = at(b.precision.factor, getLevel(state, IA.precision));
    const efficiency = at(b.interconnect.efficiency, getLevel(state, IA.interconnect));
    return gpus * b.flopsPerGpu * precision * efficiency * deployBonus(readDeploy(state.results));
  }
  /** One more level of parameters or data: does that run still fit in the training window? */
  const fitsWith = (params: number, tokens: number, state: GameState) =>
    trainingOps(params, tokens) <= flopsOf(state) * b.trainingWindowSeconds;
  const paramsFit = (state: GameState) => afterScript(state) && fitsWith(paramsOf(state) * 2, tokensOf(state), state);
  const dataFit = (state: GameState) => afterScript(state) && fitsWith(paramsOf(state), tokensOf(state) * 2, state);

  const upgrade = (id: string, maxLevel: number, baseCost: number, costGrowth: number, isAvailable = afterScript): UpgradeDef => ({
    id,
    maxLevel,
    baseCost,
    costGrowth,
    isRevealed: afterScript,
    isAvailable,
  });

  const upgrades: UpgradeDef[] = [
    { id: IA.script, maxLevel: 1, baseCost: b.script.baseCost, costGrowth: 1, isRevealed: always, isAvailable: always },
    upgrade(IA.params, b.params.maxLevel, b.params.baseCost, b.params.costGrowth, paramsFit),
    upgrade(IA.data, b.data.maxLevel, b.data.baseCost, b.data.costGrowth, dataFit),
    upgrade(IA.gpus, b.gpus.maxLevel, b.gpus.baseCost, b.gpus.costGrowth),
    upgrade(IA.precision, b.precision.factor.length - 1, b.precision.baseCost, b.precision.costGrowth),
    upgrade(IA.interconnect, b.interconnect.efficiency.length - 1, b.interconnect.baseCost, b.interconnect.costGrowth),
    upgrade(IA.architecture, b.architecture.factor.length - 1, b.architecture.baseCost, b.architecture.costGrowth),
  ];

  function computeStats(state: GameState, inputs: EraResults): IaStats {
    const running = scriptRunning(state);
    const params = paramsOf(state);
    const tokens = tokensOf(state);
    const architecture = getLevel(state, IA.architecture);
    const architectureFactor = at(b.architecture.factor, architecture);
    const parts = reducible(params, tokens);
    const paramsLoss = architectureFactor * parts.p;
    const dataLoss = architectureFactor * parts.d;
    const loss = law.floor + paramsLoss + dataLoss;
    const quality = firstReducible / (paramsLoss + dataLoss);

    const gpus = 2 ** getLevel(state, IA.gpus);
    const precision = getLevel(state, IA.precision);
    const interconnect = getLevel(state, IA.interconnect);
    const efficiency = at(b.interconnect.efficiency, interconnect);
    const bonus = deployBonus(readDeploy(inputs));
    const flops = gpus * b.flopsPerGpu * at(b.precision.factor, precision) * efficiency * bonus;
    const ops = trainingOps(params, tokens);

    return {
      production: running ? D(b.baseAnswers * (flops / firstFlops) * quality) : ZERO,
      offlineCapSeconds: OFFLINE_CAP_SECONDS,
      manual: !running,
      params,
      tokens,
      tokensPerParam: tokens / params,
      architecture,
      architectureFactor,
      loss,
      paramsLoss,
      dataLoss,
      quality,
      gpus,
      precision,
      interconnect,
      efficiency,
      flops,
      trainingOps: ops,
      trainingDays: ops / flops / 86_400,
      powerMw: (gpus * b.kwPerGpu) / 1000,
      deployBonus: bonus,
    };
  }

  return {
    id: IA_ERA_ID,
    upgrades,
    computeStats,

    // The era's end: the loss down to about the Chinchilla model's.
    updateProgress(state: GameState, stats: IaStats): void {
      if (scriptRunning(state) && stats.loss <= b.complete.maxLoss) setFlag(state, IA_FLAGS.complete);
    },

    isComplete: (state) => hasFlag(state, IA_FLAGS.complete),

    // The finished training: the model goes along, frozen, as its loss.
    transition: {
      isReady: (state) => hasFlag(state, IA_FLAGS.complete),
      result: (_state, stats) => ({ loss: stats.loss }),
    },
  };
}

export const iaLogic: EraLogic<IaStats> = createIaLogic();
