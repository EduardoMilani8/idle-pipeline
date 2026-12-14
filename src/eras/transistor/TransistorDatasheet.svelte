<!--
  The transistor era's datasheet: the yellow room's formula with the current
  values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { MASKS, TRANSISTOR_BALANCE as B } from './balance';
  import { formatClass, formatMicrons } from './describe';
  import type { TransistorStats } from './stats';

  let { stats }: { stats: TransistorStats } = $props();

  const d = t.datasheet.transistor;
  const year = $derived(B.lens.year[B.lens.featureUm.indexOf(stats.featureUm as (typeof B.lens.featureUm)[number])]);
  const rows = $derived([
    { label: d.exposures, value: stats.manual ? '—' : formatDecimal(stats.exposuresPerSecond, 1) },
    { label: d.process, value: t.transistor.process(formatMicrons(stats.featureUm), year) },
    { label: d.copies, value: formatNumber(stats.copies, { round: true }) },
    { label: d.room, value: t.transistor.roomClass(formatClass(stats.cleanroomClass)) },
    { label: d.defects, value: d.defectsValue(Math.round(1 / stats.defectsPerTransistor).toLocaleString('pt-BR')) },
    { label: d.mask, value: `${t.transistor.circuit[MASKS[stats.mask].id]} (${stats.maskTransistors})` },
    { label: d.yield, value: formatPercent(stats.yield) },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.yieldFormula}</p>
    <p>{d.maskNote}</p>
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
        <td>{stats.manual ? d.noLight : formatNumber(stats.production, { round: true })}</td>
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
