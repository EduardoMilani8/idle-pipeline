<!--
  The continent era's datasheet: the latency's parts and the traffic, with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { formatCount } from '../datacenter/describe';
  import EraDatasheet from '../EraDatasheet.svelte';
  import { appName, formatMs, formatTbps } from './describe';
  import type { ContinenteStats } from './stats';

  let { stats }: { stats: ContinenteStats } = $props();

  const d = t.datasheet.continente;
  const rows = $derived([
    { label: d.cities, value: `${stats.cities} · ${formatCount(stats.pairs)}` },
    { label: d.regions, value: String(stats.regions) },
    { label: d.regionTrip, value: formatMs(stats.regionMs) },
    { label: d.copyTrip, value: stats.copiesMs > 0 ? formatMs(stats.copiesMs) : '—' },
    { label: d.server, value: formatMs(stats.parts.server) },
    { label: d.files, value: formatMs(stats.parts.files) },
    { label: d.region, value: formatMs(stats.parts.region) },
    { label: d.copies, value: formatMs(stats.parts.copies) },
    { label: d.latency, value: formatMs(stats.latencyMs) },
    { label: d.responsiveness, value: `×${formatDecimal(stats.responsiveness)}` },
    { label: d.traffic, value: `${formatTbps(stats.trafficTbps)} · ${formatTbps(stats.backboneTbps)}` },
    { label: d.served, value: formatPercent(stats.served) },
    { label: d.apps, value: `${appName(stats.apps)} · ×${formatNumber(stats.appsBonus)}` },
    { label: d.city, value: `×${formatDecimal(stats.cityBonus)}` },
  ]);
</script>

<EraDatasheet
  intro={d.intro}
  formulas={d.formulas}
  {rows}
  totalLabel={d.production}
  total={stats.manual ? d.noRepeater : formatNumber(stats.production, { round: true })}
/>
