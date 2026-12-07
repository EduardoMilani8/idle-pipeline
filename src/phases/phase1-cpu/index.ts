// Phase 1 as the UI sees it: rules + theme + drawing.
import type { PhaseModule } from '../types';
import CpuDrawing from './CpuDrawing.svelte';
import { describeUpgrade } from './describe';
import { phase1Logic } from './logic';
import { phase1Theme } from './theme';

export const phase1: PhaseModule = {
  ...phase1Logic,
  theme: phase1Theme,
  View: CpuDrawing,
  describeUpgrade,
};
