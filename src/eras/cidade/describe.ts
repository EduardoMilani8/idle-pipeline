// Turns a city era upgrade status into the texts its market card shows, and
// the number formats of the era (megawatts, hours of blackout, ms).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import { formatCount } from '../datacenter/describe';
import type { UpgradeTexts } from '../types';
import { CIDADE_BALANCE as B } from './balance';
import { CIDADE, cidadeLogic } from './logic';
import type { CidadeStats } from './stats';

/** "0,7 MW", "46 MW", "1,2 GW". */
export function formatMw(mw: number): string {
  if (mw >= 1000) return `${formatDecimal(mw / 1000, 1)}\u00a0GW`;
  return `${formatDecimal(mw, mw < 10 ? 1 : 0)}\u00a0MW`;
}

/** "nenhum", "40 min", "2,5 h": blackout per day. */
export function formatDark(hours: number): string {
  if (hours < 1 / 60) return t.cidade.noDark;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}\u00a0min`;
  return `${formatDecimal(hours, 1)}\u00a0h`;
}

export const formatMs = (ms: number) => `${Math.round(ms)}\u00a0ms`;

const services = t.cidade.services;
/** The newest service at this level: the names in order, then their next versions. */
export function serviceName(level: number): string {
  const name = services[level % services.length];
  return level < services.length ? name : t.cidade.version(name, Math.floor(level / services.length) + 1);
}

function statsAfter(state: GameState, id: string, level: number): CidadeStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return cidadeLogic.computeStats(after, state.results);
}

const change = (from: string, to: string) => (from === to ? from : `${from} → ${to}`);

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };

  const now = cidadeLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  const dark = change(formatDark(now.darkHours), formatDark(after.darkHours));
  const latency = change(formatMs(now.latencyMs), formatMs(after.latencyMs));
  let effect = '';
  switch (status.def.id) {
    case CIDADE.relay:
      effect = t.upgrades[CIDADE.relay].effect;
      break;
    case CIDADE.homes:
      effect = t.upgrades[CIDADE.homes].effect(formatCount(after.homes), dark);
      break;
    case CIDADE.plants:
      effect = t.upgrades[CIDADE.plants].effect(formatMw(after.plantsMw), dark);
      break;
    case CIDADE.battery:
      effect = t.upgrades[CIDADE.battery].effect(String(B.battery.hours[level + 1]), dark);
      break;
    case CIDADE.smartGrid:
      effect = t.upgrades[CIDADE.smartGrid].effect(formatPercent(B.smartGrid.flex[level + 1]), dark);
      break;
    case CIDADE.lastMile:
      effect = t.upgrades[CIDADE.lastMile].effect(t.cidade.lastMileNames[level + 1], latency);
      break;
    case CIDADE.edge:
      effect = t.upgrades[CIDADE.edge].effect(t.cidade.edgeNames[level + 1], latency);
      break;
    case CIDADE.services:
      effect = t.upgrades[CIDADE.services].effect(serviceName(level + 1), formatDecimal(B.services.factor, 1));
      break;
  }
  return { name, effect, requirement: null };
}
