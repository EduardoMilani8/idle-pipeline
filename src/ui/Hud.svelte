<!--
  Top-left counter: the current era's balance (big) and the per-second line.
  Once per second a handwritten "+n" rises beside the number and fades.
  The texts come from the era (instructions, grams of silicon…).
-->
<script lang="ts">
  import type { Decimal } from '../core/decimal';
  import { formatNumber } from '../core/format';
  import type { CurrencyTexts } from '../eras/types';
  import { t } from '../i18n';

  interface Props {
    balance: Decimal;
    production: Decimal;
    currency: CurrencyTexts;
    /** Whole seconds of play; each new value replays the "+n". */
    seconds: number;
  }

  let { balance, production, currency, seconds }: Props = $props();
</script>

<div class="hud">
  <p class="total">
    {currency.amount(balance)}
    {#if production.gt(0)}
      {#key seconds}
        <span class="gain" aria-hidden="true">{t.hud.gain(formatNumber(production, { round: true }))}</span>
      {/key}
    {/if}
  </p>
  <p class="rate">{currency.perSecond(production)}</p>
</div>

<style>
  .hud {
    position: absolute;
    left: 56px;
    top: 46px;
  }
  .total {
    position: relative;
    display: inline-block;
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

  /* "+n" written by hand: rises and fades once per second. */
  .gain {
    position: absolute;
    left: calc(100% + 18px);
    top: 10px;
    white-space: nowrap;
    font-family: var(--font-hand);
    font-weight: 500;
    font-size: 28px;
    color: var(--ink);
    opacity: 0;
    animation: sobe 1s ease-out forwards;
  }
  @keyframes sobe {
    from {
      transform: translateY(8px);
      opacity: 0;
    }
    25% {
      opacity: 1;
    }
    to {
      transform: translateY(-30px);
      opacity: 0;
    }
  }
</style>
