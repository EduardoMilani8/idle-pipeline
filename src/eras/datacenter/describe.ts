// Turns a datacenter era upgrade status into the texts its market card shows,
// and the number formats of the era (counts, small shares, power, speedup).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { DATACENTER_BALANCE as B } from './balance';
import { DATACENTER, datacenterLogic } from './logic';
import type { DatacenterStats } from './stats';

/** "1.024", "8.192". */
export const formatCount = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** "50%", "5%", "0,5%", "0,02%": a small share keeps its decimals. */
export const formatShare = (share: number) => (share >= 0.01 ? formatPercent(share) : `${formatDecimal(share * 100, 2)}%`);

/** "160 kW", "1,3 MW". */
export const formatKw = (kw: number) => (kw >= 1000 ? `${formatDecimal(kw / 1000, 1)} MW` : `${Math.round(kw)} kW`);

/** "1,3×", "45×", "3.105×". */
export const formatSpeedup = (x: number) => (x < 10 ? `${formatDecimal(x, 1)}×` : `${formatCount(x)}×`);

function statsAfter(state: GameState, id: string, level: number): DatacenterStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return datacenterLogic.computeStats(after, state.results);
}

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };

  const now = datacenterLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  let effect = '';
  switch (status.def.id) {
    case DATACENTER.rack:
      effect = t.upgrades[DATACENTER.rack].effect;
      break;
    case DATACENTER.servers: {
      const text = t.upgrades[DATACENTER.servers];
      effect = text.effect(formatCount(after.serversBought), `${formatSpeedup(now.speedup)} → ${formatSpeedup(after.speedup)}`);
      // the new servers will not all work: say what holds them
      if (after.limitedBy !== 'bought') effect += ` (${text.held(t.datacenter.limits[after.limitedBy])})`;
      break;
    }
    case DATACENTER.parallel:
      effect = t.upgrades[DATACENTER.parallel].effect(
        `${formatShare(now.serialShare)} → ${formatShare(after.serialShare)}`,
        formatSpeedup(after.ceiling),
      );
      break;
    case DATACENTER.generation:
      effect = t.upgrades[DATACENTER.generation].effect;
      break;
    case DATACENTER.power:
      effect = t.upgrades[DATACENTER.power].effect(
        `${formatKw(now.budgetKw)} → ${formatKw(after.budgetKw)}`,
        `${formatCount(now.serversPowered)} → ${formatCount(after.serversPowered)}`,
      );
      break;
    case DATACENTER.cooling:
      effect = t.upgrades[DATACENTER.cooling].effect(
        t.datacenter.coolingNames[level + 1],
        `${formatDecimal(B.cooling.pue[level])} → ${formatDecimal(B.cooling.pue[level + 1])}`,
      );
      break;
    case DATACENTER.network:
      effect = t.upgrades[DATACENTER.network].effect(t.datacenter.networkNames[level + 1], formatCount(B.network.cluster[level + 1]));
      break;
  }
  return { name, effect, requirement: null };
}
