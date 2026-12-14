<!--
  The production formula with the current values, for players who want to
  understand where the numbers come from.
-->
<script lang="ts">
  import type { CpuStats } from './stats';
  import { formatDecimal, formatHz, formatNumber, formatPercent, formatSmall, formatUnit } from '../../core/format';
  import { t } from '../../i18n';

  let { stats }: { stats: CpuStats } = $props();

  const rows = $derived([
    { label: t.datasheet.frequency, value: stats.clockHz > 0 ? formatHz(stats.clockHz) : '—' },
    { label: t.datasheet.ipc, value: formatDecimal(stats.ipc, 3) },
    { label: t.datasheet.accesses, value: formatDecimal(stats.memAccessesPerInstruction) },
    { label: t.datasheet.latency, value: formatUnit(stats.memLatencySeconds * 1e6, 'µs', { round: true }) },
    { label: t.datasheet.waitCycles, value: formatSmall(stats.waitCycles) },
    { label: t.datasheet.efficiency, value: formatPercent(stats.memEfficiency) },
    { label: t.datasheet.width, value: `×${formatNumber(stats.multiplier.div(stats.pieceBonus), { round: true })}` },
    { label: stats.pieceBonusFrom === 'wafer' ? t.datasheet.wafer : t.datasheet.process, value: `×${formatDecimal(stats.pieceBonus)}` },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{t.datasheet.intro}</p>
  <div class="formulas">
    <p>{t.datasheet.formula}</p>
    <p>{t.datasheet.efficiencyFormula}</p>
    <p>{t.datasheet.waitFormula}</p>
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
        <th scope="row">{t.datasheet.ips}</th>
        <td>{stats.clockHz > 0 ? formatNumber(stats.production, { round: true }) : t.datasheet.noClock}</td>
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
  }
</style>
