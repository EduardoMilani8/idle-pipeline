import type { ThemeTokens } from '../types';

/**
 * The planet era: the Earth at night, as the space station sees it. Text
 * contrast on the night and on the dialogs' lighter blue: ink 15,9 and
 * 14,4:1, muted 8,5 and 7,7:1, disabled 6,1 and 5,5:1. Gold, cyan, coral and
 * green also pass as text; the land and the dashed color are for shapes only.
 */
export const planetaTheme: ThemeTokens = {
  paper: '#0A1022',
  paperLight: '#121A30',
  ink: '#E8ECF6',
  inkStrong: '#FFFFFF',
  textMuted: '#A3AEC6',
  disabled: '#8894AE',
  dashed: '#46536F',
  track: '#1D2742',
  grid: '#10182D',
  danger: '#FF9E8A',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const PLANETA_COLORS = {
  ocean: '#1B3157',
  land: '#4A5B52',
  /** The city lights, the Sun's share. */
  gold: '#FFCF6B',
  /** The satellites, the vacuum. */
  cyan: '#7FD6E8',
  /** Fossil fuels, too much heat. */
  coral: '#FF9E8A',
  /** The cables. */
  cable: '#C9A2FF',
  green: '#8FD694',
} as const;
