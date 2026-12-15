// The computer era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
import { getLevel } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import ComputadorDatasheet from './ComputadorDatasheet.svelte';
import ComputadorDrawing from './ComputadorDrawing.svelte';
import { describeUpgrade } from './describe';
import { COMPUTADOR_LAYOUT } from './layout';
import { COMPUTADOR_BALANCE } from './balance';
import { connectionBonus } from '../pieces';
import ConnectionPreview from './ConnectionPreview.svelte';
import { COMPUTADOR, computadorLogic } from './logic';
import MiniComputador from './MiniComputador.svelte';
import NetworkTeaser from './NetworkTeaser.svelte';
import type { ComputadorStats } from './stats';
import { computadorTheme } from './theme';

const commands = t.currency.commands;
const connection = t.transition.computador;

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
  // The connection: the computer, with its disk, becomes the office's server.
  transitionView: {
    name: connection.name,
    feminine: true,
    effect: connection.effect,
    body: connection.body,
    piece: (stats) => [
      connection.disk(t.computador.diskNames[stats.disk], formatPercent(stats.waitShare)),
      connection.cpu(formatPercent(stats.utilization)),
    ],
    bonus: (stats) => connection.bonus(formatDecimal(connectionBonus({ waitShare: stats.waitShare }))),
    later: connection.later,
    confirm: connection.confirm,
    eraName: t.computador.eraName,
    coverLabel: connection.cover,
    Preview: ConnectionPreview,
  },
  // The "?" card once the compiler is installed stays as a warning, until the connection is ready.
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
