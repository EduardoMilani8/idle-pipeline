// The planet era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber } from '../../core/format';
import { t } from '../../i18n';
import { planetBonus } from '../pieces';
import type { EraModule } from '../types';
import { PLANETA_BALANCE } from './balance';
import { describeUpgrade, formatCelsius, formatKardashev, formatWatts } from './describe';
import LaunchPreview from './LaunchPreview.svelte';
import { PLANETA_LAYOUT } from './layout';
import { planetaLogic } from './logic';
import MiniPlaneta from './MiniPlaneta.svelte';
import OrbitTeaser from './OrbitTeaser.svelte';
import PlanetaDatasheet from './PlanetaDatasheet.svelte';
import PlanetaDrawing from './PlanetaDrawing.svelte';
import type { PlanetaStats } from './stats';
import { planetaTheme } from './theme';

const calculations = t.currency.calculations;
const launch = t.transition.planeta;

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
  // To orbit: a type I civilization on a planet still cool enough.
  transitionView: {
    name: launch.name,
    feminine: true,
    effect: launch.effect,
    body: launch.body,
    piece: (stats) => [launch.power(formatWatts(stats.watts), formatKardashev(stats.kardashev)), launch.warming(formatCelsius(stats.warmingC))],
    bonus: (stats) => launch.bonus(formatDecimal(planetBonus({ watts: stats.watts }))),
    later: launch.later,
    confirm: launch.confirm,
    eraName: t.planeta.eraName,
    coverLabel: launch.cover,
    Preview: LaunchPreview,
  },
  // The "?" card close to type I stays as a warning, until the way out is ready.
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
