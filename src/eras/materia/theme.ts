import type { ThemeTokens } from '../types';

/**
 * The raw materials era: a geologist's field notebook, charcoal on kraft
 * paper (docs/design/referencias/estetica-ato-1.png). Text contrast on kraft:
 * ink 8,6:1, muted 5,7:1, disabled 4,7:1; the dashed color is for lines only.
 */
export const materiaTheme: ThemeTokens = {
  paper: '#D6C29C',
  paperLight: '#F3EDE0',
  ink: '#2B2622',
  inkStrong: '#1F1A16',
  textMuted: '#4F4132',
  disabled: '#5C4D3B',
  dashed: '#8C7656',
  track: '#B89B6E',
  grid: '#CDB78E',
  fontDisplay: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  fontMono: "'Martian Mono', ui-monospace, monospace",
  fontHand: "'Caveat', cursive",
};

/** Extra colors of the era's drawing. */
export const MATERIA_COLORS = {
  /** Iron oxide: tags, the alignment cross. Drawing only (4,3:1 on kraft). */
  rust: '#8A3F25',
  /** Sand in the pile and on the conveyor. */
  sand: '#E2C98F',
  /** The glow of the arc furnace. */
  glow: '#E8A33C',
} as const;
