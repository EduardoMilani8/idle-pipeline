import type { ThemeTokens } from '../types';

/**
 * The memory era: rubylith film on a light table, the way the first chips'
 * masks were cut by hand (docs/design/referencias/estetica-ato-1.png). Text
 * contrast on the light table: ink 16,4:1, muted 7,4:1, disabled 5,3:1; light
 * text on the red film 5,4:1. The dashed color is for lines only.
 */
export const memoriaTheme: ThemeTokens = {
  paper: '#FBFAF5',
  paperLight: '#FFFFFF',
  ink: '#1E1B18',
  inkStrong: '#120F0D',
  textMuted: '#57524A',
  disabled: '#6E685E',
  dashed: '#B9B3A6',
  track: '#E2DDD1',
  grid: '#ECE8DE',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const MEMORIA_COLORS = {
  /** The red film. Light text on it: 5,4:1. */
  ruby: '#C42B2B',
  /** A corner of film being peeled. */
  peel: '#E9958D',
  /** The processor seen under the film. */
  under: '#B9B3A6',
} as const;
