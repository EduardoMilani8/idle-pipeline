// A phase as the UI sees it: the game rules (PhaseLogic, defined in the core)
// plus how it looks (theme) and how it is drawn (View).
import type { Component } from 'svelte';
import type { PhaseLogic } from '../core/phase';

export type { PhaseLogic, UpgradeDef } from '../core/phase';

/** Colors and fonts of a phase; applied as CSS custom properties. */
export interface ThemeTokens {
  paper: string;
  paperLight: string;
  ink: string;
  inkStrong: string;
  textMuted: string;
  disabled: string;
  dashed: string;
  track: string;
  grid: string;
  fontDisplay: string;
  fontMono: string;
  fontHand: string;
}

export interface PhaseModule extends PhaseLogic {
  theme: ThemeTokens;
  /** The drawing of this phase (Phase 1: the CPU in pencil). */
  View: Component;
}
