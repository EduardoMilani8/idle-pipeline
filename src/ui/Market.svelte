<!--
  The market: a vertical tab on the right edge opens a 420 px drawer that
  slides in with a slight overshoot and dims the background a little.
  The tab shows a pulsing badge with how many pieces can be bought.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import type { BuyResult, UpgradeStatus } from '../core/engine';
  import type { Decimal } from '../core/decimal';
  import { t } from '../i18n';
  import type { CurrencyTexts, NextEraTeaser, UpgradeTexts } from '../eras/types';
  import MarketCard from './MarketCard.svelte';
  import TeaserCard from './TeaserCard.svelte';
  import TransitionCard from './TransitionCard.svelte';

  interface Props {
    upgrades: UpgradeStatus[];
    /** The current era's balance and how its currency reads. */
    balance: Decimal;
    currency: CurrencyTexts;
    describe: (status: UpgradeStatus) => UpgradeTexts;
    onbuy: (id: string) => BuyResult;
    /** The "?" card, when the next era is being hinted. */
    teaser?: NextEraTeaser | null;
    /** The way out of the era, once it is ready ("Primeiro wafer"). */
    transition?: { name: string; effect: string; feminine?: boolean } | null;
    ontransition?: () => void;
    /** Why a piece has another price on this world, by upgrade id. */
    note?: (id: string) => string | undefined;
    reduceMotion?: boolean;
    open?: boolean;
    /** Narrow screens: no tab (the mini view has a button), full-screen drawer. */
    compact?: boolean;
  }

  let {
    upgrades,
    balance,
    currency,
    describe,
    onbuy,
    teaser = null,
    transition = null,
    ontransition,
    note,
    reduceMotion = false,
    open = $bindable(false),
    compact = false,
  }: Props = $props();

  /** Revealed cards; finished ones go to the end of the list. */
  const cards = $derived(
    upgrades.filter((u) => u.revealed).sort((a, b) => Number(a.maxed) - Number(b.maxed)),
  );
  const buyable = $derived(upgrades.filter((u) => u.canBuy).length);
  const tabLabel = $derived(
    [
      t.market.open,
      transition ? ` (${t.transition.readyAria(transition.name, transition.feminine)})` : '',
      buyable > 0 ? ` (${t.market.badgeAria(buyable)})` : '',
    ].join(''),
  );

  /** The way out: close the drawer, then the screen opens over the game. */
  function openTransition() {
    closeMarket();
    ontransition?.();
  }

  // The list is mounted on open (so the cards enter one by one every time)
  // and unmounted after the drawer has slid away.
  let listShown = $state(false);
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  let tabButton: HTMLButtonElement | undefined = $state();
  let closeButton: HTMLButtonElement | undefined = $state();

  async function openMarket() {
    clearTimeout(hideTimer);
    listShown = true;
    open = true;
    await tick();
    closeButton?.focus();
  }

  // Opened from outside (the mini view's "Mercado" button).
  $effect(() => {
    if (open && !listShown) openMarket();
  });

  function closeMarket() {
    if (!open) return;
    open = false;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => (listShown = false), 600);
    tabButton?.focus();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) closeMarket();
  }

  $effect(() => () => clearTimeout(hideTimer));
</script>

<svelte:window {onkeydown} />

{#if !compact}<button
  bind:this={tabButton}
  type="button"
  class="aba"
  class:hidden={open}
  aria-label={tabLabel}
  aria-expanded={open}
  onclick={openMarket}
>
  <span>{t.market.title}</span>
</button>
{#if (buyable > 0 || transition) && !open}
  <span class="badge" aria-hidden="true">{transition ? '!' : buyable}</span>
{/if}{/if}

<button
  type="button"
  class="fundo"
  class:compact
  class:shown={open}
  tabindex="-1"
  aria-label={t.market.close}
  onclick={closeMarket}
></button>

<div
  class="gaveta"
  class:open
  class:compact
  role="dialog"
  aria-modal="true"
  aria-labelledby="market-title"
  inert={!open}
>
  <div class="header">
    <h2 id="market-title">{t.market.title}</h2>
    <button bind:this={closeButton} type="button" class="icon" aria-label={t.market.close} onclick={closeMarket}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <line x1="3" y1="3" x2="15" y2="15" />
          <line x1="15" y1="3" x2="3" y2="15" />
        </g>
      </svg>
    </button>
  </div>
  <p class="saldo">{currency.toSpend(balance)}</p>
  {#if listShown}
    <div class="lista">
      {#if transition}
        <TransitionCard name={transition.name} effect={transition.effect} feminine={transition.feminine} onopen={openTransition} />
      {/if}
      {#if teaser}
        <TeaserCard {teaser} />
      {/if}
      {#each cards as status, index (status.def.id)}
        <MarketCard
          {status}
          texts={describe(status)}
          note={note?.(status.def.id)}
          costText={currency.costAria(status.cost)}
          costLabel={currency.short(status.cost)}
          index={index + (teaser ? 1 : 0) + (transition ? 1 : 0)}
          {reduceMotion}
          {onbuy}
        />
      {/each}
    </div>
  {/if}
</div>

<style>
  .aba {
    position: absolute;
    right: 30px;
    top: 300px;
    width: 52px;
    height: 176px;
    padding: 0;
    background: var(--paper-light);
    border: 1.5px solid var(--ink);
    border-right: none;
    border-radius: 12px 0 0 12px;
    color: var(--ink);
    cursor: pointer;
    transition:
      opacity 0.25s ease,
      transform 0.15s ease;
  }
  .aba:hover {
    transform: translateX(-5px);
  }
  .aba.hidden {
    opacity: 0;
    pointer-events: none;
  }
  .aba span {
    display: block;
    margin: 0 auto;
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-family: var(--font-display);
    font-size: 23px;
  }

  .badge {
    position: absolute;
    right: 68px;
    top: 286px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    animation: badge 1.6s ease-in-out infinite;
  }
  @keyframes badge {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.15);
    }
  }

  .fundo {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 0;
    background: rgba(46, 45, 42, 0.1);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.35s ease;
  }
  .fundo.shown {
    opacity: 1;
    pointer-events: auto;
  }

  .gaveta {
    position: absolute;
    top: 30px;
    right: 30px;
    bottom: 30px;
    width: 420px;
    padding: 28px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--paper-light);
    border-left: 2px solid var(--ink);
    box-shadow: -18px 0 48px rgba(46, 45, 42, 0.16);
    transform: translateX(112%);
    /* Hidden once it has slid away (also for screen readers). */
    visibility: hidden;
    transition:
      transform 0.55s cubic-bezier(0.2, 0.9, 0.2, 1.04),
      visibility 0s 0.55s;
  }
  .gaveta.open {
    transform: translateX(0);
    visibility: visible;
    transition: transform 0.55s cubic-bezier(0.2, 0.9, 0.2, 1.04);
  }

  /* Narrow screens: the drawer takes the whole window. */
  .gaveta.compact {
    position: fixed;
    inset: 0;
    width: auto;
    z-index: 5;
    padding: 24px 20px;
    border-left: 0;
  }
  .fundo.compact {
    position: fixed;
    z-index: 5;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 44px;
    font-weight: 400;
    line-height: 1;
  }
  .icon {
    width: 44px;
    height: 44px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--ink);
    border: 1.5px solid var(--ink);
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .icon:active {
    transform: scale(0.93);
  }
  .saldo {
    margin: 0 0 8px;
    font-size: 12px;
    color: var(--text-muted);
  }

  /* Up to 7 cards: the list scrolls inside the drawer. Padding leaves room
     for the hover shadow and the shake. */
  .lista {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: -8px -12px 0;
    padding: 8px 12px 16px;
    overflow-y: auto;
    /* Fades the bottom edge, hinting that the list scrolls. */
    mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);
    scrollbar-width: thin;
    scrollbar-color: var(--dashed) transparent;
  }
</style>
