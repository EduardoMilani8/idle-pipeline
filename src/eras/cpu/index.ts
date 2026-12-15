// The processor era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatHz, formatNumber } from '../../core/format';
import { hasFlag } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import CacheTeaser from './CacheTeaser.svelte';
import TapeoutPreview from './TapeoutPreview.svelte';
import CpuDatasheet from './CpuDatasheet.svelte';
import CpuDrawing from './CpuDrawing.svelte';
import MiniCpu from './MiniCpu.svelte';
import { describeUpgrade } from './describe';
import { tapeoutInMemory } from '../pieces';
import { CPU_FLAGS, cpuLogic } from './logic';
import type { CpuStats } from './stats';
import { cpuTheme } from './theme';

const instructions = t.currency.instructions;
const tapeout = t.transition.cpu;

export const cpuEra: EraModule<CpuStats> = {
  ...cpuLogic,
  number: 2,
  name: t.transition.cpu.eraName,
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
  // The Tape-out: the processor, frozen, goes to the memory era.
  transitionView: {
    name: tapeout.name,
    effect: tapeout.effect,
    body: tapeout.body,
    piece: (stats, state) => {
      const piece = cpuLogic.transition!.result(state, stats);
      return [tapeout.processor(formatHz(piece.clockHz), formatDecimal(piece.ipc, 1), piece.widthBits), tapeout.extra(piece.extraClockLevels)];
    },
    bonus: (stats, state) => {
      const piece = cpuLogic.transition!.result(state, stats);
      const inMemory = tapeoutInMemory({ clockHz: piece.clockHz, ipc: piece.ipc, widthBits: piece.widthBits, extraClockLevels: piece.extraClockLevels });
      return tapeout.bonus(inMemory.wordBytes, formatDecimal(inMemory.bonus));
    },
    later: tapeout.later,
    confirm: tapeout.confirm,
    eraName: tapeout.eraName,
    coverLabel: tapeout.cover,
    Preview: TapeoutPreview,
  },
  // The "?" card at 60% stays as a warning, until the Tape-out is ready.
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
