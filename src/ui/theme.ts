// Era theme tokens → CSS custom properties, set on a wrapper element so
// every component inside can use var(--ink), var(--paper)…
import type { ThemeTokens } from '../eras/types';

export function themeStyle(theme: ThemeTokens): string {
  const vars: Record<string, string> = {
    '--paper': theme.paper,
    '--paper-light': theme.paperLight,
    '--ink': theme.ink,
    '--ink-strong': theme.inkStrong,
    '--text-muted': theme.textMuted,
    '--disabled': theme.disabled,
    '--dashed': theme.dashed,
    '--track': theme.track,
    '--grid': theme.grid,
    '--danger': theme.danger ?? '#a3322a',
    '--font-display': theme.fontDisplay,
    '--font-mono': theme.fontMono,
    '--font-hand': theme.fontHand,
  };
  return Object.entries(vars)
    .map(([name, value]) => `${name}: ${value}`)
    .join('; ');
}
