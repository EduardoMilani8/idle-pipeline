<!--
  The era's manual action ("tu é o clock", "tu és a pá"), clickable all game
  long: an invisible button covers that part of the drawing (design
  coordinates, given by the era). Each click shows a handwritten "+n" rising
  from it. While the era has no automatic production, a handwritten hint
  points at it.
-->
<script lang="ts">
  import type { Decimal } from '../core/decimal';
  import type { ClickTarget, CurrencyTexts } from '../eras/types';
  import { t } from '../i18n';

  interface Props {
    target: ClickTarget;
    currency: CurrencyTexts;
    /** No automatic production yet: show the hint. */
    manual: boolean;
    /** What the next click is worth (for the label). */
    value: Decimal;
    onclick: () => Decimal;
    reduceMotion?: boolean;
  }

  let { target, currency, manual, value, onclick, reduceMotion = false }: Props = $props();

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
    floats = [...floats.slice(-5), { id, text: t.hud.gain(currency.short(gain)), dx: (id % 5) * 9 - 18 }];
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }
</script>

<button
  type="button"
  class="alvo"
  style:left="{target.x}px"
  style:top="{target.y}px"
  style:width="{target.width}px"
  style:height="{target.height}px"
  aria-label={target.aria(currency.short(value))}
  onclick={click}
></button>

<!-- "+n" rising from the top of the target, a little in from its left edge. -->
{#each floats as float (float.id)}
  <span
    class="float"
    aria-hidden="true"
    style:left="{target.x + 26}px"
    style:top="{target.y - 26}px"
    style:translate="{float.dx}px 0">{float.text}</span
  >
{/each}

{#if manual}
  <p class="hint" aria-hidden="true" style:left="{target.hintAt.x}px" style:top="{target.hintAt.y}px">
    {#each target.hint as line (line)}<span>{line}</span>{/each}
  </p>
{/if}

<style>
  .alvo {
    position: absolute;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
    transition:
      background 0.15s ease,
      transform 0.1s ease;
  }
  .alvo:hover {
    background: color-mix(in srgb, var(--ink) 5%, transparent);
  }
  .alvo:active {
    background: color-mix(in srgb, var(--ink) 11%, transparent);
    transform: scale(0.98);
  }

  .float {
    position: absolute;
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
