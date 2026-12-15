<!--
  The AI era's datasheet: the scaling law and the campus, with the current values.
-->
<script lang="ts">
  import { formatDecimal, formatNumber } from '../../core/format';
  import { t } from '../../i18n';
  import { formatCount } from '../datacenter/describe';
  import { IA_BALANCE as B } from './balance';
  import { formatDays, formatLoss, formatOps, formatPower, formatRatio, formatSize } from './describe';
  import type { IaStats } from './stats';

  let { stats }: { stats: IaStats } = $props();

  const d = t.datasheet.ia;
  const rows = $derived([
    { label: d.params, value: formatSize(stats.params) },
    { label: d.tokens, value: formatSize(stats.tokens) },
    { label: d.ratio, value: formatRatio(stats.tokensPerParam) },
    { label: d.architecture, value: t.ia.architectureNames[stats.architecture] },
    {
      label: d.loss,
      value: `${formatLoss(B.law.floor)} + ${formatLoss(stats.paramsLoss)} + ${formatLoss(stats.dataLoss)} = ${formatLoss(stats.loss)}`,
    },
    { label: d.quality, value: `×${formatDecimal(stats.quality, 1)}` },
    { label: d.gpus, value: formatCount(stats.gpus) },
    { label: d.precision, value: t.ia.precisionNames[stats.precision] },
    { label: d.interconnect, value: `${t.ia.interconnectNames[stats.interconnect]} · ${Math.round(stats.efficiency * 100)}%` },
    { label: d.deploy, value: `×${formatDecimal(stats.deployBonus)}` },
    { label: d.compute, value: formatOps(stats.flops) },
    { label: d.trainingOps, value: formatOps(stats.trainingOps) },
    { label: d.trainingDays, value: `${formatDays(stats.trainingDays)} (limite: 30 dias)` },
    { label: d.power, value: formatPower(stats.powerMw) },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.lawFormula}</p>
    <p>{d.computeNote}</p>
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
        <td>{stats.manual ? d.noScript : formatNumber(stats.production, { round: true })}</td>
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
