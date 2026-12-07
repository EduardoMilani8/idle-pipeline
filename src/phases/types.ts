// A phase as the UI sees it: the game rules (PhaseLogic, defined in the core)
// plus how it looks (theme) and how it is drawn (View).
import type { Component } from 'svelte';
import type { UpgradeStatus } from '../core/engine';
import type { PhaseLogic } from '../core/phase';
import type { GameState } from '../core/state';
import type { Stats } from '../core/stats';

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

/** Props every phase drawing receives. */
export interface PhaseViewProps {
  state: GameState;
  stats: Stats;
  /** Reduce-animations setting or the system's prefers-reduced-motion. */
  reduceMotion?: boolean;
}

/** Texts of a market card. */
export interface UpgradeTexts {
  name: string;
  /** One-line effect of the next level, or "completo". */
  effect: string;
  /** Why it is locked, when it is. */
  requirement: string | null;
}

export interface PhaseModule extends PhaseLogic {
  theme: ThemeTokens;
  /** The drawing of this phase (Phase 1: the CPU in pencil). */
  View: Component<PhaseViewProps>;
  /** Market card texts for one of this phase's upgrades. */
  describeUpgrade(status: UpgradeStatus): UpgradeTexts;
}
