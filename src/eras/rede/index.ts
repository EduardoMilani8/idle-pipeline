// The local network era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { getLevel } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { describeUpgrade } from './describe';
import { REDE_LAYOUT } from './layout';
import { REDE, redeLogic } from './logic';
import DatacenterTeaser from './DatacenterTeaser.svelte';
import MiniRede from './MiniRede.svelte';
import RedeDatasheet from './RedeDatasheet.svelte';
import RedeDrawing from './RedeDrawing.svelte';
import type { RedeStats } from './stats';
import { redeTheme } from './theme';

const packets = t.currency.packets;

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
  // Era 6 is not built yet: the "?" card with the first modem, then
  // "Em breve: Datacenter" with fiber and the users satisfied (the era's end).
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
