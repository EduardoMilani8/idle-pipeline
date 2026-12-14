<!--
  Era 1 in the mini window: the lamp over the mask and the wafer, the mask in
  use, and a small wafer from above with the chips that work and those with
  an ✕ (the real yield).
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { MASKS } from './balance';
  import { FLASH, flashSeconds } from './motion';
  import { shutterRunning } from './logic';
  import type { TransistorStats } from './stats';
  import { TRANSISTOR_COLORS as C, transistorTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: TransistorStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(shutterRunning(gameState));
  const animate = $derived(running && !reduceMotion);
  const flash = $derived(flashSeconds(stats.exposuresPerSecond));
  const noise = (i: number) => ((i * 2654435761) % 4294967296) / 4294967296;
  /** A 6 × 6 grid of chips inside the small wafer. */
  const dies = $derived(
    Array.from({ length: 36 }, (_, i) => ({ x: 158 + (i % 6) * 14, y: 16 + Math.floor(i / 6) * 14, i }))
      .filter((d) => (d.x + 7 - 200) ** 2 + (d.y + 7 - 58) ** 2 < 40 ** 2)
      .map((d) => ({ ...d, bad: noise(d.i + 1) < 1 - stats.yield })),
  );
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <g stroke={theme.ink} stroke-width="1.6" stroke-linejoin="round">
    <rect x="20" y="8" width="60" height="22" rx="5" fill={theme.ink} />
    <circle cx="50" cy="19" r="7" fill={C.uv} fill-opacity={running ? 0.85 : 0.3} stroke={theme.paperLight} stroke-width="1" />
    <rect x="16" y="38" width="68" height="12" fill={theme.ink} />
    <polygon
      points="16,50 84,50 62,88 38,88"
      fill={C.uv}
      fill-opacity={running ? 0.4 : 0.1}
      stroke="none"
      {@attach loopAnimation(FLASH, { duration: flash, enabled: animate })}
    />
    <ellipse cx="50" cy="92" rx="34" ry="6" fill={C.silicon} />
  </g>
  <text x="50" y="112" text-anchor="middle" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>{t.transistor.short[MASKS[stats.mask].id]}</text>

  <circle cx="200" cy="58" r="44" fill={C.silicon} stroke={theme.ink} stroke-width="1.8" />
  {#each dies as die (die.i)}
    <rect x={die.x + 1} y={die.y + 1} width="12" height="12" fill={C.uv} fill-opacity={die.bad ? 0.15 : 0.55} />
    {#if die.bad}
      <path d="M{die.x + 4} {die.y + 4} l6 6 M{die.x + 10} {die.y + 4} l-6 6" stroke={theme.ink} stroke-width="1.4" />
    {/if}
  {/each}
  <text x="262" y="112" text-anchor="end" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>{formatPercent(stats.yield)}</text>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
