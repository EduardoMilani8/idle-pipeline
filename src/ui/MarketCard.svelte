<!--
  One upgrade in the market: name, effect of the next level, level pips and a
  button with the cost.
  - Buying: the button sinks, an "OK!" stamp falls on the card (the piece
    draws itself on the CPU behind the drawer).
  - Not enough instructions: the card shakes.
  - Locked or maxed: dashed button, disabled.
-->
<script lang="ts">
  import type { BuyResult, UpgradeStatus } from '../core/engine';
  import { formatNumber } from '../core/format';
  import { t } from '../i18n';
  import type { UpgradeTexts } from '../phases/types';

  interface Props {
    status: UpgradeStatus;
    texts: UpgradeTexts;
    /** Position in the list, for the staggered entrance. */
    index: number;
    reduceMotion?: boolean;
    onbuy: (id: string) => BuyResult;
  }

  let { status, texts, index, reduceMotion = false, onbuy }: Props = $props();

  let card: HTMLDivElement | undefined = $state();
  let stamped = $state(false);
  let stampTimer: ReturnType<typeof setTimeout> | undefined;

  const locked = $derived(!status.available);
  const disabled = $derived(status.maxed || locked);
  const cost = $derived(formatNumber(status.cost, { round: true }));
  const label = $derived(status.maxed ? t.market.max : locked ? t.market.locked : cost);
  const aria = $derived(
    status.maxed
      ? t.market.maxAria(texts.name)
      : locked
        ? t.market.lockedAria(texts.name, texts.requirement ?? '')
        : t.market.buyAria(texts.name, cost),
  );
  /** Level as dots (●●○○); long upgrades like the clock use text instead. */
  const pips = $derived(
    status.def.maxLevel > 10
      ? t.market.level(status.level, status.def.maxLevel)
      : '●'.repeat(status.level) + '○'.repeat(Math.max(0, status.def.maxLevel - status.level)),
  );
  const pipsAreText = $derived(status.def.maxLevel > 10);

  const SHAKE: Keyframe[] = [
    { transform: 'none' },
    { transform: 'translateX(-7px)', offset: 0.2 },
    { transform: 'translateX(6px)', offset: 0.4 },
    { transform: 'translateX(-4px)', offset: 0.6 },
    { transform: 'translateX(2px)', offset: 0.8 },
    { transform: 'none' },
  ];

  function buy() {
    const result = onbuy(status.def.id);
    if (result === 'bought') {
      stamped = false;
      clearTimeout(stampTimer);
      // Next frame, so a second purchase in a row replays the stamp.
      requestAnimationFrame(() => {
        stamped = true;
        stampTimer = setTimeout(() => (stamped = false), 1100);
      });
    } else if (result === 'insufficient' && !reduceMotion) {
      card?.animate(SHAKE, { duration: 420, easing: 'ease' });
    }
  }

  $effect(() => () => clearTimeout(stampTimer));
</script>

<div class="entra" style:animation-delay="{0.06 + index * 0.07}s">
  <div class="carta" bind:this={card}>
    <div class="info">
      <p class="name">{texts.name}</p>
      <p class="effect">{locked && texts.requirement ? texts.requirement : texts.effect}</p>
      <p class="pips" class:text={pipsAreText} aria-hidden="true">{pips}</p>
    </div>
    <button
      type="button"
      class="buy"
      class:ready={status.canBuy}
      class:off={disabled}
      aria-label={aria}
      {disabled}
      onclick={buy}
    >
      {label}
    </button>
    {#if stamped}
      <span class="carimbo" aria-hidden="true">{t.market.stamp}</span>
    {/if}
  </div>
</div>

<style>
  .entra {
    animation: entra 0.5s cubic-bezier(0.2, 0.9, 0.2, 1) both;
  }
  @keyframes entra {
    from {
      transform: translateX(28px);
      opacity: 0;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }

  .carta {
    position: relative;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 16px 16px 18px;
    background: var(--paper);
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    transition:
      transform 0.2s ease,
      box-shadow 0.2s ease;
  }
  .carta:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(46, 45, 42, 0.1);
  }

  .info {
    flex: 1;
    min-width: 0;
  }
  .name {
    margin: 0;
    font-family: var(--font-display);
    font-size: 23px;
    line-height: 1.15;
  }
  .effect {
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .pips {
    margin: 6px 0 0;
    font-size: 11px;
    letter-spacing: 3px;
  }
  .pips.text {
    letter-spacing: normal;
    color: var(--text-muted);
  }

  .buy {
    flex: none;
    width: 104px;
    height: 48px;
    padding: 0;
    border-radius: 6px;
    border: 1.5px dashed var(--ink);
    background: transparent;
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 14px;
    cursor: pointer;
    transition:
      transform 0.15s ease,
      background 0.2s ease,
      color 0.2s ease;
  }
  .buy:active:not(:disabled) {
    transform: scale(0.93);
  }
  .buy.ready {
    border-style: solid;
    background: var(--ink);
    color: var(--paper);
  }
  .buy.off {
    color: var(--disabled);
    cursor: default;
  }

  .carimbo {
    position: absolute;
    right: 132px;
    top: 50%;
    margin-top: -19px;
    padding: 6px 12px;
    background: var(--paper);
    border: 2px solid var(--ink);
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 14px;
    letter-spacing: 0.12em;
    pointer-events: none;
    transform: rotate(-9deg);
    animation: carimbo 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) both;
  }
  @keyframes carimbo {
    0% {
      transform: scale(2.3) rotate(-18deg);
      opacity: 0;
    }
    60% {
      transform: scale(0.94) rotate(-9deg);
      opacity: 1;
    }
    100% {
      transform: scale(1) rotate(-9deg);
      opacity: 1;
    }
  }
</style>
