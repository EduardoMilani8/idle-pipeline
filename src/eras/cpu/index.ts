// The processor era as the UI sees it: rules + theme + drawing + texts.
import { formatNumber } from '../../core/format';
import { hasFlag } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import CacheTeaser from './CacheTeaser.svelte';
import CpuDatasheet from './CpuDatasheet.svelte';
import CpuDrawing from './CpuDrawing.svelte';
import MiniCpu from './MiniCpu.svelte';
import { describeUpgrade } from './describe';
import { CPU_FLAGS, cpuLogic } from './logic';
import type { CpuStats } from './stats';
import { cpuTheme } from './theme';

const instructions = t.currency.instructions;

export const cpuEra: EraModule<CpuStats> = {
  ...cpuLogic,
  number: 2,
  theme: cpuTheme,
  currency: {
    amount: (value) => formatNumber(value),
    perSecond: (rate) => instructions.perSecond(formatNumber(rate, { round: true })),
    toSpend: (value) => instructions.toSpend(formatNumber(value)),
    costAria: (cost) => instructions.cost(formatNumber(cost, { round: true })),
    short: (value) => formatNumber(value, { round: true }),
    produced: instructions.produced,
  },
  // The CLOCK block of the drawing: SVG (184, 100, 150 × 92) + drawing offset (150, 140).
  clickTarget: {
    x: 334,
    y: 240,
    width: 150,
    height: 92,
    aria: (gain) => t.manual.clickAria(gain),
    hint: t.manual.hint,
    hintAt: { x: 64, y: 262 },
  },
  View: CpuDrawing,
  MiniView: MiniCpu,
  Datasheet: CpuDatasheet,
  describeUpgrade,
  teaser: {
    isTeased: (state) => hasFlag(state, CPU_FLAGS.cacheTeaser),
    name: t.teaser.name,
    effect: t.teaser.effect,
    aria: t.teaser.aria,
    title: t.teaser.comingSoonTitle,
    body: t.teaser.comingSoonBody,
    Preview: CacheTeaser,
  },
};
