<!--
  PROVISIONAL screen for stage 1: just enough UI to play the core loop in the
  browser. The real drawing (paper, pencil CPU, market drawer) replaces it in
  stages 2–4.
-->
<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { formatNumber } from './core/format';
  import { t } from './i18n';
  import { describeUpgrade } from './phases/phase1-cpu/describe';
  import { Game } from './ui/game.svelte';

  const game = new Game();
  const visible = $derived(game.upgrades.filter((u) => u.revealed));

  onMount(() => game.start());
  onDestroy(() => game.stop());
</script>

<main>
  <p class="total">{formatNumber(game.state.instructions)}</p>
  <p class="rate">{t.hud.perSecond(formatNumber(game.stats.ips, { round: true }))}</p>

  {#if game.manualClock}
    <button type="button" class="clock" aria-label={t.manual.clickAria} onclick={() => game.click()}>
      {t.manual.hint}
    </button>
  {/if}

  <ul>
    {#each visible as upgrade (upgrade.def.id)}
      {@const texts = describeUpgrade(upgrade)}
      <li>
        <div>
          <strong>{texts.name}</strong>
          <span>{texts.requirement ?? texts.effect}</span>
        </div>
        <button type="button" disabled={!upgrade.canBuy} onclick={() => game.buy(upgrade.def.id)}>
          {upgrade.maxed ? t.market.max : formatNumber(upgrade.cost, { round: true })}
        </button>
      </li>
    {/each}
  </ul>

  <p class="note">Etapa 1: núcleo do jogo. O desenho do processador chega na etapa 2.</p>
</main>

<style>
  main {
    max-width: 560px;
    margin: 0 auto;
    padding: 48px 24px;
  }
  .total {
    margin: 0;
    font-family: Georgia, serif;
    font-size: 64px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: #2e2d2a;
  }
  .rate {
    margin: 10px 0 24px;
    font-size: 12px;
    color: #5e5a52;
  }
  .clock {
    min-height: 44px;
    padding: 0 16px;
    margin-bottom: 24px;
    background: transparent;
    border: 1.5px solid #3a3936;
    border-radius: 8px;
    cursor: pointer;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 14px;
    border: 1.5px solid #3a3936;
    border-radius: 6px;
  }
  li div {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: #5e5a52;
  }
  li strong {
    font-family: Georgia, serif;
    font-size: 20px;
    font-weight: 400;
    color: #3a3936;
  }
  li button {
    width: 104px;
    min-height: 44px;
    background: #3a3936;
    color: #f4f0e6;
    border: 1.5px solid #3a3936;
    border-radius: 6px;
    cursor: pointer;
  }
  li button:disabled {
    background: transparent;
    color: #3a3936;
    border-style: dashed;
    cursor: default;
  }
  .note {
    margin-top: 32px;
    font-size: 11px;
    color: #6b675f;
  }
</style>
