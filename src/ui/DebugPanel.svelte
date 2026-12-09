<!--
  Developer panel, only with ?debug in the URL: buy pieces without the market
  and add instructions. Also exposes the game as window.__game for automated
  browser checks. Not part of the game itself.
-->
<script lang="ts">
  import { D } from '../core/decimal';
  import { formatNumber } from '../core/format';
  import { currentEraModule } from '../eras/registry';
  import type { Game } from './game.svelte';

  let { game }: { game: Game } = $props();

  $effect(() => {
    (window as unknown as { __game: Game }).__game = game;
  });

  const visible = $derived(game.upgrades.filter((u) => u.revealed));
  const era = $derived(currentEraModule(game.state));
  const addMany = () => (game.state.balance = game.state.balance.mul(10).add(D(1000)));
</script>

<aside class="debug" aria-label="Painel de desenvolvimento">
  <strong>debug</strong>
  <button type="button" onclick={addMany}>instruções ×10 +1 k</button>
  {#each visible as upgrade (upgrade.def.id)}
    <button type="button" disabled={!upgrade.canBuy} onclick={() => game.buy(upgrade.def.id)}>
      {era.describeUpgrade(upgrade, game.state).name} · {upgrade.maxed ? 'máx.' : formatNumber(upgrade.cost, { round: true })}
    </button>
  {/each}
</aside>

<style>
  .debug {
    position: fixed;
    right: 8px;
    bottom: 8px;
    z-index: 100;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px;
    max-width: 260px;
    font-size: 11px;
    background: rgba(255, 255, 255, 0.92);
    border: 1px dashed #3a3936;
  }
  button {
    text-align: left;
    padding: 4px 6px;
    font-size: 11px;
    cursor: pointer;
  }
</style>
