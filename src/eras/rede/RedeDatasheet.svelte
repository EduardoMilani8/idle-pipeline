<!--
  The local network era's datasheet: the queue with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber } from '../../core/format';
  import { t } from '../../i18n';
  import { percent, serviceName } from './describe';
  import type { RedeStats } from './stats';

  let { stats }: { stats: RedeStats } = $props();

  const d = t.datasheet.rede;
  const rows = $derived([
    { label: d.computers, value: String(stats.computers) },
    { label: d.requests, value: formatDecimal(stats.requests, 2) },
    { label: d.capacity, value: formatDecimal(stats.serverCapacity, 2) },
    { label: d.service, value: `${formatDecimal(stats.serviceSeconds, 3)} s` },
    { label: d.serverBusy, value: percent(stats.serverUtilization) },
    { label: d.queue, value: formatDecimal(stats.queueLength, 2) },
    { label: d.network, value: `${t.rede.topologyNames[stats.topology]} · ${t.rede.cabling[stats.cabling]}` },
    { label: d.cableBusy, value: percent(stats.networkUtilization) },
    { label: d.response, value: `${formatDecimal(stats.responseSeconds, 3)} s` },
    { label: d.satisfaction, value: percent(stats.satisfaction) },
    { label: d.services, value: serviceName(stats.services) },
    { label: d.internet, value: t.rede.internetNames[stats.internet] },
    { label: d.value, value: formatNumber(stats.value, { round: true }) },
    { label: d.connectionBonus, value: `×${formatDecimal(stats.connectionBonus)}` },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.queueFormula}</p>
    <p>{d.satisfactionFormula}</p>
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
        <td>{stats.manual ? d.noCable : formatNumber(stats.production, { round: true })}</td>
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
