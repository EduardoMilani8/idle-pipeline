import type { ThemeTokens } from '../types';

/**
 * The continent era: a school atlas, pale sea and cream land. Text contrast on
 * the paper and on the dialogs' lighter paper: ink 12,4 and 13,7:1, muted 5,5
 * and 6,0:1, disabled 4,6 and 5,1:1. The sea blue, the red and the amber also
 * pass as text; the dashed color and the land are for shapes only.
 */
export const continenteTheme: ThemeTokens = {
  paper: '#E9EFEA',
  paperLight: '#F6F9F5',
  ink: '#1D2B33',
  inkStrong: '#101A20',
  textMuted: '#50626A',
  disabled: '#5D6D76',
  dashed: '#93A6A8',
  track: '#D3DEDA',
  grid: '#D6E1DC',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const CONTINENTE_COLORS = {
  land: '#F7F0DA',
  /** The fiber, a request on its way. */
  red: '#B23A2E',
  /** The cloud regions, the copies. */
  sea: '#2B6777',
  /** The CDN: answered at home. */
  amber: '#8A5A00',
  /** Colors of light in the same fiber (WDM). */
  waves: ['#B23A2E', '#D0761E', '#8A8A00', '#3F7D3A', '#2B6777', '#33539E', '#6A3F96', '#9C2F6F'],
} as const;
