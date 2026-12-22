// Turns an orbit era upgrade status into the texts its market card shows,
// and the number formats of the era (tonnes, shares, launches).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatMass, formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { ORBITA_BALANCE as B } from './balance';
import { ORBITA, orbitaLogic } from './logic';
import type { OrbitaStats } from './stats';

/** "48,0 t", "250 kg", "21,6 kt", from tonnes. */
export const formatTonnes = (tonnes: number) => formatMass(tonnes * 1e6, { round: true });

/** Small shares keep a decimal: "0,6%", "3,1%", "22%". */
export function formatShare(share: number): string {
  return share > 0 && share < 0.0995 ? `${formatDecimal(share * 100, 1)}%` : formatPercent(share);
}

/** "um lançamento a cada 4 min", "3,5 lançamentos por segundo". */
export function formatLaunches(perSecond: number): string {
  if (perSecond >= 1) return t.orbita.perSecond(formatDecimal(perSecond, 1));
  const seconds = 1 / perSecond;
  return t.orbita.every(seconds < 90 ? t.orbita.seconds(formatDecimal(seconds, seconds < 10 ? 1 : 0)) : t.orbita.minutes(formatDecimal(seconds / 60, 1)));
}

function statsAfter(state: GameState, id: string, level: number): OrbitaStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return orbitaLogic.computeStats(after, state.results);
}

const change = (from: string, to: string) => (from === to ? from : `${from} → ${to}`);

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };
  if (status.def.id === ORBITA.destination && !status.available) {
    const requirement = t.upgrades[ORBITA.destination].requirement;
    return { name, effect: requirement, requirement };
  }

  const now = orbitaLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  const share = change(formatShare(now.payloadShare), formatShare(after.payloadShare));
  let effect = '';
  switch (status.def.id) {
    case ORBITA.pad:
      effect = t.upgrades[ORBITA.pad].effect;
      break;
    case ORBITA.rocket:
      effect = t.upgrades[ORBITA.rocket].effect(formatTonnes(after.rocketTonnes), change(formatTonnes(now.payloadTonnes), formatTonnes(after.payloadTonnes)));
      break;
    case ORBITA.line:
      effect = t.upgrades[ORBITA.line].effect(formatDecimal(B.line.factor, 1), formatLaunches(after.launchesPerSecond));
      break;
    case ORBITA.propellant:
      effect = t.upgrades[ORBITA.propellant].effect(t.orbita.propellants[after.propellant], share);
      break;
    case ORBITA.stages:
      effect = t.upgrades[ORBITA.stages].effect(after.stages, share);
      break;
    case ORBITA.reuse:
      effect = t.upgrades[ORBITA.reuse].effect(after.flights, formatDecimal(after.reuseBonus / now.reuseBonus, 1));
      break;
    case ORBITA.destination:
      effect = t.upgrades[ORBITA.destination].effect(t.orbita.places[after.destination], formatDecimal(after.value / now.value, 1), share);
      break;
    case ORBITA.ecc:
      effect = t.upgrades[ORBITA.ecc].effect(t.orbita.codes[after.ecc], change(formatShare(now.bitsLost), formatShare(after.bitsLost)));
      break;
  }
  return { name, effect, requirement: null };
}
