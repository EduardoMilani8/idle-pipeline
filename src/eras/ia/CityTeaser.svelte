<!--
  Preview of Era 8 on the "coming soon" screen: what the campus lacks. A city
  map drawn with the two pens of the lab: blocks and streets in ink, the river
  in blue, and the fiber in red from the campus to the antennas.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { noise } from '../shared-motion';
  import { IA_COLORS as C, iaTheme as theme } from './theme';

  // Seven by four blocks, some cut short by a square or the bank; the river takes the place of a few.
  const RIVER = new Set(['0-5', '1-5', '2-4', '3-4', '3-3']);
  const ON_THE_BANK = '1-4';
  const blocks = [0, 1, 2, 3].flatMap((row) =>
    [0, 1, 2, 3, 4, 5, 6]
      .filter((column) => !RIVER.has(`${row}-${column}`))
      .map((column) => ({
        id: `${row}-${column}`,
        x: 12 + column * 30,
        y: 12 + row * 30,
        width: noise(row, column) > 0.75 || `${row}-${column}` === ON_THE_BANK ? 15 : 24,
        campus: row === 3 && column === 0,
      })),
  );
  const antennas = [
    { x: 69, y: 39 },
    { x: 129, y: 69 },
    { x: 189, y: 39 },
  ];
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.ia.teaser.previewAria}>
  <!-- the river -->
  <path d="M178 6 C176 46 172 58 146 78 S124 104 112 132" fill="none" stroke={C.blue} stroke-opacity="0.35" stroke-width="13" />
  <!-- the blocks; the campus is the filled one -->
  <g stroke={theme.ink} stroke-width="1.2">
    {#each blocks as block (block.id)}
      <rect x={block.x} y={block.y} width={block.width} height="24" fill={block.campus ? theme.ink : theme.paperLight} />
    {/each}
  </g>
  <!-- the fiber along the streets, from the campus to the antennas -->
  <g fill="none" stroke={C.red} stroke-width="2" stroke-linejoin="round">
    <path d="M24 102 V99 H69 V39" />
    <path d="M69 69 H129" />
    <path d="M129 69 V39 H189" />
  </g>
  {#each antennas as antenna (antenna.x)}
    <circle cx={antenna.x} cy={antenna.y} r="4" fill={C.red} />
    <path
      d="M{antenna.x - 7} {antenna.y - 6} a9 9 0 0 1 14 0 M{antenna.x - 11} {antenna.y - 10} a14 14 0 0 1 22 0"
      fill="none"
      stroke={C.red}
      stroke-width="1.3"
    />
  {/each}
  <text x="116" y="160" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.ia.teaser.previewCaption}
  </text>
</svg>
