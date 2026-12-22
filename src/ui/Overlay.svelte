<!--
  Base for screens over the game (offline report, settings, the map):
  dims the background and centres the content in the window, at its own size
  (not scaled with the drawing, so it also works on phones).
  Escape and a click on the background call `onclose`. Focus moves to the
  first button inside; the rest of the game is made inert by the App.
  Escape is heard on the whole window: it still closes when the focus was
  lost (a button that had it disappeared).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    labelledby: string;
    describedby?: string;
    onclose?: () => void;
    /** Clicking the dim background closes (off for screens that need a choice). */
    closeOnBackdrop?: boolean;
    children: Snippet;
  }

  let { labelledby, describedby, onclose, closeOnBackdrop = true, children }: Props = $props();

  let dialog: HTMLDivElement | undefined = $state();

  $effect(() => {
    const first = dialog?.querySelector<HTMLElement>('[data-autofocus], button, textarea, input');
    first?.focus();
  });

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && onclose) {
      event.stopPropagation();
      onclose();
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="overlay">
  <button
    type="button"
    class="fundo"
    tabindex="-1"
    aria-hidden="true"
    onclick={() => closeOnBackdrop && onclose?.()}
  ></button>
  <div bind:this={dialog} class="dialog" role="dialog" aria-modal="true" aria-labelledby={labelledby} aria-describedby={describedby}>
    {@render children()}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: center;
    /* Beside the open test panel, when there is one (see Stage). */
    padding: 16px 16px 16px calc(16px + var(--reserve-left, 0px));
    overflow-y: auto;
  }
  .fundo {
    position: fixed;
    inset: 0;
    padding: 0;
    border: 0;
    background: rgba(46, 45, 42, 0.28);
    cursor: default;
    animation: fade 0.35s ease both;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  .dialog {
    position: relative;
    max-width: 100%;
    margin: auto;
  }
</style>
