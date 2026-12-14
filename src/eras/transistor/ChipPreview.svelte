<!--
  The chip on the "Circuito integrado" screen: a die with the ALU in the
  middle, the wiring finer for a smaller process, the pads around the edge
  and a ruler with the process size.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { TRANSISTOR_BALANCE as B } from './balance';
  import { formatMicrons } from './describe';
  import type { TransistorStats } from './stats';
  import { TRANSISTOR_COLORS as C, transistorTheme as theme } from './theme';

  let { stats }: { stats: TransistorStats } = $props();

  /** More wiring lines for a smaller process: 3 µm → 8 lines, 0,8 µm → 14. */
  const lines = $derived(4 + 2 * B.lens.featureUm.filter((um) => um > stats.featureUm).length);
  const PADS = [30, 52, 74, 96, 118, 140];
</script>

<svg width="180" height="200" viewBox="0 0 180 200" role="img" aria-label={t.transition.transistor.previewAria(formatMicrons(stats.featureUm))}>
  <rect x="25" y="15" width="130" height="130" rx="4" fill={C.silicon} stroke={theme.ink} stroke-width="2" />
  <g stroke={C.uv} stroke-opacity="0.55" stroke-width="1.2">
    {#each Array.from({ length: lines }, (_, i) => 40 + (i * 100) / (lines - 1)) as y (y)}
      <line x1="38" y1={y} x2="142" y2={y} />
    {/each}
  </g>
  <path d="M58 52 H82 L90 62 L98 52 H122 L108 104 H72 Z" fill={theme.paperLight} stroke={theme.ink} stroke-width="2" stroke-linejoin="round" />
  <text x="90" y="88" text-anchor="middle" font-family="Martian Mono, monospace" font-size="10" fill={theme.ink}>ULA</text>
  <g fill={theme.ink}>
    {#each PADS as p (p)}
      <rect x={p} y="19" width="10" height="6" />
      <rect x={p} y="135" width="10" height="6" />
    {/each}
  </g>
  <g stroke={theme.ink} stroke-width="1.5">
    <line x1="25" y1="172" x2="65" y2="172" /><line x1="25" y1="167" x2="25" y2="177" /><line x1="65" y1="167" x2="65" y2="177" />
  </g>
  <text x="72" y="176" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>{formatMicrons(stats.featureUm)} µm</text>
</svg>
