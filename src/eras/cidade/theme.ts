import type { ThemeTokens } from '../types';

/**
 * The city era: a printed city map. Act III is cartography. Text contrast on
 * the paper and on the dialogs' lighter paper: ink 12,3 and 13,5:1, muted
 * 5,4 and 6,0:1, disabled 4,5 and 5,0:1. The map's blue, red and green also
 * pass as text; the dashed color, the park and the lights are for shapes only.
 */
export const cidadeTheme: ThemeTokens = {
  paper: '#F2ECDC',
  paperLight: '#FAF7EE',
  ink: '#2A2833',
  inkStrong: '#17161D',
  textMuted: '#625D66',
  disabled: '#6E6972',
  dashed: '#A89F8C',
  track: '#E0D7C0',
  grid: '#E2D9C4',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const CIDADE_COLORS = {
  /** The river, the plants' power. */
  blue: '#2F6690',
  water: '#BCD3DF',
  /** The fiber, and the hours in the dark. */
  red: '#B03A2E',
  /** The batteries. */
  green: '#4A7038',
  park: '#C9D8B0',
  /** A lit window, a lit lamp. */
  light: '#F2B632',
  /** The night over the map. */
  night: '#1C2440',
} as const;
