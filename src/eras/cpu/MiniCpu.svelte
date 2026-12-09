<!--
  The processor era in the mini window (docs/design/referencias/janelinha.dc.html):
  a small chip with the pipeline stages; bought ones solid, the rest dashed.
  Instructions run through it at the same rhythm as the big drawing.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { pipelineStages } from './logic';
  import { pipelineTiming, tokenKeyframes } from './motion';
  import type { CpuStats } from './stats';
  import { cpuTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: CpuStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const STAGE_X = [22, 74, 126, 178, 230];
  const PITCH = 52;
  const stages = $derived(pipelineStages(gameState));
  const timing = $derived(pipelineTiming(stats.clockHz, stats.memEfficiency, stages));
  const travel = $derived(Math.max(14, (stages - 1) * PITCH));
  const frames = $derived(tokenKeyframes(timing.wait, travel));
  const animate = $derived(stats.clockHz > 0 && !reduceMotion);

  const PINS =
    'M28 2V12M52 2V12M76 2V12M100 2V12M124 2V12M148 2V12M172 2V12M196 2V12M220 2V12M244 2V12M268 2V12' +
    'M28 104V114M52 104V114M76 104V114M100 104V114M124 104V114M148 104V114M172 104V114M196 104V114M220 104V114M244 104V114M268 104V114';
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <g fill="none" stroke={theme.ink} stroke-linecap="round">
    <rect x="4" y="12" width="280" height="92" rx="10" fill={theme.paperLight} stroke-width="2" />
    <path stroke-width="2.4" stroke-linecap="butt" d={PINS} />
    {#each STAGE_X as x, i (x)}
      {#if i < stages}
        <rect {x} y="28" width="44" height="36" stroke-width="1.8" />
      {:else}
        <rect {x} y="28" width="44" height="36" stroke={theme.dashed} stroke-width="1.5" stroke-dasharray="4 4" />
      {/if}
    {/each}
    <line x1="44" y1="84" x2="252" y2="84" stroke={theme.track} stroke-width="1.2" />
  </g>
  <g font-family="Martian Mono, monospace" font-size="10" text-anchor="middle">
    {#each STAGE_X as x, i (x)}
      <text x={x + 22} y="50" fill={i < stages ? theme.ink : theme.disabled}>{t.chip.stages[i]}</text>
    {/each}
  </g>
  {#if animate}
    {#each timing.delays as delay, i (i)}
      <circle
        class="token"
        cx="44"
        cy="84"
        r="5"
        fill={theme.ink}
        {@attach loopAnimation(frames, { duration: timing.cycle, delay })}
      />
    {/each}
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .token {
    opacity: 0;
  }
</style>
