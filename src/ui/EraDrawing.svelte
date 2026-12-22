<!--
  The drawing of the era in play (big or mini), plus one reaction shared by
  the whole game: whatever a purchase changed in the drawing comes back in
  over an instant, as if it had just been written or drawn. Pieces with an
  entrance of their own (a line that draws itself, a cache cut in the film)
  keep it.
-->
<script lang="ts">
  import { untrack, type Component } from 'svelte';
  import type { EraStats } from '../core/era';
  import type { GameState } from '../core/state';
  import type { EraViewProps } from '../eras/types';
  import { changedElements, highlight } from './purchase-highlight';

  interface Props extends EraViewProps<EraStats> {
    /** Each era's drawing narrows the stats to its own. */
    View: Component<any>;
    state: GameState;
  }
  let { View, state: gameState, stats, clicks, reduceMotion = false }: Props = $props();

  let root: HTMLElement;
  let observer: MutationObserver | null = null;
  /** Changes with every level bought, and with nothing else. */
  const purchases = $derived(Object.values(gameState.levels).reduce((sum, level) => sum + level, 0));

  $effect(() => {
    // The callback only empties the queue: changes that did not come from a purchase.
    observer = new MutationObserver(() => {});
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => observer?.disconnect();
  });

  $effect(() => {
    void purchases;
    // Effects run right after the DOM is updated, before the observer's
    // callback: the queue holds exactly what this purchase changed.
    const records = observer?.takeRecords() ?? [];
    if (untrack(() => reduceMotion)) return;
    for (const element of changedElements(records)) highlight(element);
  });
</script>

<div class="desenho-da-era" bind:this={root}>
  <View state={gameState} {stats} {clicks} {reduceMotion} />
</div>

<style>
  .desenho-da-era {
    display: contents;
  }
</style>
