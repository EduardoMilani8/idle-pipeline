// An era as the UI sees it: the game rules (EraLogic, defined in the core)
// plus how it looks (theme), how it is drawn (View, MiniView) and its texts.
import type { Component } from 'svelte';
import type { Decimal } from '../core/decimal';
import type { UpgradeStatus } from '../core/engine';
import type { EraLogic, EraStats } from '../core/era';
import type { GameState } from '../core/state';

export type { AnyEraLogic, EraLogic, EraStats, UpgradeDef } from '../core/era';

/** Colors and fonts of an era; applied as CSS custom properties. */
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
  /** Warnings ("apagar tudo"). Optional: a dark red by default; dark eras need a lighter one. */
  danger?: string;
}

/** Props every era drawing receives. */
export interface EraViewProps<S extends EraStats = EraStats> {
  state: GameState;
  stats: S;
  /** Clicks on the era's manual action in this session; each new one plays a pulse. */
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

/** How the era's currency reads on screen. */
export interface CurrencyTexts {
  /** The big counter: "1,25 M" (instructions), "3,40 kg" (silicon). */
  amount(value: Decimal): string;
  /** Under the counter: "instruções · 96,4 k por segundo". */
  perSecond(rate: Decimal): string;
  /** The market's line: "1,25 M instruções pra gastar". */
  toSpend(value: Decimal): string;
  /** Accessible label of a cost: "Comprar Clock por 15 instruções". */
  costAria(cost: Decimal): string;
  /** A short rounded amount with its unit, for buttons and "+n": "1,10 k", "550 g". */
  short(value: Decimal): string;
  /** What was made while away, in the printed report: "instruções executadas". */
  produced: string;
}

/** The area of the drawing that is the era's manual action ("tu és o clock"). */
export interface ClickTarget {
  /** Position and size in design coordinates (1280 × 800). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Accessible label, given what the next click is worth. */
  aria(gain: string): string;
  /** Handwritten hint shown while the era has no automatic production. */
  hint: readonly string[];
  /** Where the hint is written, in design coordinates. */
  hintAt: { x: number; y: number };
}

/** The bottleneck pointing at an era that is not built yet: the "?" card and the "coming soon" screen. */
export interface NextEraTeaser {
  /** The "?" card is in the market. */
  isTeased(state: GameState): boolean;
  name: string;
  effect: string;
  aria: string;
  title: string;
  body: string;
  /** A glimpse of the next era for the "coming soon" screen. */
  Preview?: Component;
}

export interface EraModule<S extends EraStats = EraStats> extends EraLogic<S> {
  /** Position in the route (0 raw materials, 1 transistor, 2 processor…). Shown as "ERA 2". */
  number: number;
  /** The era's name ("Matéria-prima", "Processador"). */
  name: string;
  theme: ThemeTokens;
  currency: CurrencyTexts;
  clickTarget: ClickTarget;
  /** The drawing of this era (the processor: the CPU in pencil). */
  View: Component<EraViewProps<S>>;
  /** The small drawing for the mini window. */
  MiniView: Component<EraViewProps<S>>;
  /** The production formula with the current values (Settings → datasheet). */
  Datasheet: Component<{ stats: S }>;
  /** Market card texts for one of this era's upgrades (the state gives current values). */
  describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts;
  /** What comes after this era, while that era is not built yet. */
  teaser?: NextEraTeaser;
  /** How this era's way out looks (the rules are in `transition`, from EraLogic). */
  transitionView?: EraTransitionView<S>;
}

/**
 * The texts and drawing of an era's way out: the market card when it is ready
 * and the screen that shows what the player takes along.
 */
export interface EraTransitionView<S extends EraStats = EraStats> {
  /** The card and the screen's title: "Primeiro wafer". */
  name: string;
  /** The name is feminine ("Conexão"): "pronta!", "Ver a Conexão". */
  feminine?: boolean;
  /** Handwritten line on the card. */
  effect: string;
  body: string;
  /** What the player takes along, from the current stats ("wafer de 300 mm"). */
  piece(stats: S, state: GameState): string[];
  /** What it is worth in the next era ("bônus no Processador: produção ×1,25"). */
  bonus(stats: S, state: GameState): string;
  /** Why staying a bit longer can pay off. */
  later: string;
  confirm: string;
  /** The era's name on the notebook cover when it closes ("Matéria-prima"). */
  eraName: string;
  /** The small caps line on that cover ("caderno de campo", "sala amarela"). */
  coverLabel: string;
  /** A drawing of the piece. */
  Preview?: Component<{ stats: S }>;
}

/** Eras with different stats in one list (each era's own code stays typed). */
// The stats type is erased here on purpose: the UI only passes each era its own stats.
export type AnyEraModule = EraModule<any>;

/** Flag set once the player has closed the "coming soon" screen of an era. */
export const comingSoonSeenFlag = (eraId: string) => `${eraId}.comingSoonSeen`;

/** Same, for the second showing, after every piece has been bought. */
export const allBoughtSeenFlag = (eraId: string) => `${eraId}.allBoughtSeen`;
