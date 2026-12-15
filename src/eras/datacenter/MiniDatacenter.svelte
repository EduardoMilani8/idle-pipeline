<!--
  Era 6 in the mini window: the room as a grid of LEDs (each standing for a
  group of servers), and the speedup against its ceiling.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { formatCount, formatSpeedup } from './describe';
  import { ledPlan, type LedState } from './leds';
  import { rackRunning } from './logic';
  import type { DatacenterStats } from './stats';
  import { DATACENTER_COLORS as C, datacenterTheme as theme } from './theme';
  import { loopAnimation } from '../../ui/loop-animation';
  import { DATACENTER_MOTION as M, serialKeyframes, serialPhase } from './motion';

  interface Props {
    state: GameState;
    stats: DatacenterStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(rackRunning(gameState));
  /** 64 dots: one per LED of the big drawing while they fit, then a sample of them. */
  const DOTS = 64;
  const dots = $derived.by(() => {
    const plan = ledPlan(stats).states;
    return Array.from({ length: DOTS }, (_, i): LedState | null =>
      plan.length <= DOTS ? (plan[i] ?? null) : plan[Math.floor((i * plan.length) / DOTS)],
    );
  });
  const color: Record<LedState, string> = { working: C.working, idle: C.idle, off: C.off };
  const animate = $derived(running && !reduceMotion);
  const waiting = $derived(serialKeyframes(serialPhase(stats.serialShare, stats.servers)));
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  {#each dots as dot, i (i)}
    {#if running && dot}
      <circle cx={18 + (i % 16) * 16} cy={16 + Math.floor(i / 16) * 16} r="4" fill={color[dot]} />
      {#if animate && dot === 'working'}
        <circle
          class="pisca"
          cx={18 + (i % 16) * 16}
          cy={16 + Math.floor(i / 16) * 16}
          r="4"
          fill={i === 0 ? C.serial : C.waiting}
          {@attach loopAnimation(waiting, { duration: M.cycleSeconds })}
        />
      {/if}
    {:else}
      <circle cx={18 + (i % 16) * 16} cy={16 + Math.floor(i / 16) * 16} r="4" fill="none" stroke={theme.dashed} />
    {/if}
  {/each}
  <text x="14" y="100" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.datacenter.together(formatCount(stats.servers), formatSpeedup(stats.speedup)) : t.datacenter.noRack}
  </text>
</svg>

<style>
  .pisca {
    opacity: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
