<!-- Top-left counter: total instructions (big) and the per-second line. -->
<script lang="ts">
  import type { Decimal } from '../core/decimal';
  import { formatNumber } from '../core/format';
  import { t } from '../i18n';

  interface Props {
    instructions: Decimal;
    ips: Decimal;
  }

  let { instructions, ips }: Props = $props();
</script>

<div class="hud">
  <p class="total">{formatNumber(instructions)}</p>
  <p class="rate">{t.hud.perSecond(formatNumber(ips, { round: true }))}</p>
</div>

<style>
  .hud {
    position: absolute;
    left: 56px;
    top: 46px;
  }
  .total {
    margin: 0;
    font-family: var(--font-display);
    font-size: 64px;
    font-weight: 400;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--ink-strong);
  }
  .rate {
    margin: 10px 0 0;
    font-size: 12px;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }
</style>
