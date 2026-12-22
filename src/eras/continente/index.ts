// The continent era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber } from '../../core/format';
import { t } from '../../i18n';
import { continentBonus } from '../pieces';
import type { EraModule } from '../types';
import { CONTINENTE_BALANCE } from './balance';
import CablePreview from './CablePreview.svelte';
import ContinenteDatasheet from './ContinenteDatasheet.svelte';
import ContinenteDrawing from './ContinenteDrawing.svelte';
import { describeUpgrade, formatMs } from './describe';
import { CONTINENTE_LAYOUT } from './layout';
import { continenteLogic } from './logic';
import MiniContinente from './MiniContinente.svelte';
import PlanetTeaser from './PlanetTeaser.svelte';
import type { ContinenteStats } from './stats';
import { continenteTheme } from './theme';

const requests = t.currency.requests;
const cable = t.transition.continente;

export const continenteEra: EraModule<ContinenteStats> = {
  ...continenteLogic,
  number: 9,
  name: t.continente.eraName,
  theme: continenteTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => requests.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => requests.toSpend(formatNumber(value)),
    costAria: (cost) => requests.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: requests.produced,
  },
  // "Tu és o sinal na fibra": the strand of fiber.
  clickTarget: {
    ...CONTINENTE_LAYOUT.clickTarget,
    aria: (gain) => t.continente.clickAria(gain),
    hint: t.continente.hint,
    hintAt: CONTINENTE_LAYOUT.hintAt,
  },
  View: ContinenteDrawing,
  MiniView: MiniContinente,
  Datasheet: ContinenteDatasheet,
  describeUpgrade,
  // The submarine cable: 38 cities close to an answer.
  transitionView: {
    name: cable.name,
    effect: cable.effect,
    body: cable.body,
    piece: (stats) => [cable.latency(formatMs(stats.latencyMs)), cable.cities(String(stats.cities))],
    bonus: (stats) => cable.bonus(formatDecimal(continentBonus({ latencyMs: stats.latencyMs }))),
    later: cable.later,
    confirm: cable.confirm,
    eraName: t.continente.eraName,
    coverLabel: cable.cover,
    Preview: CablePreview,
  },
  // The "?" card with 23 cities stays as a warning, until the cable is ready.
  teaser: {
    isTeased: (state) => continenteLogic.computeStats(state, state.results).cities >= CONTINENTE_BALANCE.teaserCities,
    name: t.teaser.name,
    effect: t.continente.teaser.effect,
    aria: t.teaser.aria,
    title: t.continente.teaser.title,
    body: t.continente.teaser.body,
    Preview: PlanetTeaser,
  },
};
