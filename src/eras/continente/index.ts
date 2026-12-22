// The continent era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { CONTINENTE_BALANCE } from './balance';
import ContinenteDatasheet from './ContinenteDatasheet.svelte';
import ContinenteDrawing from './ContinenteDrawing.svelte';
import { describeUpgrade } from './describe';
import { CONTINENTE_LAYOUT } from './layout';
import { continenteLogic } from './logic';
import MiniContinente from './MiniContinente.svelte';
import PlanetTeaser from './PlanetTeaser.svelte';
import type { ContinenteStats } from './stats';
import { continenteTheme } from './theme';

const requests = t.currency.requests;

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
  // The "?" card with 23 cities, then "Em breve: Planeta".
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
