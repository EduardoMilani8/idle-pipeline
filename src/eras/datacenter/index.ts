// The datacenter era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import DatacenterDatasheet from './DatacenterDatasheet.svelte';
import DatacenterDrawing from './DatacenterDrawing.svelte';
import { describeUpgrade } from './describe';
import { DATACENTER_LAYOUT } from './layout';
import { datacenterLogic } from './logic';
import MiniDatacenter from './MiniDatacenter.svelte';
import type { DatacenterStats } from './stats';
import { datacenterTheme } from './theme';

const tasks = t.currency.tasks;

export const datacenterEra: EraModule<DatacenterStats> = {
  ...datacenterLogic,
  number: 6,
  name: t.datacenter.eraName,
  theme: datacenterTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => tasks.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => tasks.toSpend(formatNumber(value)),
    costAria: (cost) => tasks.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: tasks.produced,
  },
  // "Tu ligas os cabos": the first rack.
  clickTarget: {
    ...DATACENTER_LAYOUT.clickTarget,
    aria: (gain) => t.datacenter.clickAria(gain),
    hint: t.datacenter.hint,
    hintAt: DATACENTER_LAYOUT.hintAt,
  },
  View: DatacenterDrawing,
  MiniView: MiniDatacenter,
  Datasheet: DatacenterDatasheet,
  describeUpgrade,
};
