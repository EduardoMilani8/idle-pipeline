<!--
  The computer era's datasheet: multiprogramming with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { formatKb, programName } from './describe';
  import type { ComputadorStats } from './stats';

  let { stats }: { stats: ComputadorStats } = $props();

  const d = t.datasheet.computador;
  const rows = $derived([
    { label: d.speed, value: formatNumber(stats.speed, { round: true }) },
    { label: d.disk, value: t.computador.diskNames[stats.disk] },
    { label: d.wait, value: formatPercent(stats.waitShare) },
    { label: d.os, value: t.computador.osShort(t.computador.os[stats.os], stats.maxPrograms) },
    { label: d.ram, value: formatKb(stats.ramKb) },
    { label: d.program, value: `${programName(stats.programLevel)} · ${formatKb(stats.programKb)}` },
    { label: d.inMemory, value: String(stats.programs) },
    { label: d.value, value: `×${formatNumber(stats.programValue, { round: true })}` },
    { label: d.bootBonus, value: `×${formatDecimal(stats.bootBonus)}` },
    { label: d.utilization, value: formatPercent(stats.utilization) },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.utilizationFormula}</p>
    <p>{d.note}</p>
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
        <td>{stats.manual ? d.noMonitor : formatNumber(stats.production, { round: true })}</td>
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
