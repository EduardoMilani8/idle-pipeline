<!--
  The memory era's datasheet: the average access time with the current
  values, level by level.
-->
<script lang="ts">
  import { formatDecimal, formatHz, formatPercent, formatUnit } from '../../core/format';
  import { t } from '../../i18n';
  import { CACHES, MEMORIA_BALANCE as B } from './balance';
  import { formatCycles, formatKb } from './describe';
  import type { MemoriaStats } from './stats';

  let { stats }: { stats: MemoriaStats } = $props();

  const d = t.datasheet.memoria;
  const rows = $derived([
    { label: d.clock, value: stats.manual ? '—' : formatHz(stats.clockHz) },
    ...CACHES.map((cache) => ({
      label: d.cache(t.memoria.level[cache]),
      value:
        stats.cacheKb[cache] > 0
          ? d.cacheValue(formatKb(stats.cacheKb[cache]), t.memoria.cycles(String(B.caches[cache].cycles)), formatPercent(stats.missRate[cache]))
          : d.none,
    })),
    { label: d.ram, value: t.memoria.cycles(String(Math.round(stats.ramCycles))) },
    {
      label: d.threeCs,
      value: stats.cacheKb.l1 > 0 ? [stats.l1Misses.capacity, stats.l1Misses.conflict, stats.l1Misses.compulsory].map((m) => formatPercent(m)).join(' · ') : d.none,
    },
    { label: d.ways, value: String(stats.ways) },
    { label: d.channels, value: String(stats.channels) },
    { label: d.word, value: String(stats.wordBytes) },
    { label: d.cpuBonus, value: `×${formatDecimal(stats.cpuBonus)}` },
    { label: d.average, value: t.memoria.cycles(formatCycles(stats.averageCycles)) },
  ]);
</script>

<div class="datasheet">
  <p class="intro">{d.intro}</p>
  <div class="formulas">
    <p>{d.formula}</p>
    <p>{d.averageFormula}</p>
    <p>{d.ramNote}</p>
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
        <td>{stats.manual ? d.noController : formatUnit(stats.production, 'B', { round: true })}</td>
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
