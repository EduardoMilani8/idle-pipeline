import type { ThemeTokens } from '../types';

/**
 * The AI era: lab graph paper, light again after three dark eras, with a red
 * and a blue pen. Text contrast on the paper and on the dialogs' lighter
 * paper: ink 13,6 and 14,5:1, muted 5,7 and 6,1:1, disabled 4,6 and 4,8:1.
 * Both pens also pass as text (red 5,5:1, blue 6,6:1); the dashed color is
 * for lines only.
 */
export const iaTheme: ThemeTokens = {
  paper: '#F3F6EC',
  paperLight: '#FBFCF7',
  ink: '#1E2A22',
  inkStrong: '#111A14',
  textMuted: '#56645A',
  disabled: '#66736A',
  dashed: '#9DB09A',
  track: '#DCE6D2',
  grid: '#D6E3CB',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing: the pens. */
export const IA_COLORS = {
  /** The run of now, the floor. */
  red: '#B83227',
  /** The frontier, the campus's work. */
  blue: '#2A55A0',
  /** A light wash behind the floor's part of the loss. */
  redWash: '#F1D6CF',
} as const;
