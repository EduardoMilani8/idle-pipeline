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
  import type { ThemeTokens } from '../eras/types';
  import { themeStyle } from './theme';

  interface Props {
    theme: ThemeTokens;
    reduceMotion?: boolean;
    /** While a screen is over the game, the drawing ignores focus and clicks. */
    inert?: boolean;
    /** Scaled with the drawing (design coordinates). */
    children: Snippet;
    /** Not scaled: screens over the game, at their own size. */
    overlay?: Snippet;
    /** Pixels kept free on the left (the open test panel): the sheet fits in the rest. */
    reserveLeft?: number;
  }

  let { theme, reduceMotion = false, inert = false, children, overlay, reserveLeft = 0 }: Props = $props();

  let windowWidth = $state(STAGE_WIDTH);
  let viewportHeight = $state(STAGE_HEIGHT);
  const viewportWidth = $derived(Math.max(1, windowWidth - reserveLeft));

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

<svelte:window bind:innerWidth={windowWidth} bind:innerHeight={viewportHeight} />

<main
  class="viewport"
  class:reduce-motion={reduceMotion}
  style={themeStyle(theme)}
  style:left="{reserveLeft}px"
  style:--reserve-left="{reserveLeft}px"
  style:--scale={scale}
  style:background-image={gridImage}
  style:background-size="{GRID * scale}px {GRID * scale}px"
  style:background-position="{offsetX}px {offsetY}px"
>
  <div class="stage stage-hit" {inert} style:transform="translate({offsetX}px, {offsetY}px) scale({scale})">
    <div class="frame outer"></div>
    <div class="frame inner"></div>
    {@render children()}
  </div>
  {@render overlay?.()}
</main>

<style>
  .viewport {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background-color: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
  }

  /*
   * Touch targets stay ≥ 44 px on screen: when the sheet is scaled down, an
   * invisible ::after enlarges every button's hit area by what was lost.
   * :where() gives these rules zero specificity, so a button's own CSS
   * (position: absolute for the market tab, the crystal…) always wins.
   */
  .viewport {
    --hit-pad: max(0px, (44px / var(--scale) - 44px) / 2);
  }
  :global(:where(.stage-hit) :where(button)) {
    position: relative;
  }
  :global(:where(.stage-hit) :where(button)::after) {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--hit-pad));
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
