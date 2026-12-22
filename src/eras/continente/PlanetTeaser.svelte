<!--
  What comes after the continent: the globe, with a submarine cable between
  two continents. On the way-out screen the continent's latency goes under it.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { CONTINENTE_COLORS as C, continenteTheme as theme } from './theme';
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.continente.teaser.previewAria}>
  <defs><clipPath id="continente-globo"><circle cx="116" cy="70" r="60" /></clipPath></defs>
  <circle cx="116" cy="70" r="60" fill={theme.track} stroke={theme.ink} stroke-width="1.6" />
  <g clip-path="url(#continente-globo)">
    <g fill="none" stroke={C.sea} stroke-opacity="0.45">
      <ellipse cx="116" cy="70" rx="24" ry="60" /><ellipse cx="116" cy="70" rx="46" ry="60" />
      <path d="M50 46 H182 M50 70 H182 M50 94 H182" />
    </g>
    <path d="M70 62 C84 56 100 66 100 78 S90 98 86 112 S78 120 76 108 S62 72 70 62 Z" fill={C.land} stroke={theme.ink} />
    <path d="M136 26 C150 20 172 28 172 46 S160 58 164 74 S152 104 144 94 S132 74 128 62 S126 32 136 26 Z" fill={C.land} stroke={theme.ink} />
  </g>
  <path d="M98 74 C108 92 120 88 131 60" fill="none" stroke={C.red} stroke-width="2.4" />
  <circle cx="98" cy="74" r="4" fill={C.red} /><circle cx="131" cy="60" r="4" fill={C.red} />
  <text x="116" y="162" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.continente.teaser.previewCaption}
  </text>
</svg>
