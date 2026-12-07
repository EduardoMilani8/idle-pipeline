<!--
  The clock crystal is clickable all game long: an invisible button covers
  the CLOCK block of the drawing (design coordinates). Each click shows a
  handwritten "+n" rising from the crystal. Before the crystal oscillator
  ("tu é o clock"), a handwritten hint points at it.
-->
<script lang="ts">
  import type { Decimal } from '../core/decimal';
  import { formatNumber } from '../core/format';
  import { t } from '../i18n';

  interface Props {
    /** Before the oscillator: show the "tu é o clock" hint. */
    manual: boolean;
    /** What the next click is worth (for the label). */
    value: Decimal;
    onclick: () => Decimal;
    reduceMotion?: boolean;
  }

  let { manual, value, onclick, reduceMotion = false }: Props = $props();

  interface Float {
    id: number;
    text: string;
    /** Small horizontal jitter so fast clicks do not stack exactly. */
    dx: number;
  }
  let floats: Float[] = $state([]);
  let nextId = 0;

  function click() {
    const gain = onclick();
    if (reduceMotion) return;
    const id = nextId++;
    floats = [...floats.slice(-5), { id, text: t.hud.gain(formatNumber(gain, { round: true })), dx: (id % 5) * 9 - 18 }];
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }
</script>

<button
  type="button"
  class="crystal"
  aria-label={t.manual.clickAria(formatNumber(value, { round: true }))}
  onclick={click}
></button>

{#each floats as float (float.id)}
  <span class="float" aria-hidden="true" style:translate="{float.dx}px 0">{float.text}</span>
{/each}

{#if manual}
  <p class="hint" aria-hidden="true">
    {#each t.manual.hint as line (line)}<span>{line}</span>{/each}
  </p>
{/if}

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
    transition:
      background 0.15s ease,
      transform 0.1s ease;
  }
  .crystal:hover {
    background: rgba(58, 57, 54, 0.04);
  }
  .crystal:active {
    background: rgba(58, 57, 54, 0.1);
    transform: scale(0.98);
  }

  /* "+n" rising from the crystal (crystal top centre ≈ 374, 264). */
  .float {
    position: absolute;
    left: 360px;
    top: 214px;
    white-space: nowrap;
    pointer-events: none;
    font-family: var(--font-hand);
    font-weight: 600;
    font-size: 24px;
    color: var(--ink);
    opacity: 0;
    animation: rise 0.9s ease-out forwards;
  }
  @keyframes rise {
    from {
      transform: translateY(10px);
      opacity: 0;
    }
    20% {
      opacity: 1;
    }
    to {
      transform: translateY(-34px);
      opacity: 0;
    }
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
    animation: fade-in 0.8s 1.4s both;
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
</style>
