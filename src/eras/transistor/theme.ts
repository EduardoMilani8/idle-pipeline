import type { ThemeTokens } from '../types';

/**
 * The transistor era: the yellow room of a fab, where the light is amber so it
 * does not expose the photoresist (docs/design/referencias/estetica-ato-1.png).
 * Text contrast on amber: ink 9,5:1, muted 6,1:1, disabled 4,7:1; the dashed
 * color is for lines only.
 */
export const transistorTheme: ThemeTokens = {
  paper: '#F2C230',
  paperLight: '#FFF4CF',
  ink: '#2B2108',
  inkStrong: '#1E1705',
  textMuted: '#4E3F0C',
  disabled: '#645010',
  dashed: '#9C7D1A',
  track: '#D9A920',
  grid: '#E5B628',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const TRANSISTOR_COLORS = {
  /** The UV light and the printed pattern. Drawing only (4,5:1 on amber). */
  uv: '#5B2DD6',
  /** Bare silicon: the wafer. */
  silicon: '#C9CCD4',
  /** The mask's chrome. */
  chrome: '#2B2108',
} as const;
