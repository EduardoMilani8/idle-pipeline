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
  /** Clicks on the clock crystal in this session; each new one plays a pulse. */
  clicks?: number;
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

/** The bottleneck pointing at the next phase: the "?" card and the "coming soon" screen. */
export interface NextPhaseTeaser {
  /** The "?" card is in the market. */
  isTeased(state: GameState): boolean;
  name: string;
  effect: string;
  aria: string;
  title: string;
  body: string;
  /** A glimpse of the next phase for the "coming soon" screen. */
  Preview?: Component;
}

export interface PhaseModule extends PhaseLogic {
  theme: ThemeTokens;
  /** The drawing of this phase (Phase 1: the CPU in pencil). */
  View: Component<PhaseViewProps>;
  /** The small drawing for the mini window. */
  MiniView: Component<PhaseViewProps>;
  /** Market card texts for one of this phase's upgrades. */
  describeUpgrade(status: UpgradeStatus): UpgradeTexts;
  /** What comes after this phase, if anything. */
  nextPhase?: NextPhaseTeaser;
}

/** Flag set once the player has closed the "coming soon" screen of a phase. */
export const comingSoonSeenFlag = (phaseId: string) => `${phaseId}.comingSoonSeen`;

/** Same, for the second showing, after every piece has been bought. */
export const allBoughtSeenFlag = (phaseId: string) => `${phaseId}.allBoughtSeen`;
