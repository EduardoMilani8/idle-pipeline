// The AI era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { describeUpgrade } from './describe';
import IaDatasheet from './IaDatasheet.svelte';
import IaDrawing from './IaDrawing.svelte';
import { IA_LAYOUT } from './layout';
import { iaLogic } from './logic';
import MiniIa from './MiniIa.svelte';
import type { IaStats } from './stats';
import { iaTheme } from './theme';

const answers = t.currency.answers;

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
};
