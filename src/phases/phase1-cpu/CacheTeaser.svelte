<!--
  Preview of Phase 2 on the "coming soon" screen: cache blocks cut in
  rubylith film, as in docs/design/referencias/estetica-fases.dc.html, and the
  ruler shrinking from 1 cm to 1 mm.
-->
<script lang="ts">
  const RUBY = '#C42B2B';
  const RUBY_LIGHT = '#E9958D';
  const INK = '#1E1B18';
  const FILM_TEXT = '#FBFAF5';

  const BLOCKS = [
    { x: 10, y: 10, label: 'L1' },
    { x: 64, y: 10, label: 'L1' },
    { x: 118, y: 10, label: 'L2' },
    { x: 10, y: 64, label: 'L2' },
    { x: 64, y: 64, label: 'L3' },
  ];
</script>

<svg width="232" height="176" viewBox="0 0 232 176" aria-hidden="true">
  {#each BLOCKS as block (block.x * 1000 + block.y)}
    <rect x={block.x} y={block.y} width="48" height="48" fill={RUBY} />
    <text x={block.x + 10} y={block.y + 28} fill={FILM_TEXT} font-family="Martian Mono, monospace" font-size="12">
      {block.label}
    </text>
  {/each}
  <rect x="118" y="64" width="48" height="48" fill="none" stroke={INK} stroke-width="1.5" stroke-dasharray="4 3" />
  <polygon points="172,64 206,64 220,78 220,112 172,112" fill={RUBY} />
  <polygon points="206,64 220,78 200,86" fill={RUBY_LIGHT} stroke={RUBY} stroke-width="1" />
  <text x="112" y="136" font-family="Caveat, cursive" font-weight="500" font-size="19" fill={INK}>↑ cortar aqui</text>
  <g stroke={INK} stroke-width="1.5">
    <line x1="12" y1="162" x2="52" y2="162" />
    <line x1="12" y1="157" x2="12" y2="167" />
    <line x1="52" y1="157" x2="52" y2="167" />
  </g>
  <text x="60" y="166" font-family="Martian Mono, monospace" font-size="11" fill={INK}>1 cm → 1 mm</text>
</svg>
