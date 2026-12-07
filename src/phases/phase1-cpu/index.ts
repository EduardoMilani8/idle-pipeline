// Phase 1 as the UI sees it: rules + theme + drawing.
import { hasFlag } from '../../core/state';
import { t } from '../../i18n';
import type { PhaseModule } from '../types';
import CacheTeaser from './CacheTeaser.svelte';
import CpuDrawing from './CpuDrawing.svelte';
import MiniCpu from './MiniCpu.svelte';
import { describeUpgrade } from './describe';
import { CPU_FLAGS, phase1Logic } from './logic';
import { phase1Theme } from './theme';

export const phase1: PhaseModule = {
  ...phase1Logic,
  theme: phase1Theme,
  View: CpuDrawing,
  MiniView: MiniCpu,
  describeUpgrade,
  nextPhase: {
    isTeased: (state) => hasFlag(state, CPU_FLAGS.cacheTeaser),
    name: t.teaser.name,
    effect: t.teaser.effect,
    aria: t.teaser.aria,
    title: t.teaser.comingSoonTitle,
    body: t.teaser.comingSoonBody,
    Preview: CacheTeaser,
  },
};
