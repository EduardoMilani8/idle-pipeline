// The transistor era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { describeUpgrade } from './describe';
import { TRANSISTOR_LAYOUT } from './layout';
import { transistorLogic } from './logic';
import MiniTransistor from './MiniTransistor.svelte';
import type { TransistorStats } from './stats';
import { transistorTheme } from './theme';
import TransistorDatasheet from './TransistorDatasheet.svelte';
import TransistorDrawing from './TransistorDrawing.svelte';

const transistors = t.currency.transistors;

export const transistorEra: EraModule<TransistorStats> = {
  ...transistorLogic,
  number: 1,
  theme: transistorTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => transistors.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => transistors.toSpend(formatNumber(value)),
    costAria: (cost) => transistors.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: transistors.produced,
  },
  // The UV lamp and its switch.
  clickTarget: {
    ...TRANSISTOR_LAYOUT.clickTarget,
    aria: (gain) => t.transistor.clickAria(gain),
    hint: t.transistor.hint,
    hintAt: TRANSISTOR_LAYOUT.hintAt,
  },
  View: TransistorDrawing,
  MiniView: MiniTransistor,
  Datasheet: TransistorDatasheet,
  describeUpgrade,
};
