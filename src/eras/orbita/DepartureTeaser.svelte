<!--
  What comes after orbit: a ship leaving the Moon for one of four worlds.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { ORBITA_COLORS as C, orbitaTheme as theme } from './theme';
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.orbita.teaser.previewAria}>
  <defs><clipPath id="orbita-partida"><rect width="232" height="136" /></clipPath></defs>
  <g clip-path="url(#orbita-partida)">
    {#each [[14, 22], [52, 12], [88, 34], [132, 10], [168, 44], [214, 20], [196, 84], [120, 62]] as [x, y] (x)}
      <circle cx={x} cy={y} r="1.2" fill={theme.ink} />
    {/each}
    <circle cx="44" cy="168" r="74" fill={C.moon} />
    {#each [[30, 112, 8], [66, 124, 11], [12, 130, 6], [92, 122, 5]] as [x, y, r] (x)}
      <circle cx={x} cy={y} {r} fill={theme.disabled} />
    {/each}
    <circle cx="150" cy="30" r="9" fill="#D9774F" />
    <circle cx="184" cy="60" r="7" fill="#DCE9EE" />
    <circle cx="206" cy="98" r="6" fill="#B9A58C" />
    <circle cx="112" cy="24" r="5" fill={C.moon} />
    <path d="M58 96 C84 72 108 60 138 44" fill="none" stroke={C.gold} stroke-width="1.8" stroke-dasharray="4 4" />
    <g transform="translate(92 70) rotate(58)">
      <path d="M0 -17 C7 -9 7 3 6 11 H-6 C-7 3 -7 -9 0 -17 Z" fill={theme.ink} />
      <path d="M-6 5 L-12 13 L-6 11 M6 5 L12 13 L6 11" fill={C.coral} />
      <path d="M-4 12 L0 24 L4 12" fill={C.gold} />
    </g>
  </g>
  <text x="116" y="162" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.orbita.teaser.previewCaption}
  </text>
</svg>
