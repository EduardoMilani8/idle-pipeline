<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { currentPhase } from './phases/registry';
  import DebugPanel from './ui/DebugPanel.svelte';
  import { Game } from './ui/game.svelte';
  import Hud from './ui/Hud.svelte';
  import ManualClock from './ui/ManualClock.svelte';
  import Market from './ui/Market.svelte';
  import Stage from './ui/Stage.svelte';
  import TopButtons from './ui/TopButtons.svelte';

  const game = new Game();
  const phase = $derived(currentPhase(game.state));
  const debug = new URLSearchParams(location.search).has('debug');
  const reduceMotion = $derived(game.state.settings.reduceMotion || prefersReducedMotion.current);

  onMount(() => game.start());
  onDestroy(() => game.stop());
</script>

<Stage theme={phase.theme} {reduceMotion}>
  <Hud instructions={game.state.instructions} ips={game.stats.ips} seconds={Math.floor(game.state.playTimeSeconds)} />
  <TopButtons />
  <phase.View state={game.state} stats={game.stats} {reduceMotion} />
  {#if game.manualClock}
    <ManualClock onclick={() => game.click()} />
  {/if}
  <Market
    upgrades={game.upgrades}
    instructions={game.state.instructions}
    describe={phase.describeUpgrade}
    onbuy={(id) => game.buy(id)}
    {reduceMotion}
  />
</Stage>

{#if debug}
  <DebugPanel {game} />
{/if}
