<!--
  The datacenter era's datasheet: Amdahl's law with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber } from '../../core/format';
  import { t } from '../../i18n';
  import { formatCount, formatKw, formatShare, formatSpeedup } from './describe';
  import type { DatacenterStats } from './stats';

  let { stats }: { stats: DatacenterStats } = $props();

  const d = t.datasheet.datacenter;
  const rows = $derived([
    { label: d.bought, value: formatCount(stats.serversBought) },
    { label: d.powered, value: formatCount(stats.serversPowered) },
    { label: d.cluster, value: formatCount(stats.cluster) },
    { label: d.together, value: `${formatCount(stats.servers)} (${t.datacenter.limits[stats.limitedBy]})` },
    { label: d.serial, value: formatShare(stats.serialShare) },
    { label: d.ceiling, value: formatSpeedup(stats.ceiling) },
    { label: d.speedup, value: formatSpeedup(stats.speedup) },
    { label: d.efficiency, value: formatShare(stats.efficiency) },
    { label: d.power, value: `${formatKw(stats.usedKw)} de ${formatKw(stats.budgetKw)}` },
    { label: d.cooling, value: `${t.datacenter.coolingNames[stats.cooling]} · PUE ${formatDecimal(stats.pue)}` },
    { label: d.generation, value: formatNumber(stats.tasksPerServer, { round: true }) },
    { label: d.sla, value: `×${formatDecimal(stats.slaBonus)}` },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.amdahlFormula}</p>
    <p>{d.limitsNote}</p>
  </div>
  <table>
    <tbody>
      {#each rows as row (row.label)}
        <tr>
          <th scope="row">{row.label}</th>
          <td>{row.value}</td>
        </tr>
      {/each}
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">{d.production}</th>
        <td>{stats.manual ? d.noRack : formatNumber(stats.production, { round: true })}</td>
      </tr>
    </tfoot>
  </table>
</div>

<style>
  .intro {
    margin: 0 0 14px;
    font-size: 12px;
    color: var(--text-muted);
  }
  .formulas {
    padding: 12px 14px;
    border: 1px dashed var(--dashed);
    border-radius: 4px;
    font-size: 11px;
    line-height: 1.7;
  }
  .formulas p {
    margin: 0;
  }
  table {
    width: 100%;
    margin-top: 14px;
    border-collapse: collapse;
    font-size: 12px;
  }
  th {
    text-align: left;
    font-weight: 400;
    color: var(--text-muted);
    padding: 7px 12px 7px 0;
  }
  td {
    text-align: right;
    font-variant-numeric: tabular-nums;
    padding: 7px 0;
    white-space: nowrap;
  }
  tbody tr {
    border-bottom: 1px solid var(--grid);
  }
  tfoot th,
  tfoot td {
    padding-top: 12px;
    color: var(--ink);
    font-size: 13px;
  }
  tfoot td {
    font-family: var(--font-display);
    font-size: 22px;
    white-space: normal;
  }
</style>
