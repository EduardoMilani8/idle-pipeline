// The local network era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatNumber } from '../../core/format';
import { getLevel } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { describeUpgrade, percent, serviceName } from './describe';
import { onlineBonus } from '../pieces';
import OnlinePreview from './OnlinePreview.svelte';
import { REDE_LAYOUT } from './layout';
import { REDE, redeLogic } from './logic';
import DatacenterTeaser from './DatacenterTeaser.svelte';
import MiniRede from './MiniRede.svelte';
import RedeDatasheet from './RedeDatasheet.svelte';
import RedeDrawing from './RedeDrawing.svelte';
import type { RedeStats } from './stats';
import { redeTheme } from './theme';

const packets = t.currency.packets;
const online = t.transition.rede;

export const redeEra: EraModule<RedeStats> = {
  ...redeLogic,
  number: 5,
  name: t.rede.eraName,
  theme: redeTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => packets.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => packets.toSpend(formatNumber(value)),
    costAria: (cost) => packets.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: packets.produced,
  },
  // "Tu és o pacote": click the server to carry a request to it.
  clickTarget: {
    ...REDE_LAYOUT.clickTarget,
    aria: (gain) => t.rede.clickAria(gain),
    hint: t.rede.hint,
    hintAt: REDE_LAYOUT.hintAt,
  },
  View: RedeDrawing,
  MiniView: MiniRede,
  Datasheet: RedeDatasheet,
  describeUpgrade,
  // Going online: the office's service goes out to the world, and the users'
  // satisfaction becomes the datacenter's SLA.
  transitionView: {
    name: online.name,
    effect: online.effect,
    body: online.body,
    piece: (stats) => [online.satisfaction(percent(stats.satisfaction)), online.service(serviceName(stats.services))],
    bonus: (stats) => online.bonus(formatDecimal(onlineBonus({ satisfaction: stats.satisfaction }))),
    later: online.later,
    confirm: online.confirm,
    eraName: t.rede.eraName,
    coverLabel: online.cover,
    Preview: OnlinePreview,
  },
  // The "?" card with the first modem stays as a warning, until going online is ready.
  teaser: {
    isTeased: (state) => getLevel(state, REDE.internet) > 0,
    name: t.teaser.name,
    effect: t.rede.teaser.effect,
    aria: t.teaser.aria,
    title: t.rede.teaser.title,
    body: t.rede.teaser.body,
    Preview: DatacenterTeaser,
  },
};
