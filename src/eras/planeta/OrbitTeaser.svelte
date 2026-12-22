<!--
  What comes after the planet: a rocket leaving for an orbit. On the way-out
  screen the planet's Kardashev number goes under it.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { PLANETA_COLORS as C, planetaTheme as theme } from './theme';
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.planeta.teaser.previewAria}>
  <defs><clipPath id="planeta-partida"><rect width="232" height="134" /></clipPath></defs>
  <g clip-path="url(#planeta-partida)">
    <circle cx="96" cy="196" r="110" fill={C.ocean} stroke={C.cyan} stroke-width="2" />
    <ellipse cx="96" cy="196" rx="164" ry="158" fill="none" stroke={theme.ink} stroke-dasharray="4 5" />
    <path d="M96 86 C98 56 128 34 178 60" fill="none" stroke={C.gold} stroke-width="2" />
    {#each [[20, 18], [58, 30], [148, 14], [204, 28], [216, 96]] as [x, y] (x)}
      <circle cx={x} cy={y} r="1.3" fill={theme.ink} />
    {/each}
    <g transform="translate(178 60) rotate(118)">
      <path d="M0 -15 C6 -8 6 2 5 9 H-5 C-6 2 -6 -8 0 -15 Z" fill={theme.ink} />
      <path d="M-5 4 L-10 11 L-5 9 M5 4 L10 11 L5 9" fill={C.coral} />
      <path d="M-3 10 L0 20 L3 10" fill={C.gold} />
    </g>
  </g>
  <text x="116" y="162" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.planeta.teaser.previewCaption}
  </text>
</svg>
