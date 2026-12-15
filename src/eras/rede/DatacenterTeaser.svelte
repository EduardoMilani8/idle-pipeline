<!--
  Preview of Era 6 on the "coming soon" screen: what the office lacks. Rows
  of server racks in a hall, with the cold air passing between them, drawn
  as one more sheet of the blueprint.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { REDE_COLORS as C, redeTheme as theme } from './theme';
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.rede.teaser.previewAria}>
  <g fill="none" stroke={theme.ink}>
    <!-- the hall -->
    <rect x="8" y="8" width="216" height="124" stroke-width="3" />
    <!-- three rows of racks -->
    {#each [0, 1, 2] as row (row)}
      {#each [0, 1, 2, 3, 4, 5] as rack (rack)}
        <rect x={24 + rack * 32} y={22 + row * 38} width="24" height="20" stroke-width="1.3" />
        <circle cx={30 + rack * 32} cy={28 + row * 38} r="1.6" fill={C.packet} stroke="none" />
      {/each}
    {/each}
    <!-- the cold air between the rows -->
    <g stroke={theme.textMuted} stroke-width="1.2" stroke-dasharray="4 4">
      <path d="M20 51 H212" />
      <path d="M20 89 H212" />
    </g>
    <path d="M204 47 L212 51 L204 55 M204 85 L212 89 L204 93" stroke={theme.textMuted} stroke-width="1.2" />
  </g>
  <text x="116" y="160" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.rede.teaser.previewCaption}
  </text>
</svg>
