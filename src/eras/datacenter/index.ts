// The datacenter era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import { deployBonus } from '../pieces';
import type { EraModule } from '../types';
import DatacenterDatasheet from './DatacenterDatasheet.svelte';
import DatacenterDrawing from './DatacenterDrawing.svelte';
import DeployPreview from './DeployPreview.svelte';
import { describeUpgrade, formatCount, formatSpeedup } from './describe';
import { DATACENTER_LAYOUT } from './layout';
import { datacenterLogic } from './logic';
import { DATACENTER_BALANCE } from './balance';
import AiTeaser from './AiTeaser.svelte';
import MiniDatacenter from './MiniDatacenter.svelte';
import type { DatacenterStats } from './stats';
import { datacenterTheme } from './theme';

const tasks = t.currency.tasks;
const deploy = t.transition.datacenter;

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
  // The deploy: the room goes to work on training models, and its speedup
  // becomes the computing power of the GPU campus.
  transitionView: {
    name: deploy.name,
    effect: deploy.effect,
    body: deploy.body,
    piece: (stats) => [deploy.speedup(formatSpeedup(stats.speedup)), deploy.servers(formatCount(stats.servers))],
    bonus: (stats) => deploy.bonus(formatDecimal(deployBonus({ speedup: stats.speedup }))),
    later: deploy.later,
    confirm: deploy.confirm,
    eraName: t.datacenter.eraName,
    coverLabel: deploy.cover,
    Preview: DeployPreview,
  },
  // The "?" card with 1.024 servers working together stays as a warning, until the deploy is ready.
  teaser: {
    isTeased: (state: GameState) => datacenterLogic.computeStats(state, state.results).servers >= DATACENTER_BALANCE.teaserServers,
    name: t.teaser.name,
    effect: t.datacenter.teaser.effect,
    aria: t.teaser.aria,
    title: t.datacenter.teaser.title,
    body: t.datacenter.teaser.body,
    Preview: AiTeaser,
  },
};
