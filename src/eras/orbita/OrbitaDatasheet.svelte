<!--
  The orbit era's datasheet: the rocket equation with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatMass, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import EraDatasheet from '../EraDatasheet.svelte';
  import { formatShare, formatTonnes } from './describe';
  import type { OrbitaStats } from './stats';

  let { stats }: { stats: OrbitaStats } = $props();

  const d = t.datasheet.orbita;
  const rows = $derived([
    { label: d.rocket, value: formatTonnes(stats.rocketTonnes) },
    { label: d.deltaV, value: `${formatDecimal(stats.deltaV, 1)} km/s` },
    { label: d.exhaust, value: `${formatDecimal(stats.exhaust, 1)} km/s` },
    { label: d.stages, value: String(stats.stages) },
    { label: d.share, value: formatShare(stats.payloadShare) },
    { label: d.payload, value: formatTonnes(stats.payloadTonnes) },
    { label: d.reuse, value: `×${formatDecimal(stats.reuseBonus)}` },
    { label: d.launches, value: formatDecimal(stats.launchesPerSecond, stats.launchesPerSecond < 0.1 ? 3 : 2) },
    { label: d.value, value: `×${stats.value}` },
    { label: d.lost, value: formatShare(stats.bitsLost) },
    { label: d.useful, value: formatPercent(stats.usefulShare) },
    { label: d.planet, value: `×${formatDecimal(stats.planetBonus)}` },
  ]);
</script>

<EraDatasheet
  intro={d.intro}
  formulas={d.formulas}
  {rows}
  totalLabel={d.production}
  total={stats.manual ? d.noPad : formatMass(stats.production.mul(1000), { round: true })}
/>
