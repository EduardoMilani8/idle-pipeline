<!--
  A visit to a colony: the drawings of its eras as they were left, one at a
  time, with nothing to buy or click. The game keeps running underneath.
-->
<script lang="ts">
  import { updateProgress } from '../core/engine';
  import { createInitialState, type Colony, type GameState } from '../core/state';
  import { ERA_MODULES } from '../eras/registry';
  import { t } from '../i18n';
  import { erasOf } from '../worlds/logic';
  import type { WorldId } from '../worlds/worlds';
  import Stage from './Stage.svelte';
  import { themeStyle } from './theme';

  interface Props {
    id: WorldId;
    colony: Colony;
    /** The world being played, to go back to. */
    home: WorldId;
    compact?: boolean;
    reduceMotion?: boolean;
    /** Pixels kept free on the left (the open test panel). */
    reserveLeft?: number;
    onleave: () => void;
  }
  let { id, colony, home, compact = false, reduceMotion = false, reserveLeft = 0, onleave }: Props = $props();
  const w = t.worlds;

  /** The eras of its route where something was built. */
  const eras = $derived(
    ERA_MODULES.filter((module) => erasOf(id).some((era) => era.id === module.id) && module.upgrades.some((def) => (colony.levels[def.id] ?? 0) > 0)),
  );
  let chosen: number | null = $state(null);
  const index = $derived(Math.min(chosen ?? eras.length - 1, eras.length - 1));
  const era = $derived(eras[index] ?? ERA_MODULES[0]);
  const frozen = $derived.by((): GameState => {
    const state = createInitialState(0, era.id);
    state.planet = id;
    state.levels = { ...colony.levels };
    state.results = colony.results;
    updateProgress(state, erasOf(id));
    return state;
  });
  const stats = $derived(era.computeStats(frozen, frozen.results));

  let leaveButton: HTMLButtonElement | undefined = $state();
  $effect(() => leaveButton?.focus());
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onleave()} />

{#snippet header()}
  <div class="titulo" class:compact>
    <h1>{w.visiting(w.names[id])}</h1>
    <p>{w.visitEra(era.number, era.name)}</p>
  </div>
  <div class="botoes" class:compact>
    <button type="button" aria-label={w.previousEra} title={w.previousEra} disabled={index <= 0} onclick={() => (chosen = index - 1)}>←</button>
    <button type="button" aria-label={w.nextEra} title={w.nextEra} disabled={index >= eras.length - 1} onclick={() => (chosen = index + 1)}>→</button>
    <button type="button" bind:this={leaveButton} aria-label={w.leave(w.to[home])} title={w.leave(w.to[home])} onclick={onleave}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <line x1="3" y1="3" x2="15" y2="15" />
          <line x1="15" y1="3" x2="3" y2="15" />
        </g>
      </svg>
    </button>
  </div>
{/snippet}

{#if compact}
  <main class="celular" class:reduce-motion={reduceMotion} style={themeStyle(era.theme)}>
    {@render header()}
    {#key era.id}<div class="desenho"><era.MiniView state={frozen} {stats} clicks={0} {reduceMotion} /></div>{/key}
  </main>
{:else}
  <Stage theme={era.theme} {reduceMotion} {reserveLeft}>
    {#key era.id}<era.View state={frozen} {stats} clicks={0} {reduceMotion} />{/key}
    {@render header()}
  </Stage>
{/if}

<style>
  .titulo {
    position: absolute;
    left: 56px;
    top: 46px;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 44px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--ink-strong);
  }
  p {
    margin: 8px 0 0;
    font-size: 12px;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }
  .botoes {
    position: absolute;
    right: 48px;
    top: 46px;
    display: flex;
    gap: 8px;
  }
  button {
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
    font-size: 18px;
    cursor: pointer;
  }
  button:disabled {
    border-style: dashed;
    color: var(--disabled);
    cursor: default;
  }
  .celular {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 28px 24px;
    overflow-y: auto;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
  }
  .titulo.compact,
  .botoes.compact {
    position: static;
  }
  .titulo.compact h1 {
    font-size: 32px;
  }
  .desenho {
    order: 1;
  }
  .desenho :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .reduce-motion :global(*) {
    animation: none !important;
    transition: none !important;
  }
</style>
