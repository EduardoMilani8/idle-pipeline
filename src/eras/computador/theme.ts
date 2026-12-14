import type { ThemeTokens } from '../types';

/**
 * The computer era: a circuit board, the green of the solder mask with copper
 * traces and white silkscreen. The first dark era. Text contrast on the board
 * and on the dialogs' lighter green: silkscreen 8,4 and 7,3:1, muted 6,0 and
 * 5,2:1, disabled 5,2 and 4,5:1, danger 5,7 and 4,9:1. Copper and the dashed
 * color are for drawing only.
 */
export const computadorTheme: ThemeTokens = {
  paper: '#1F4D36',
  paperLight: '#24573D',
  ink: '#F1EFE4',
  inkStrong: '#FFFFFF',
  textMuted: '#C3D0BE',
  disabled: '#B3C3AF',
  dashed: '#6E8F79',
  track: '#2F6B4C',
  grid: '#24573D',
  danger: '#FFB4A2',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const COMPUTADOR_COLORS = {
  /** Copper traces. Drawing only. */
  copper: '#D08A45',
  /** Gold contacts and the utilization bar (5,4:1 on the board). */
  gold: '#E0BD62',
  /** Darker green: chips, the socket, the terminal's screen. */
  chip: '#18402C',
  screen: '#0F2419',
  /** RAM sticks. */
  stick: '#2F7A52',
  /** A disk platter. */
  platter: '#C9CCD4',
} as const;
