// Turns an AI era upgrade status into the texts its market card shows, and
// the number formats of the era (model sizes, losses, days, powers of ten).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import { formatCount, formatKw } from '../datacenter/describe';
import type { UpgradeTexts } from '../types';
import { IA_BALANCE as B } from './balance';
import { IA, iaLogic } from './logic';
import type { IaStats } from './stats';

/** "850.000", "1 mi", "65,5 bi", "262 bi", "1,3 tri": the sizes people use for models. */
export function formatSize(n: number): string {
  const units: [number, string][] = [
    [1e12, 'tri'],
    [1e9, 'bi'],
    [1e6, 'mi'],
  ];
  for (const [value, unit] of units) {
    if (n >= value) {
      const x = n / value;
      return `${formatDecimal(x, x >= 100 ? 0 : 1)}\u00a0${unit}`;
    }
  }
  return formatCount(n);
}

/** "16,52", "1,94": the loss with two decimals (the change at the end is small). */
export const formatLoss = (loss: number) => formatDecimal(loss, 2);

/** "28 dias", "1,2 dia", "6 h", "12 min": how long a training run takes. */
export function formatDays(days: number): string {
  // no-break spaces: a market card never splits "8 h" across two lines
  if (days >= 2) return `${formatDecimal(days, days < 10 ? 1 : 0)}\u00a0dias`;
  if (days >= 1) return `${formatDecimal(days, 1)}\u00a0dia`;
  const hours = days * 24;
  if (hours >= 1) return `${Math.round(hours)}\u00a0h`;
  return `${Math.max(1, Math.round(hours * 60))}\u00a0min`;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** "10²³". */
export const pow10 = (exponent: number) => `10${String(exponent).replace(/\d/g, (d) => SUPERSCRIPT[Number(d)])}`;

/** "5,2 × 10²³": a huge count of operations. */
export function formatOps(n: number): string {
  const exponent = Math.floor(Math.log10(n));
  const mantissa = n / 10 ** exponent;
  return `${formatDecimal(mantissa, 1)} × ${pow10(exponent)}`;
}

/** "64 kW", "16 MW". */
export const formatPower = (mw: number) => formatKw(mw * 1000);

/** "20", "2,5", "80": tokens per parameter. */
export const formatRatio = (r: number) => formatDecimal(r, r < 10 ? 1 : 0);

function statsAfter(state: GameState, id: string, level: number): IaStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return iaLogic.computeStats(after, state.results);
}

const change = (from: string, to: string) => `${from} → ${to}`;

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };
  // a bigger model or more data that would not train in 30 days
  if ((status.def.id === IA.params || status.def.id === IA.data) && !status.available) {
    return { name, effect: t.ia.doesNotFit, requirement: t.ia.doesNotFit };
  }

  const now = iaLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  const loss = change(formatLoss(now.loss), formatLoss(after.loss));
  let effect = '';
  switch (status.def.id) {
    case IA.script:
      effect = t.upgrades[IA.script].effect;
      break;
    case IA.params:
      effect = t.upgrades[IA.params].effect(change(formatSize(now.params), formatSize(after.params)), loss);
      break;
    case IA.data:
      effect = t.upgrades[IA.data].effect(change(formatSize(now.tokens), formatSize(after.tokens)), loss);
      break;
    case IA.gpus:
      effect = t.upgrades[IA.gpus].effect(formatCount(after.gpus), change(formatDays(now.trainingDays), formatDays(after.trainingDays)));
      break;
    case IA.precision:
      effect = t.upgrades[IA.precision].effect(change(t.ia.precisionNames[level], t.ia.precisionNames[level + 1]));
      break;
    case IA.interconnect:
      effect = t.upgrades[IA.interconnect].effect(t.ia.interconnectNames[level + 1], formatPercent(B.interconnect.efficiency[level + 1]));
      break;
    case IA.architecture:
      effect = t.upgrades[IA.architecture].effect(t.ia.architectureShort[level + 1], loss);
      break;
  }
  return { name, effect, requirement: null };
}
