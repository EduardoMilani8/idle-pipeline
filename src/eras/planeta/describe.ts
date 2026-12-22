// Turns a planet era upgrade status into the texts its market card shows,
// and the number formats of the era (watts, °C, powers of ten, people).
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatPercent, formatUnit } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { PLANETA_BALANCE as B } from './balance';
import { PLANETA, planetaLogic } from './logic';
import type { PlanetaStats } from './stats';
import { CONTINENTS } from './world';

/** "20 TW", "10,0 PW". */
export const formatWatts = (watts: number) => formatUnit(watts, 'W', { round: true });
/** "0,73", "1,02". */
export const formatKardashev = (k: number) => k.toFixed(2).replace('.', ',');
/** "1,3", "0,82": two decimals below 1 °C. */
export const formatCelsius = (celsius: number) => formatDecimal(celsius, celsius < 1 ? 2 : 1);
export const formatMs = (ms: number) => `${formatDecimal(ms, 0)} ms`;

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** "1,5 × 10¹²". */
export function formatPower(value: number): string {
  let exponent = Math.floor(Math.log10(value));
  let mantissa = Number((value / 10 ** exponent).toFixed(1));
  if (mantissa >= 10) {
    mantissa = 1;
    exponent += 1;
  }
  return `${formatDecimal(mantissa, 1)} × 10${[...String(exponent)].map((digit) => SUPERSCRIPT[Number(digit)]).join('')}`;
}

/** The way to Landauer's limit: "3%", and powers of ten while it is tiny ("1 parte em 10⁸"). */
export function formatLandauer(share: number): string {
  if (share >= 0.0995) return formatPercent(share);
  if (share >= 0.0001) return `${formatDecimal(share * 100, share >= 0.001 ? 1 : 2)}%`;
  return `10⁻${[...String(-Math.floor(Math.log10(share)))].map((digit) => SUPERSCRIPT[Number(digit)]).join('')}`;
}

/** Millions of people: "440 mi", "8,1 bi". */
export function formatPeople(millions: number): string {
  return millions < 1000 ? t.planeta.million(formatDecimal(millions, 0)) : t.planeta.billion(formatDecimal(millions / 1000, 1));
}

function statsAfter(state: GameState, id: string, level: number): PlanetaStats {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return planetaLogic.computeStats(after, state.results);
}

const change = (from: string, to: string) => (from === to ? from : `${from} → ${to}`);

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  if (status.maxed) return { name, effect: t.market.complete, requirement: null };

  const now = planetaLogic.computeStats(state, state.results);
  const after = statsAfter(state, status.def.id, level);
  const [from, to] = [t.planeta.warming(formatCelsius(now.warmingC)), t.planeta.warming(formatCelsius(after.warmingC))];
  const warming = change(from, to);
  let effect = '';
  switch (status.def.id) {
    case PLANETA.grid:
      effect = t.upgrades[PLANETA.grid].effect;
      break;
    case PLANETA.energy:
      effect = t.upgrades[PLANETA.energy].effect(formatWatts(after.watts), formatKardashev(after.kardashev), warming);
      break;
    case PLANETA.mix:
      effect = t.upgrades[PLANETA.mix].effect(t.planeta.mixNames[level + 1], warming);
      break;
    case PLANETA.radiators:
      effect = t.upgrades[PLANETA.radiators].effect(formatPercent(B.radiators.share[level + 1]), warming);
      break;
    case PLANETA.efficiency:
      effect = t.upgrades[PLANETA.efficiency].effect(formatPower(after.opsPerJoule), formatLandauer(after.landauerShare));
      break;
    case PLANETA.cables:
      effect = t.upgrades[PLANETA.cables].effect(CONTINENTS[after.continents - 1].name, change(formatPeople(now.online), formatPeople(after.online)));
      break;
    case PLANETA.satellites:
      effect = t.upgrades[PLANETA.satellites].effect(
        formatPercent(after.satelliteShare),
        change(formatMs(now.latencyMs), formatMs(after.latencyMs)),
        formatPeople(after.online),
      );
      break;
  }
  return { name, effect, requirement: null };
}
