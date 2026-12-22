<!--
  The datasheet's common body (Settings → datasheet): an intro, the formulas
  in a dashed box, one row per value and the production at the foot. An era
  passes its own texts and current values.
-->
<script lang="ts">
  interface Props {
    intro: string;
    formulas: readonly string[];
    rows: readonly { label: string; value: string }[];
    totalLabel: string;
    total: string;
  }

  let { intro, formulas, rows, totalLabel, total }: Props = $props();
</script>

<div class="datasheet">
  <p class="intro">{intro}</p>
  <div class="formulas">
    {#each formulas as formula (formula)}
      <p>{formula}</p>
    {/each}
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
        <th scope="row">{totalLabel}</th>
        <td>{total}</td>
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
