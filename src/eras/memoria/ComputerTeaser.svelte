<!--
  Preview of Era 4 on the "coming soon" screen: what the memory lacks. A disk
  that keeps the data with the power off, and the power button that starts
  everything (the first boot), sketched in ink on the light table.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { MEMORIA_COLORS as C, memoriaTheme as theme } from './theme';
</script>

<svg width="232" height="176" viewBox="0 0 232 176" aria-hidden="true">
  <g fill="none" stroke={theme.ink} stroke-width="2" stroke-linecap="round">
    <!-- the disk: a platter and its read arm -->
    <circle cx="70" cy="74" r="52" fill={theme.paperLight} />
    <circle cx="70" cy="74" r="34" stroke-width="1" stroke-dasharray="3 4" />
    <circle cx="70" cy="74" r="8" fill={C.ruby} stroke={C.ruby} />
    <path d="M136 22 L96 64" stroke-width="3" />
    <circle cx="138" cy="20" r="5" fill={theme.ink} />
    <!-- the power button -->
    <circle cx="186" cy="80" r="26" fill={theme.paperLight} />
    <path d="M176 70 A16 16 0 1 0 196 70" stroke={C.ruby} stroke-width="3" />
    <line x1="186" y1="62" x2="186" y2="80" stroke={C.ruby} stroke-width="3" />
  </g>
  <text x="116" y="160" text-anchor="middle" font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.ink}>
    {t.memoria.teaser.previewCaption}
  </text>
</svg>
