import type { ThemeTokens } from '../types';

/**
 * The local network era: a floor plan in cyanotype, white lines on Prussian
 * blue. The second dark era. Text contrast on the plan and on the dialogs'
 * lighter blue: white 8,1 and 6,6:1, muted 5,7 and 4,7:1, disabled 5,6 and
 * 4,5:1, danger 6,0 and 4,8:1. The amber of the packets and the coral of an
 * overloaded queue are for drawing only.
 */
export const redeTheme: ThemeTokens = {
  paper: '#1B4C82',
  paperLight: '#215A96',
  ink: '#F4F7FB',
  inkStrong: '#FFFFFF',
  textMuted: '#C3D3E8',
  disabled: '#C1D2E7',
  dashed: '#7FA3CC',
  track: '#2A62A0',
  grid: '#24578F',
  danger: '#FFC9C0',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const REDE_COLORS = {
  /** Packets and the dot on the response time curve. Drawing only. */
  packet: '#F5C451',
  /** An overloaded queue (past 90% busy). Drawing only. */
  overload: '#FFA89C',
} as const;
