// The computer era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { getLevel } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import ComputadorDatasheet from './ComputadorDatasheet.svelte';
import ComputadorDrawing from './ComputadorDrawing.svelte';
import { describeUpgrade } from './describe';
import { COMPUTADOR_LAYOUT } from './layout';
import { COMPUTADOR_BALANCE } from './balance';
import { COMPUTADOR, computadorLogic } from './logic';
import MiniComputador from './MiniComputador.svelte';
import NetworkTeaser from './NetworkTeaser.svelte';
import type { ComputadorStats } from './stats';
import { computadorTheme } from './theme';

const commands = t.currency.commands;

export const computadorEra: EraModule<ComputadorStats> = {
  ...computadorLogic,
  number: 4,
  name: t.computador.eraName,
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
  // Era 5 is not built yet: the "?" card once the compiler is installed, then
  // "Em breve: Rede local" when the CPU is busy too (the era's end).
  teaser: {
    isTeased: (state) => getLevel(state, COMPUTADOR.programs) >= COMPUTADOR_BALANCE.complete.compilerLevel,
    name: t.teaser.name,
    effect: t.computador.teaser.effect,
    aria: t.teaser.aria,
    title: t.computador.teaser.title,
    body: t.computador.teaser.body,
    Preview: NetworkTeaser,
  },
};
