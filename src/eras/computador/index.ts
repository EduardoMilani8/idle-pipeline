// The computer era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import ComputadorDatasheet from './ComputadorDatasheet.svelte';
import ComputadorDrawing from './ComputadorDrawing.svelte';
import { describeUpgrade } from './describe';
import { COMPUTADOR_LAYOUT } from './layout';
import { computadorLogic } from './logic';
import MiniComputador from './MiniComputador.svelte';
import type { ComputadorStats } from './stats';
import { computadorTheme } from './theme';

const commands = t.currency.commands;

export const computadorEra: EraModule<ComputadorStats> = {
  ...computadorLogic,
  number: 4,
  theme: computadorTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => commands.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => commands.toSpend(formatNumber(value)),
    costAria: (cost) => commands.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: commands.produced,
  },
  // "Tu és o usuário": the keyboard.
  clickTarget: {
    ...COMPUTADOR_LAYOUT.clickTarget,
    aria: (gain) => t.computador.clickAria(gain),
    hint: t.computador.hint,
    hintAt: COMPUTADOR_LAYOUT.hintAt,
  },
  View: ComputadorDrawing,
  MiniView: MiniComputador,
  Datasheet: ComputadorDatasheet,
  describeUpgrade,
};
