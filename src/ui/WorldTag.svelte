<!--
  Beside the top buttons, on every world but the Earth: its name and, where there
  are days and nights, a dial with the light of now and what it does to the
  production. In the dark, dust blows across the page (Mars) or the stars
  come out (the Moon).
-->
<script lang="ts">
  import { formatDecimal } from '../core/format';
  import { noise } from '../eras/shared-motion';
  import { t } from '../i18n';
  import { cycleNow } from '../worlds/logic';
  import { worldOf } from '../worlds/worlds';

  interface Props {
    planet: string;
    planetSeconds: number;
    reduceMotion?: boolean;
    /** Phones: only the line, in the flow of the page. */
    compact?: boolean;
  }
  let { planet, planetSeconds, reduceMotion = false, compact = false }: Props = $props();
  const w = t.worlds;
  const world = $derived(worldOf(planet));
  const now = $derived(cycleNow(planet, planetSeconds));
  const dark = $derived(now.dark);
  const names = $derived(w.cycle[world.id]);
  /** The hand of the dial, in degrees. */
  const angle = $derived(world.cycle ? ((planetSeconds % world.cycle.seconds) / world.cycle.seconds) * 360 : 0);
  /** The dark slice of the dial, as a dash over a circle of length 100. */
  const darkShare = $derived(world.cycle ? (world.cycle.darkSeconds / world.cycle.seconds) * 100 : 0);

  const MOTES = Array.from({ length: 34 }, (_, i) => ({
    x: 40 + noise(i, 1) * 1200, y: 40 + noise(i, 2) * 720, r: 1 + noise(i, 3) * 1.8, delay: -noise(i, 4) * 6, time: 2.4 + noise(i, 5) * 2.4,
  }));
</script>

{#if world.id !== 'terra'}
  {#if dark && !compact}
    <svg class="clima" class:poeira={world.id === 'marte'} viewBox="0 0 1280 800" aria-hidden="true">
      {#each MOTES as mote, i (i)}
        <circle cx={mote.x} cy={mote.y} r={mote.r} fill="var(--text-muted)" style:animation-delay="{mote.delay}s" style:animation-duration="{mote.time}s" class:parado={reduceMotion} />
      {/each}
    </svg>
  {/if}
  <p class="mundo" class:compact>
    {#if world.cycle}
      <svg width="32" height="32" viewBox="-13 -13 26 26" aria-hidden="true">
        <circle r="11" fill="none" stroke="var(--dashed)" stroke-width="2.5" />
        <circle r="11" fill="none" stroke="var(--ink)" stroke-width="2.5" pathLength="100" stroke-dasharray="{darkShare} 100" transform="rotate({270 - darkShare * 3.6})" />
        <line y1="0" y2="-8" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" transform="rotate({angle})" />
      </svg>
    {/if}
    <span>
      <strong>{w.names[world.id]}</strong>{#if names}: {dark ? names.dark : names.light}<br />{w.productionNow(formatDecimal(now.factor, 1))}{/if}
    </span>
  </p>
{/if}

<style>
  .mundo {
    position: absolute;
    right: 212px;
    top: 46px;
    min-height: 44px;
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 10px;
    margin: 0;
    line-height: 1.5;
    text-align: right;
    font-size: 12px;
    color: var(--ink);
  }
  strong {
    font-weight: 500;
  }
  .mundo.compact {
    position: static;
    min-height: 0;
    flex-direction: row;
    margin-top: 8px;
    text-align: left;
  }
  .clima {
    position: absolute;
    inset: 0;
    width: 1280px;
    height: 800px;
    pointer-events: none;
    opacity: 0.7;
    animation: surge 1.5s ease both;
  }
  @keyframes surge {
    from {
      opacity: 0;
    }
  }
  .clima circle {
    animation: pisca 3s ease-in-out infinite alternate;
  }
  @keyframes pisca {
    from {
      opacity: 0.15;
    }
  }
  .clima.poeira circle {
    animation-name: sopra;
    animation-timing-function: linear;
    animation-direction: normal;
  }
  @keyframes sopra {
    0% {
      transform: translate(-180px, 14px);
      opacity: 0;
    }
    25%,
    75% {
      opacity: 0.8;
    }
    100% {
      transform: translate(180px, -14px);
      opacity: 0;
    }
  }
  .clima circle.parado {
    animation: none;
  }
</style>
