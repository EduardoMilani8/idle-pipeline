<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { hasFlag } from './core/state';
  import { currentPhase, phaseNumber } from './phases/registry';
  import { comingSoonSeenFlag } from './phases/types';
  import ClockButton from './ui/ClockButton.svelte';
  import ComingSoon from './ui/ComingSoon.svelte';
  import DebugPanel from './ui/DebugPanel.svelte';
  import { Game } from './ui/game.svelte';
  import Hud from './ui/Hud.svelte';
  import Market from './ui/Market.svelte';
  import Stage from './ui/Stage.svelte';
  import TopButtons from './ui/TopButtons.svelte';

  const game = new Game();
  const phase = $derived(currentPhase(game.state));
  const debug = new URLSearchParams(location.search).has('debug');
  const reduceMotion = $derived(game.state.settings.reduceMotion || prefersReducedMotion.current);

  const teaser = $derived(phase.nextPhase?.isTeased(game.state) ? phase.nextPhase : null);
  const showComingSoon = $derived(
    !!phase.nextPhase && phase.isComplete(game.state) && !hasFlag(game.state, comingSoonSeenFlag(phase.id)),
  );

  onMount(() => game.start());
  onDestroy(() => game.stop());
</script>

<Stage theme={phase.theme} {reduceMotion}>
  <Hud instructions={game.state.instructions} ips={game.stats.ips} seconds={Math.floor(game.state.playTimeSeconds)} />
  <TopButtons />
  <phase.View state={game.state} stats={game.stats} clicks={game.clicks} {reduceMotion} />
  <ClockButton manual={game.manualClock} value={game.clickValue} onclick={() => game.click()} {reduceMotion} />
  <Market
    upgrades={game.upgrades}
    instructions={game.state.instructions}
    describe={phase.describeUpgrade}
    onbuy={(id) => game.buy(id)}
    {teaser}
    {reduceMotion}
  />
  {#if showComingSoon && phase.nextPhase}
    <ComingSoon
      teaser={phase.nextPhase}
      phaseNumber={phaseNumber(phase)}
      Preview={phase.nextPhase.Preview}
      oncontinue={() => game.acknowledge(comingSoonSeenFlag(phase.id))}
    />
  {/if}
</Stage>

{#if debug}
  <DebugPanel {game} />
{/if}
