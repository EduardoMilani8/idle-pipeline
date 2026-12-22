import type { ThemeTokens } from '../types';

/**
 * The orbit era: an old celestial chart, violet night and gold ink. Text
 * contrast on the chart and on the dialogs' lighter violet: ink 15,2 and
 * 14,0:1, muted 8,3 and 7,6:1, disabled 5,8 and 5,3:1. Gold, cyan, coral and
 * green also pass as text; the dashed color is for shapes only.
 */
export const orbitaTheme: ThemeTokens = {
  paper: '#14102A',
  paperLight: '#1D1838',
  ink: '#EFE9DC',
  inkStrong: '#FFFFFF',
  textMuted: '#B3AACB',
  disabled: '#968DB2',
  dashed: '#554C78',
  track: '#2A2348',
  grid: '#191433',
  danger: '#FF9E8A',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const ORBITA_COLORS = {
  /** The payload, the orbits' ink. */
  gold: '#E8C872',
  /** The propellant. */
  cyan: '#8FD3E8',
  /** Fire, flipped bits. */
  coral: '#FF9E8A',
  /** Corrected bits. */
  green: '#8FD694',
  earth: '#2F5D8C',
  land: '#6E9C7A',
  moon: '#CFC8D8',
} as const;
