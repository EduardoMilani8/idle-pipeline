// The AI era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber } from '../../core/format';
import { t } from '../../i18n';
import { modelBonus } from '../pieces';
import type { EraModule } from '../types';
import { IA_BALANCE } from './balance';
import CityTeaser from './CityTeaser.svelte';
import { describeUpgrade, formatLoss, formatSize } from './describe';
import IaDatasheet from './IaDatasheet.svelte';
import IaDrawing from './IaDrawing.svelte';
import { IA_LAYOUT } from './layout';
import { iaLogic } from './logic';
import MiniIa from './MiniIa.svelte';
import type { IaStats } from './stats';
import { iaTheme } from './theme';
import TrainedPreview from './TrainedPreview.svelte';

const answers = t.currency.answers;
const trained = t.transition.ia;

export const iaEra: EraModule<IaStats> = {
  ...iaLogic,
  number: 7,
  name: t.ia.eraName,
  theme: iaTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => answers.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => answers.toSpend(formatNumber(value)),
    costAria: (cost) => answers.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: answers.produced,
  },
  // "Tu ajustas os pesos": the sliders.
  clickTarget: {
    ...IA_LAYOUT.clickTarget,
    aria: (gain) => t.ia.clickAria(gain),
    hint: t.ia.hint,
    hintAt: IA_LAYOUT.hintAt,
  },
  View: IaDrawing,
  MiniView: MiniIa,
  Datasheet: IaDatasheet,
  describeUpgrade,
  // The finished training, ready with the loss of the Chinchilla model.
  transitionView: {
    name: trained.name,
    effect: trained.effect,
    body: trained.body,
    piece: (stats) => [trained.loss(formatLoss(stats.loss)), trained.params(formatSize(stats.params))],
    bonus: (stats) => trained.bonus(formatDecimal(modelBonus({ loss: stats.loss }))),
    later: trained.later,
    confirm: trained.confirm,
    eraName: t.ia.eraName,
    coverLabel: trained.cover,
    Preview: TrainedPreview,
  },
  // The "?" card with 1 billion parameters stays as a warning, until the training is finished.
  teaser: {
    isTeased: (state) => iaLogic.computeStats(state, state.results).params >= IA_BALANCE.teaserParams,
    name: t.teaser.name,
    effect: t.ia.teaser.effect,
    aria: t.teaser.aria,
    title: t.ia.teaser.title,
    body: t.ia.teaser.body,
    Preview: CityTeaser,
  },
};
