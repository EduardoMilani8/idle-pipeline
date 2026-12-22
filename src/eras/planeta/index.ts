// The planet era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { PLANETA_BALANCE } from './balance';
import { describeUpgrade } from './describe';
import { PLANETA_LAYOUT } from './layout';
import { planetaLogic } from './logic';
import MiniPlaneta from './MiniPlaneta.svelte';
import OrbitTeaser from './OrbitTeaser.svelte';
import PlanetaDatasheet from './PlanetaDatasheet.svelte';
import PlanetaDrawing from './PlanetaDrawing.svelte';
import type { PlanetaStats } from './stats';
import { planetaTheme } from './theme';

const calculations = t.currency.calculations;

export const planetaEra: EraModule<PlanetaStats> = {
  ...planetaLogic,
  number: 10,
  name: t.planeta.eraName,
  theme: planetaTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => calculations.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => calculations.toSpend(formatNumber(value)),
    costAria: (cost) => calculations.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: calculations.produced,
  },
  // "Tu acendes as cidades vistas do espaço": the station's porthole.
  clickTarget: {
    ...PLANETA_LAYOUT.clickTarget,
    aria: (gain) => t.planeta.clickAria(gain),
    hint: t.planeta.hint,
    hintAt: PLANETA_LAYOUT.hintAt,
  },
  View: PlanetaDrawing,
  MiniView: MiniPlaneta,
  Datasheet: PlanetaDatasheet,
  describeUpgrade,
  // The "?" card close to type I, then "Em breve: Órbita".
  teaser: {
    isTeased: (state) => planetaLogic.computeStats(state, state.results).kardashev >= PLANETA_BALANCE.teaserKardashev,
    name: t.teaser.name,
    effect: t.planeta.teaser.effect,
    aria: t.teaser.aria,
    title: t.planeta.teaser.title,
    body: t.planeta.teaser.body,
    Preview: OrbitTeaser,
  },
};
