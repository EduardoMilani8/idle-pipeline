// Turns a local network era upgrade status into the texts its market card
// shows. Most cards say what the purchase does to the queue: how busy the
// server would be and how many users would wait for the answer.
import type { UpgradeStatus } from '../../core/engine';
import { formatPercent } from '../../core/format';
import { getLevel, type GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { REDE_BALANCE } from './balance';
import { MAX_UTILIZATION, REDE, redeLogic } from './logic';
import type { RedeStats } from './stats';

const services = t.rede.services;

/** The newest service at a level: the list, then new versions of it ("e-mail 2.0"). */
export function serviceName(level: number): string {
  const name = services[level % services.length];
  return level < services.length ? name : t.rede.version(name, Math.floor(level / services.length) + 1);
}

/** A share as the cards show it; a queue past 99% reads as "99%". */
export const percent = (share: number) => formatPercent(Math.min(share, MAX_UTILIZATION));

/** "62% → 81%". */
const change = (from: number, to: number) => `${percent(from)} → ${percent(to)}`;

function statsAfter(state: GameState, id: string, level: number): RedeStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return redeLogic.computeStats(after, state.results);
}

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.def.id === REDE.internet && getLevel(state, REDE.topology) < REDE_BALANCE.internet.requiresTopology) {
    return { name, effect: t.rede.needsRouter, requirement: t.rede.needsRouter };
  }
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };

  const now = redeLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  if (!status.available) {
    // one more would leave the server, or the shared cable, behind for good
    const why = after.serverUtilization >= REDE_BALANCE.overload ? t.rede.serverFull : t.rede.cableFull;
    return { name, effect: why, requirement: why };
  }
  const satisfaction = change(now.satisfaction, after.satisfaction);
  let effect = '';
  switch (status.def.id) {
    case REDE.cable:
      effect = t.upgrades[REDE.cable].effect;
      break;
    case REDE.computers:
      effect = t.upgrades[REDE.computers].effect(change(now.serverUtilization, after.serverUtilization), satisfaction);
      break;
    case REDE.server:
      effect = t.upgrades[REDE.server].effect(change(now.serverUtilization, after.serverUtilization), satisfaction);
      break;
    case REDE.topology:
      effect = t.upgrades[REDE.topology].effect(t.rede.topologyNames[level + 1], change(now.networkUtilization, after.networkUtilization));
      break;
    case REDE.cabling:
      effect = t.upgrades[REDE.cabling].effect(t.rede.cabling[level + 1], change(now.networkUtilization, after.networkUtilization));
      break;
    case REDE.services:
      effect = t.upgrades[REDE.services].effect(serviceName(level + 1), satisfaction);
      break;
    case REDE.internet:
      effect = t.upgrades[REDE.internet].effect(t.rede.internetNames[level + 1], satisfaction);
      break;
  }
  return { name, effect, requirement: null };
}
