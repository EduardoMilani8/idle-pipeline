// The city era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { CIDADE_BALANCE } from './balance';
import CidadeDatasheet from './CidadeDatasheet.svelte';
import CidadeDrawing from './CidadeDrawing.svelte';
import ContinentTeaser from './ContinentTeaser.svelte';
import { describeUpgrade } from './describe';
import { CIDADE_LAYOUT } from './layout';
import { cidadeLogic } from './logic';
import MiniCidade from './MiniCidade.svelte';
import type { CidadeStats } from './stats';
import { cidadeTheme } from './theme';

const connections = t.currency.connections;

export const cidadeEra: EraModule<CidadeStats> = {
  ...cidadeLogic,
  number: 8,
  name: t.cidade.eraName,
  theme: cidadeTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => connections.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => connections.toSpend(formatNumber(value)),
    costAria: (cost) => connections.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: connections.produced,
  },
  // "Tu acendes os postes": the lamp posts.
  clickTarget: {
    ...CIDADE_LAYOUT.clickTarget,
    aria: (gain) => t.cidade.clickAria(gain),
    hint: t.cidade.hint,
    hintAt: CIDADE_LAYOUT.hintAt,
  },
  View: CidadeDrawing,
  MiniView: MiniCidade,
  Datasheet: CidadeDatasheet,
  describeUpgrade,
  // The "?" card with a quarter of a million homes, then "Em breve: Continente".
  teaser: {
    isTeased: (state) => cidadeLogic.computeStats(state, state.results).homes >= CIDADE_BALANCE.teaserHomes,
    name: t.teaser.name,
    effect: t.cidade.teaser.effect,
    aria: t.teaser.aria,
    title: t.cidade.teaser.title,
    body: t.cidade.teaser.body,
    Preview: ContinentTeaser,
  },
};
