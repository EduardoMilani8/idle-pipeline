// Turns a continent era upgrade status into the texts its market card shows,
// and the number formats of the era (ms with a decimal, Tb/s).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import { formatCount } from '../datacenter/describe';
import type { UpgradeTexts } from '../types';
import { CONTINENTE_BALANCE as B } from './balance';
import { CONTINENTE, continenteLogic } from './logic';
import type { ContinenteStats } from './stats';

/** "7,2 ms", "35 ms". */
export const formatMs = (ms: number) => `${formatDecimal(ms, ms < 20 ? 1 : 0)}\u00a0ms`;

/** "1 Tb/s", "512 Tb/s", "4,1 Pb/s". */
export function formatTbps(tbps: number): string {
  if (tbps >= 1000) return `${formatDecimal(tbps / 1000, 1)}\u00a0Pb/s`;
  return `${formatDecimal(tbps, tbps < 10 ? 1 : 0)}\u00a0Tb/s`;
}

const apps = t.continente.apps;
/** The newest application at this level: the names in order, then their next versions. */
export function appName(level: number): string {
  const name = apps[level % apps.length];
  return level < apps.length ? name : t.continente.version(name, Math.floor(level / apps.length) + 1);
}

function statsAfter(state: GameState, id: string, level: number): ContinenteStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return continenteLogic.computeStats(after, state.results);
}

const change = (from: string, to: string) => (from === to ? from : `${from} → ${to}`);

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };
  if (status.def.id === CONTINENTE.regions && !status.available) {
    return { name, effect: t.continente.needsCities, requirement: t.continente.needsCities };
  }

  const now = continenteLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  const latency = change(formatMs(now.latencyMs), formatMs(after.latencyMs));
  const served = change(formatPercent(now.served), formatPercent(after.served));
  let effect = '';
  switch (status.def.id) {
    case CONTINENTE.repeater:
      effect = t.upgrades[CONTINENTE.repeater].effect;
      break;
    case CONTINENTE.cities:
      effect = t.upgrades[CONTINENTE.cities].effect(t.continente.cities(String(after.cities)), formatCount(after.pairs), latency);
      break;
    case CONTINENTE.backbone:
      effect = t.upgrades[CONTINENTE.backbone].effect(formatTbps(after.backboneTbps), served);
      break;
    case CONTINENTE.regions:
      effect = t.upgrades[CONTINENTE.regions].effect(String(after.regions), latency);
      break;
    case CONTINENTE.cdn:
      effect = t.upgrades[CONTINENTE.cdn].effect(formatPercent(B.cdn.hit[level + 1]), latency);
      break;
    case CONTINENTE.consistency:
      effect = t.upgrades[CONTINENTE.consistency].effect(t.continente.consistencyNames[level + 1], latency);
      break;
    case CONTINENTE.apps:
      effect = t.upgrades[CONTINENTE.apps].effect(appName(level + 1), formatDecimal(B.apps.factor, 1), served);
      break;
  }
  return { name, effect, requirement: null };
}
