<!--
  Developer panel, only with ?debug in the URL: buy pieces without the market
  and add to the balance, or jump to any era. Also exposes the game as window.__game for automated
  browser checks. Not part of the game itself.
-->
<script lang="ts">
  import { D } from '../core/decimal';
  import { t } from '../i18n';
  import { currentEraModule, ERA_MODULES } from '../eras/registry';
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
  <div class="eras" role="group" aria-label="Ir para a era">
    {#each ERA_MODULES as module (module.id)}
      <button type="button" aria-pressed={game.state.era === module.id} onclick={() => game.jumpToEra(module.id)}>
        {t.game.eraLabel(module.number)}
      </button>
    {/each}
  </div>
  <button type="button" onclick={addMany}>saldo ×10 +1 k</button>
  {#each visible as upgrade (upgrade.def.id)}
    <button type="button" disabled={!upgrade.canBuy} onclick={() => game.buy(upgrade.def.id)}>
      {era.describeUpgrade(upgrade, game.state).name} · {upgrade.maxed ? 'máx.' : era.currency.short(upgrade.cost)}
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
  .eras {
    display: flex;
    gap: 4px;
  }
  .eras button {
    flex: 1;
    text-align: center;
  }
  .eras button[aria-pressed='true'] {
    background: #3a3936;
    color: #fff;
  }
  button {
    text-align: left;
    padding: 4px 6px;
    font-size: 11px;
    cursor: pointer;
  }
</style>
