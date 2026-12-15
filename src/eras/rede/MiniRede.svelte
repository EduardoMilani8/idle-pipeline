<!--
  Era 5 in the mini window: the computers as a grid of desks, the server with
  its queue (moving moment by moment, as in the big drawing), and how busy
  the server is.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { percent } from './describe';
  import { cableRunning } from './logic';
  import type { RedeStats } from './stats';
  import { REDE_COLORS as C, redeTheme as theme } from './theme';
  import { loopAnimation } from '../../ui/loop-animation';
  import { slotKeyframes } from '../shared-motion';
  import { queueTimeline, REDE_MOTION } from './motion';

  interface Props {
    state: GameState;
    stats: RedeStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(cableRunning(gameState));
  const queued = $derived(Math.min(5, Math.round(stats.queueLength)));
  const overloaded = $derived(stats.serverUtilization >= 0.9);
  const animate = $derived(running && !reduceMotion);
  const timeline = $derived(queueTimeline(stats.serverUtilization));
  const slotFrames = $derived(Array.from({ length: 5 }, (_, i) => slotKeyframes(timeline.map((n) => n > i))));
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  {#each Array.from({ length: 32 }, (_, i) => i) as i (i)}
    <rect
      x={14 + (i % 8) * 17}
      y={14 + Math.floor(i / 8) * 17}
      width="12"
      height="10"
      fill="none"
      stroke={i < stats.computers ? theme.ink : theme.dashed}
      stroke-width={i < stats.computers ? 1.3 : 0.8}
      stroke-dasharray={i < stats.computers ? undefined : '2 2'}
    />
  {/each}
  {#if running}
    <path d="M150 52 H196" stroke={theme.ink} stroke-width="1.2" stroke-dasharray="5 3" fill="none" />
  {/if}
  <rect x="196" y="14" width="40" height="52" fill={theme.paper} stroke={theme.ink} stroke-width="1.5" />
  {#each [0, 1, 2] as i (i)}<path d="M202 {26 + i * 12} H230" stroke={theme.ink} stroke-width="0.8" />{/each}
  {#if animate}
    {#each slotFrames as frames, i (i)}
      <rect
        class="pisca"
        x={246}
        y={56 - i * 10}
        width="9"
        height="7"
        fill={overloaded ? C.overload : C.packet}
        {@attach loopAnimation(frames, { duration: REDE_MOTION.slots * REDE_MOTION.slotSeconds })}
      />
    {/each}
  {:else if running}
    {#each Array.from({ length: queued }, (_, i) => i) as i (i)}
      <rect x={246} y={56 - i * 10} width="9" height="7" fill={overloaded ? C.overload : C.packet} />
    {/each}
  {/if}
  <text x="14" y="100" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>{t.rede.computers(stats.computers)}</text>
  {#if running}
    <text x="276" y="100" text-anchor="end" font-family="Martian Mono, monospace" font-size="9" fill={overloaded ? C.overload : theme.ink}>
      {t.rede.server.toLowerCase()} {percent(stats.serverUtilization)}
    </text>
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
