<!--
  The drawing sheet. Everything inside is laid out in design coordinates
  (1280 × 800, like the prototype) and scaled to fit the window. The paper
  grid covers the whole window and stays aligned with the scaled sheet.
-->
<script lang="ts" module>
  export const STAGE_WIDTH = 1280;
  export const STAGE_HEIGHT = 800;
  const GRID = 32;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ThemeTokens } from '../phases/types';

  interface Props {
    theme: ThemeTokens;
    reduceMotion?: boolean;
    children: Snippet;
  }

  let { theme, reduceMotion = false, children }: Props = $props();

  let viewportWidth = $state(STAGE_WIDTH);
  let viewportHeight = $state(STAGE_HEIGHT);

  const scale = $derived(Math.min(viewportWidth / STAGE_WIDTH, viewportHeight / STAGE_HEIGHT));
  const offsetX = $derived((viewportWidth - STAGE_WIDTH * scale) / 2);
  const offsetY = $derived((viewportHeight - STAGE_HEIGHT * scale) / 2);

  /** Same grid tile as the prototype: an SVG pattern line on the top and left edges. */
  const gridImage = $derived(
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${GRID}' height='${GRID}'><path d='M${GRID} 0H0V${GRID}' fill='none' stroke='${theme.grid}' stroke-width='1'/></svg>`,
    )}")`,
  );
</script>

<svelte:window bind:innerWidth={viewportWidth} bind:innerHeight={viewportHeight} />

<div
  class="viewport"
  class:reduce-motion={reduceMotion}
  style:--paper={theme.paper}
  style:--paper-light={theme.paperLight}
  style:--ink={theme.ink}
  style:--ink-strong={theme.inkStrong}
  style:--text-muted={theme.textMuted}
  style:--disabled={theme.disabled}
  style:--dashed={theme.dashed}
  style:--track={theme.track}
  style:--grid={theme.grid}
  style:--font-display={theme.fontDisplay}
  style:--font-mono={theme.fontMono}
  style:--font-hand={theme.fontHand}
  style:--scale={scale}
  style:background-image={gridImage}
  style:background-size="{GRID * scale}px {GRID * scale}px"
  style:background-position="{offsetX}px {offsetY}px"
>
  <div class="stage" style:transform="translate({offsetX}px, {offsetY}px) scale({scale})">
    <div class="frame outer"></div>
    <div class="frame inner"></div>
    {@render children()}
  </div>
</div>

<style>
  .viewport {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background-color: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
  }

  .stage {
    position: absolute;
    left: 0;
    top: 0;
    width: 1280px;
    height: 800px;
    transform-origin: 0 0;
    /* Hides the closed market drawer, which waits just off the right edge. */
    overflow: hidden;
  }

  /* Double border of a technical drawing. */
  .frame {
    position: absolute;
    pointer-events: none;
  }
  .frame.outer {
    inset: 12px;
    border: 2px solid var(--ink);
  }
  .frame.inner {
    inset: 30px;
    border: 1px solid var(--ink);
  }

  /* "Reduce animations" setting; prefers-reduced-motion does the same. */
  .reduce-motion :global(*) {
    animation: none !important;
    transition: none !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .viewport :global(*) {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
