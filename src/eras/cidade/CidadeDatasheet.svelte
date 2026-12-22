<!--
  The city era's datasheet: the day's energy and the latency, with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber } from '../../core/format';
  import { t } from '../../i18n';
  import { formatCount } from '../datacenter/describe';
  import EraDatasheet from '../EraDatasheet.svelte';
  import { formatDark, formatMs, formatMw, serviceName } from './describe';
  import type { CidadeStats } from './stats';

  let { stats }: { stats: CidadeStats } = $props();

  const d = t.datasheet.cidade;
  const rows = $derived([
    { label: d.homes, value: formatCount(stats.homes) },
    { label: d.average, value: formatMw(stats.averageMw) },
    { label: d.peak, value: formatMw(stats.peakMw) },
    { label: d.plants, value: formatMw(stats.plantsMw) },
    { label: d.storage, value: stats.storageMwh > 0 ? `${formatMw(stats.storageMwh)}h` : '—' },
    { label: d.flex, value: `${Math.round(stats.flex * 100)}%` },
    { label: d.served, value: `${formatDecimal(stats.served * 100, 1)}%` },
    { label: d.dark, value: formatDark(stats.darkHours) },
    { label: d.latency, value: `${formatMs(stats.lastMileMs)} + ${formatMs(stats.edgeMs)} = ${formatMs(stats.latencyMs)}` },
    { label: d.speed, value: `×${formatDecimal(stats.speed, 1)}` },
    { label: d.services, value: `${serviceName(stats.services)} · ×${formatNumber(stats.servicesBonus)}` },
    { label: d.ai, value: `×${formatDecimal(stats.aiBonus)}` },
  ]);
</script>

<EraDatasheet
  intro={d.intro}
  formulas={d.formulas}
  {rows}
  totalLabel={d.production}
  total={stats.manual ? d.noRelay : formatNumber(stats.production, { round: true })}
/>
