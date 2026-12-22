<!--
  Between two worlds: the sky covers the page, the old world shrinks behind,
  the ship crosses and the new one grows. The game changes worlds under it
  (`oncovered`). Only shown when animations are on; it can be skipped.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { orbitaTheme, ORBITA_COLORS as C } from '../eras/orbita/theme';
  import { noise } from '../eras/shared-motion';
  import { t } from '../i18n';
  import { DISC_RADIUS, VOYAGE } from '../worlds/motion';
  import { formatTravel } from '../worlds/texts';
  import { worldOf, type WorldId } from '../worlds/worlds';
  import { themeStyle } from './theme';
  import WorldDisc from './WorldDisc.svelte';

  interface Props {
    from: WorldId;
    to: WorldId;
    oncovered: () => void;
    onend: () => void;
  }
  let { from, to, oncovered, onend }: Props = $props();
  const w = t.worlds;
  /** The Earth's own sheet has no travel time: going back takes as long as coming. */
  const days = $derived(Math.max(worldOf(from).facts.travelDays, worldOf(to).facts.travelDays));

  let covered = false;
  function cover() {
    if (covered) return;
    covered = true;
    oncovered();
  }
  function skip() {
    cover();
    onend();
  }
  onMount(() => {
    const timers = [setTimeout(cover, VOYAGE.coveredMs), setTimeout(onend, VOYAGE.totalMs)];
    return () => timers.forEach(clearTimeout);
  });

  /** Three layers of stars; the near ones go by faster. */
  const LAYERS = [0, 1, 2].map((layer) =>
    Array.from({ length: 40 }, (_, i) => ({ x: noise(i, layer) * 2560, y: noise(i, layer + 10) * 800, r: 0.8 + layer * 0.6 })),
  );
</script>

<div class="viagem" style={themeStyle(orbitaTheme)} style:--total="{VOYAGE.totalMs}ms" role="status">
  <svg viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {#each LAYERS as stars, layer (layer)}
      <g class="estrelas" style:--anda="{-160 - layer * 220}px">
        {#each stars as star, i (i)}<circle cx={star.x} cy={star.y} r={star.r} fill={orbitaTheme.ink} />{/each}
      </g>
    {/each}
    <g transform="translate(330 430)"><g class="origem"><WorldDisc id={from} r={DISC_RADIUS[from] * 1.6} /></g></g>
    <g transform="translate(960 360)"><g class="destino"><WorldDisc id={to} r={DISC_RADIUS[to] * 1.6} /></g></g>
    <g class="nave">
      <g transform="rotate(82) scale(1.7)">
        <path class="fogo" d="M-4 12 L0 34 L4 12" fill={C.gold} />
        <path d="M0 -17 C7 -9 7 3 6 11 H-6 C-7 3 -7 -9 0 -17 Z" fill={orbitaTheme.ink} />
        <path d="M-6 5 L-12 13 L-6 11 M6 5 L12 13 L6 11" fill={C.coral} />
      </g>
    </g>
  </svg>
  <div class="legenda">
    <p class="rota">{w.voyage(w.from[from], w.to[to])}</p>
    <p>{w.voyageTime(formatTravel(days))}</p>
  </div>
  <button type="button" onclick={skip}>{w.skip}</button>
</div>

<style>
  .viagem {
    position: fixed;
    inset: 0;
    z-index: 20;
    overflow: hidden;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
    animation: ceu var(--total) linear both;
  }
  @keyframes ceu {
    0% {
      opacity: 0;
    }
    11% {
      opacity: 1;
    }
    88% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .estrelas {
    animation: passa var(--total) linear both;
  }
  @keyframes passa {
    to {
      transform: translateX(var(--anda));
    }
  }
  .origem {
    animation: afasta var(--total) cubic-bezier(0.5, 0, 0.4, 1) both;
  }
  @keyframes afasta {
    0%,
    12% {
      transform: none;
    }
    75%,
    100% {
      transform: translate(-460px, 160px) scale(0.12);
    }
  }
  .destino {
    animation: aproxima var(--total) cubic-bezier(0.4, 0, 0.3, 1) both;
  }
  @keyframes aproxima {
    0%,
    20% {
      transform: translate(240px, -120px) scale(0.04);
    }
    88%,
    100% {
      transform: none;
    }
  }
  .nave {
    animation: cruza var(--total) cubic-bezier(0.45, 0, 0.4, 1) both;
  }
  @keyframes cruza {
    0%,
    12% {
      transform: translate(420px, 380px) scale(0.6);
    }
    50% {
      transform: translate(640px, 300px) scale(1.15);
    }
    85%,
    100% {
      transform: translate(900px, 350px) scale(0.35);
    }
  }
  .fogo {
    animation: fogo 0.16s linear infinite alternate;
  }
  @keyframes fogo {
    to {
      transform: scaleY(0.75);
    }
  }
  .legenda {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 9%;
    text-align: center;
    font-size: 14px;
  }
  .rota::first-letter {
    text-transform: uppercase;
  }
  .legenda p {
    margin: 0;
  }
  .rota {
    font-family: var(--font-display);
    font-size: clamp(28px, 5vw, 52px);
    line-height: 1.2;
  }
  button {
    position: absolute;
    right: 24px;
    top: 24px;
    min-height: 44px;
    padding: 0 18px;
    background: transparent;
    color: inherit;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
</style>
