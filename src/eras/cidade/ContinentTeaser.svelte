<!--
  What comes after the city: the outline of a continent, its cities and the
  fiber routes between them. On the way-out screen the piece that goes along
  (the city's latency) is written under it.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { CIDADE_COLORS as C, cidadeTheme as theme } from './theme';

  const cities = [
    { x: 74, y: 44 },
    { x: 118, y: 34 },
    { x: 150, y: 62 },
    { x: 104, y: 74 },
    { x: 128, y: 104 },
    { x: 84, y: 100 },
  ];
  const routes = [
    [0, 1],
    [1, 2],
    [0, 3],
    [3, 2],
    [3, 5],
    [3, 4],
    [2, 4],
  ];
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.cidade.teaser.previewAria}>
  <path
    d="M52 34 C66 16 96 22 112 16 S150 12 164 30 S182 60 172 78 S150 98 146 116 S126 138 112 126 S88 122 74 116 S60 92 62 78 S42 52 52 34 Z"
    fill={theme.paperLight}
    stroke={theme.ink}
    stroke-width="1.6"
  />
  <path d="M46 32 C62 8 96 14 112 9 S156 5 171 27" fill="none" stroke={C.blue} stroke-opacity="0.5" />
  <g stroke={C.red} stroke-width="1.8">
    {#each routes as [a, b] (`${a}-${b}`)}
      <line x1={cities[a].x} y1={cities[a].y} x2={cities[b].x} y2={cities[b].y} />
    {/each}
  </g>
  {#each cities as city (city.x)}
    <circle cx={city.x} cy={city.y} r="4.5" fill={theme.ink} />
  {/each}
  <text x="116" y="162" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.cidade.teaser.previewCaption}
  </text>
</svg>
