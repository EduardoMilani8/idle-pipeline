<!--
  The raw materials era's datasheet: the line's formula with the current
  values, and which station is the bottleneck.
-->
<script lang="ts">
  import { formatMass, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { MATERIA_BALANCE as B, STATIONS } from './balance';
  import { formatPurity } from './describe';
  import type { MateriaStats } from './stats';

  let { stats }: { stats: MateriaStats } = $props();

  const d = t.datasheet.materia;
  const scrap = $derived(B.purity.startScrap * B.purity.scrapFactor ** (stats.nines - B.purity.startNines));
  const edge = $derived(stats.yield / (1 - scrap));
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.yieldFormula}</p>
    <p>{d.purityNote}</p>
  </div>
  <table>
    <tbody>
      {#each STATIONS as station (station)}
        <tr class:gargalo={station === stats.bottleneck}>
          <th scope="row">{t.upgrades[`materia.${station}`].name}</th>
          <td>
            {t.materia.rate(formatMass(stats.capacities[station], { round: true }))}
            {#if station === stats.bottleneck}<span class="marca">{d.bottleneck}</span>{/if}
          </td>
        </tr>
      {/each}
      <tr>
        <th scope="row">{d.purity}</th>
        <td>{formatPurity(stats.nines)}</td>
      </tr>
      <tr>
        <th scope="row">{d.scrap}</th>
        <td>{formatPercent(scrap)}</td>
      </tr>
      <tr>
        <th scope="row">{d.edge} (Ø {stats.waferMm} mm)</th>
        <td>{formatPercent(edge)}</td>
      </tr>
      <tr>
        <th scope="row">{d.yield}</th>
        <td>{formatPercent(stats.yield)}</td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">{d.production}</th>
        <td>{stats.manual ? d.noLine : formatMass(stats.production, { round: true })}</td>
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
  tr.gargalo th,
  tr.gargalo td {
    color: var(--ink-strong);
    font-weight: 500;
  }
  .marca {
    margin-left: 8px;
    font-family: var(--font-hand);
    font-size: 16px;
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
