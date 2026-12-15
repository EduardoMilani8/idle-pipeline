// The transistor era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { processBonus } from '../pieces';
import { MASKS, TRANSISTOR_BALANCE } from './balance';
import ChipPreview from './ChipPreview.svelte';
import { describeUpgrade, formatMicrons } from './describe';
import { TRANSISTOR_LAYOUT } from './layout';
import { circuitYield, LAST_MASK, transistorLogic } from './logic';
import MiniTransistor from './MiniTransistor.svelte';
import type { TransistorStats } from './stats';
import { transistorTheme } from './theme';
import TransistorDatasheet from './TransistorDatasheet.svelte';
import TransistorDrawing from './TransistorDrawing.svelte';

const transistors = t.currency.transistors;
const ic = t.transition.transistor;
const lens = TRANSISTOR_BALANCE.lens;

export const transistorEra: EraModule<TransistorStats> = {
  ...transistorLogic,
  number: 1,
  name: t.transistor.eraName,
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
  // "Circuito integrado": the process size, frozen, goes to the processor as a bonus.
  transitionView: {
    name: ic.name,
    effect: ic.effect,
    body: ic.body,
    piece: (stats) => [
      ic.process(formatMicrons(stats.featureUm), lens.year[lens.featureUm.indexOf(stats.featureUm as (typeof lens.featureUm)[number])]),
      ic.alu(formatPercent(circuitYield(MASKS[LAST_MASK].transistors, stats.defectsPerTransistor))),
    ],
    bonus: (stats) => t.transition.bonus(formatDecimal(processBonus({ featureUm: stats.featureUm }))),
    later: ic.later,
    confirm: ic.confirm,
    eraName: t.transistor.eraName,
    coverLabel: ic.cover,
    Preview: ChipPreview,
  },
};
