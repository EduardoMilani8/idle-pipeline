<!--
  The wafer on the transition screen, drawn to scale: 300 mm is the minimum,
  450 mm is visibly bigger. The flat edge marks the crystal's orientation.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import type { MateriaStats } from './stats';
  import { MATERIA_COLORS as C, materiaTheme as theme } from './theme';

  let { stats }: { stats: MateriaStats } = $props();

  /** 450 mm fills the drawing; smaller wafers shrink in proportion. */
  const r = $derived((74 * stats.waferMm) / 450);
</script>

<svg width="180" height="190" viewBox="0 0 180 190" role="img" aria-label={t.transition.previewAria(stats.waferMm)}>
  <circle cx="90" cy="84" r={r} fill="#E7E2D6" stroke={theme.ink} stroke-width="2" />
  <!-- a mirror finish: a soft reflection -->
  <ellipse cx={90 - r * 0.35} cy={84 - r * 0.35} rx={r * 0.32} ry={r * 0.14} transform="rotate(-35 {90 - r * 0.35} {84 - r * 0.35})" fill="#FFFFFF" fill-opacity="0.75" />
  <line x1={90 - r * 0.42} y1={84 + r * 0.91} x2={90 + r * 0.42} y2={84 + r * 0.91} stroke={theme.ink} stroke-width="2" />
  <!-- the diameter, measured -->
  <g stroke={C.rust} stroke-width="1.2">
    <line x1={90 - r} y1="176" x2={90 + r} y2="176" />
    <line x1={90 - r} y1="170" x2={90 - r} y2="182" />
    <line x1={90 + r} y1="170" x2={90 + r} y2="182" />
  </g>
</svg>
