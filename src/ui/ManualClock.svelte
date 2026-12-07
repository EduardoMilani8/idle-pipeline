<!--
  "Tu é o clock": before the crystal oscillator, the player clicks the clock
  block to execute instructions. An invisible button covers the CLOCK block of
  the drawing (design coordinates), with a handwritten hint beside the chip.
  Refined in stage 5.
-->
<script lang="ts">
  import { t } from '../i18n';

  let { onclick }: { onclick: () => void } = $props();
</script>

<button type="button" class="crystal" aria-label={t.manual.clickAria} {onclick}></button>
<p class="hint" aria-hidden="true">
  {#each t.manual.hint as line (line)}<span>{line}</span>{/each}
</p>

<style>
  /* CLOCK block: SVG (184, 100, 150 × 92) + drawing offset (150, 140). */
  .crystal {
    position: absolute;
    left: 334px;
    top: 240px;
    width: 150px;
    height: 92px;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
  }
  .crystal:active {
    background: rgba(58, 57, 54, 0.06);
  }
  .hint {
    position: absolute;
    left: 64px;
    top: 262px;
    margin: 0;
    display: flex;
    flex-direction: column;
    font-family: var(--font-hand);
    font-weight: 500;
    font-size: 24px;
    line-height: 1.1;
    color: var(--ink);
    transform: rotate(-3deg);
  }
</style>
