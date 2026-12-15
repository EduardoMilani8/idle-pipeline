<!--
  Preview of Era 7 on the "coming soon" screen: what the datacenter is for.
  A training run's error falling step by step, noisy but going down, on a
  grid like the graph paper of the era to come.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import { DATACENTER_COLORS as C, datacenterTheme as theme } from './theme';

  // A loss curve: e^(−step / 9), with a fixed wobble, from top left to bottom right.
  const points = Array.from({ length: 41 }, (_, i) => {
    const loss = Math.exp(-i / 9) + 0.05 * Math.sin(i * 1.7) * Math.exp(-i / 20);
    return `${i === 0 ? 'M' : 'L'}${(20 + i * 4.9).toFixed(1)} ${(24 + (1 - Math.min(1, loss)) * 96).toFixed(1)}`;
  }).join(' ');
</script>

<svg width="232" height="176" viewBox="0 0 232 176" role="img" aria-label={t.datacenter.teaser.previewAria}>
  <g stroke={theme.dashed} stroke-width="1">
    {#each [0, 1, 2, 3, 4, 5] as i (i)}<line x1="20" y1={24 + i * 20} x2="216" y2={24 + i * 20} />{/each}
    {#each [0, 1, 2, 3, 4, 5, 6, 7] as i (i)}<line x1={20 + i * 28} y1="24" x2={20 + i * 28} y2="124" />{/each}
  </g>
  <path d="M20 16 V124 H220" fill="none" stroke={theme.ink} stroke-width="1.5" />
  <path d={points} fill="none" stroke={C.working} stroke-width="2.2" />
  <circle cx="216" cy="120" r="4" fill={C.serial} />
  <text x="116" y="160" text-anchor="middle" font-family={theme.fontHand} font-weight="500" font-size="22" fill={theme.ink}>
    {t.datacenter.teaser.previewCaption}
  </text>
</svg>
