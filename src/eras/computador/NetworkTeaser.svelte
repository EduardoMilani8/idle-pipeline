<!--
  Preview of Era 5 on the "coming soon" screen: what the computer lacks. Two
  machines side by side, a floppy carried by hand from one to the other (the
  "sneakernet") and, dashed, the cable that does not exist yet.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { COMPUTADOR_COLORS as C, computadorTheme as theme } from './theme';
</script>

{#snippet computer(x: number)}
  <g transform="translate({x} 40)">
    <!-- the monitor, its screen and a line of text -->
    <rect x="0" y="0" width="64" height="48" rx="4" fill={C.chip} stroke={theme.ink} stroke-width="2" />
    <rect x="7" y="7" width="50" height="34" rx="2" fill={C.screen} />
    <line x1="12" y1="18" x2="34" y2="18" stroke={C.gold} stroke-width="2" />
    <line x1="12" y1="26" x2="26" y2="26" stroke={C.gold} stroke-width="2" />
    <!-- the stand and the keyboard -->
    <path d="M26 48 L22 58 L42 58 L38 48" fill={C.chip} stroke={theme.ink} stroke-width="2" stroke-linejoin="round" />
    <rect x="2" y="64" width="60" height="12" rx="2" fill={C.chip} stroke={theme.ink} stroke-width="2" />
  </g>
{/snippet}

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.computador.teaser.previewAria}>
  {@render computer(10)}
  {@render computer(158)}
  <!-- the cable that is missing: dashed, copper -->
  <path d="M74 110 C 100 132, 132 132, 158 110" fill="none" stroke={C.copper} stroke-width="2.5" stroke-dasharray="5 6" />
  <!-- the floppy, carried by hand along an arc -->
  <path d="M60 30 C 92 4, 140 4, 172 30" fill="none" stroke={theme.ink} stroke-width="1.5" stroke-dasharray="2 5" />
  <path d="M166 22 L173 31 L162 32" fill="none" stroke={theme.ink} stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  <g transform="translate(104 4)">
    <rect x="0" y="0" width="24" height="24" rx="2" fill={C.platter} stroke={theme.ink} stroke-width="1.5" />
    <rect x="6" y="0" width="12" height="8" fill={C.screen} />
    <rect x="5" y="13" width="14" height="9" fill={theme.inkStrong} />
  </g>
  <text x="116" y="164" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.computador.teaser.previewCaption}
  </text>
</svg>
