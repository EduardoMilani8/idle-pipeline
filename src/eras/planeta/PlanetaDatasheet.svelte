<!--
  The planet era's datasheet: the power, the warming and the network, with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import EraDatasheet from '../EraDatasheet.svelte';
  import { formatCelsius, formatKardashev, formatLandauer, formatMs, formatPeople, formatPower, formatWatts } from './describe';
  import type { PlanetaStats } from './stats';

  let { stats }: { stats: PlanetaStats } = $props();

  const d = t.datasheet.planeta;
  const rows = $derived([
    { label: d.power, value: formatWatts(stats.watts) },
    { label: d.kardashev, value: formatKardashev(stats.kardashev) },
    { label: d.mix, value: `${formatPercent(stats.fossilShare)} · ${formatPercent(stats.sunShare)}` },
    { label: d.co2, value: t.planeta.warming(formatCelsius(stats.co2C)) },
    { label: d.heat, value: t.planeta.warming(formatCelsius(stats.heatC)) },
    { label: d.warming, value: t.planeta.warming(formatCelsius(stats.warmingC)) },
    { label: d.climate, value: `×${formatDecimal(stats.climate)}` },
    { label: d.efficiency, value: formatPower(stats.opsPerJoule) },
    { label: d.landauer, value: formatLandauer(stats.landauerShare) },
    { label: d.people, value: formatPeople(stats.online) },
    { label: d.latency, value: formatMs(stats.latencyMs) },
    { label: d.responsiveness, value: `×${formatDecimal(stats.responsiveness)}` },
    { label: d.continent, value: `×${formatDecimal(stats.continentBonus)}` },
  ]);
</script>

<EraDatasheet
  intro={d.intro}
  formulas={d.formulas}
  {rows}
  totalLabel={d.production}
  total={stats.manual ? d.noGrid : formatNumber(stats.production, { round: true })}
/>
