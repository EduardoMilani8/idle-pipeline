import type { ThemeTokens } from '../types';

/**
 * The datacenter era: a dark server room, its LEDs in the colors of silicon
 * under the lens from the original design (gold, magenta, teal, violet). The
 * third dark era. Text contrast on the room and on the dialogs' lighter dark:
 * ink 15,3 and 13,9:1, muted 7,5 and 6,8:1, disabled 5,9 and 5,3:1, danger
 * 9,0 and 8,1:1. The LED colors are for drawing; gold and teal also pass as
 * text.
 */
export const datacenterTheme: ThemeTokens = {
  paper: '#0B0D11',
  paperLight: '#16191F',
  ink: '#E6E4DE',
  inkStrong: '#FFFFFF',
  textMuted: '#A3A19A',
  disabled: '#8F8D86',
  dashed: '#3A3E47',
  track: '#1F232B',
  grid: '#11141A',
  danger: '#FF8FA3',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing: the LEDs. */
export const DATACENTER_COLORS = {
  /** A server working on the parallel part. */
  working: '#3FC1B0',
  /** The one server doing the sequential part. */
  serial: '#E7C04A',
  /** Servers waiting for the sequential part. */
  waiting: '#D9468F',
  /** Servers on, but not joined by the network. */
  idle: '#6C7BFF',
  /** A server with no power. */
  off: '#22262E',
  /** The racks' metal. */
  rack: '#16191F',
} as const;
