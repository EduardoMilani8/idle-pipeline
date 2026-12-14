<!--
  Era 4 in the mini window: the CPU, the RAM sticks and the disk on the
  board, and the CPU utilization as a bar.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { COMPUTADOR, monitorRunning } from './logic';
  import type { ComputadorStats } from './stats';
  import { COMPUTADOR_COLORS as C, computadorTheme as theme } from './theme';
  import { loopAnimation } from '../../ui/loop-animation';
  import { COMPUTADOR_MOTION as M, cpuBusy, schedule, slotKeyframes } from './motion';

  interface Props {
    state: GameState;
    stats: ComputadorStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(monitorRunning(gameState));
  const sticks = $derived(Math.min(4, (gameState.levels[COMPUTADOR.ram] ?? 0) + 1));
  /** The CPU lights up while it runs a program (the same scheduler as the big drawing). */
  const busyFrames = $derived(slotKeyframes(cpuBusy(schedule(stats.waitShare, Math.min(stats.programs, 8)))));
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <g fill="none" stroke={C.copper} stroke-width="2"><path d="M62 40 H96" /><path d="M40 62 V78" /><path d="M150 40 H180" /></g>
  <rect x="18" y="18" width="44" height="44" rx="4" fill={C.chip} stroke={theme.ink} stroke-width="1.5" />
  <rect x="26" y="26" width="28" height="28" fill="none" stroke={C.gold} stroke-width="1" />
  {#if running && !reduceMotion}
    <rect class="pisca" x="26" y="26" width="28" height="28" fill={C.gold} fill-opacity="0.35" {@attach loopAnimation(busyFrames, { duration: M.slots * M.slotSeconds })} />
  {/if}
  {#each [0, 1, 2, 3] as i (i)}
    {#if i < sticks}
      <rect x={100 + i * 13} y="14" width="9" height="52" fill={C.stick} stroke={theme.ink} stroke-width="1" />
    {:else}
      <rect x={100 + i * 13} y="14" width="9" height="52" fill="none" stroke={theme.dashed} stroke-width="1" stroke-dasharray="3 3" />
    {/if}
  {/each}
  <rect x="20" y="78" width="40" height="28" rx="3" fill={C.chip} stroke={theme.ink} stroke-width="1.2" />
  <text x="40" y="96" text-anchor="middle" font-family="Martian Mono, monospace" font-size="8" fill={theme.ink}>{t.computador.disks[stats.disk]}</text>
  <rect x="180" y="14" width="96" height="60" rx="4" fill={C.screen} stroke={theme.ink} stroke-width="1.2" />
  <text x="190" y="34" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>{running ? t.computador.fitShort(stats.programs) : '$ _'}</text>
  {#if running}
    <rect x="190" y="50" width="76" height="10" fill="none" stroke={theme.ink} stroke-width="0.8" />
    <rect x="191" y="51" width={74 * stats.utilization} height="8" fill={C.gold} />
    <text x="276" y="100" text-anchor="end" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>CPU {formatPercent(stats.utilization)}</text>
  {/if}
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
