<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { currentPhase } from './phases/registry';
  import DebugPanel from './ui/DebugPanel.svelte';
  import { Game } from './ui/game.svelte';
  import Hud from './ui/Hud.svelte';
  import ManualClock from './ui/ManualClock.svelte';
  import Stage from './ui/Stage.svelte';
  import TopButtons from './ui/TopButtons.svelte';

  const game = new Game();
  const phase = $derived(currentPhase(game.state));
  const debug = new URLSearchParams(location.search).has('debug');

  onMount(() => game.start());
  onDestroy(() => game.stop());
</script>

<Stage theme={phase.theme} reduceMotion={game.state.settings.reduceMotion}>
  <Hud instructions={game.state.instructions} ips={game.stats.ips} />
  <TopButtons />
  <phase.View state={game.state} />
  {#if game.manualClock}
    <ManualClock onclick={() => game.click()} />
  {/if}
</Stage>

{#if debug}
  <DebugPanel {game} />
{/if}
