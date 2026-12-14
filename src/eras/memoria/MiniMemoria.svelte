<!--
  Era 3 in the mini window: the CPU in grey and the hierarchy in red film
  (dashed where a cache is not built yet), and the average access time.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { formatCycles } from './describe';
  import { loopAnimation } from '../../ui/loop-animation';
  import { busSpeed, dwellSeconds, tripTiming, wordDestinations } from './motion';
  import { controllerRunning } from './logic';
  import type { MemoriaStats } from './stats';
  import { MEMORIA_COLORS as C, memoriaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: MemoriaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(controllerRunning(gameState));
  const BLOCKS = [
    { level: 'l1', x: 58, y: 40, w: 30, h: 28 },
    { level: 'l2', x: 98, y: 34, w: 40, h: 40 },
    { level: 'l3', x: 148, y: 28, w: 50, h: 52 },
  ] as const;

  /** Three words on the bus, to where the miss rates send them. */
  const CENTRE = { l1: 73, l2: 118, l3: 173, ram: 245 } as const;
  const animate = $derived(running && !reduceMotion);
  const words = $derived.by(() => {
    const built = { l1: stats.cacheKb.l1 > 0, l2: stats.cacheKb.l2 > 0, l3: stats.cacheKb.l3 > 0 };
    const scale = 288 / 1040; // the mini bus is shorter than the big one
    return wordDestinations(stats.missRate, built, 3).map((level, i) => ({
      i,
      ...tripTiming(CENTRE[level] - 48, dwellSeconds(level, stats.ramCycles), busSpeed(stats.clockHz) * scale),
    }));
  });
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <rect x="6" y="30" width="42" height="48" rx="5" fill="none" stroke={C.under} stroke-width="1.6" />
  <line x1="48" y1="54" x2="210" y2="54" stroke={running ? theme.ink : theme.dashed} stroke-width="1.6" stroke-dasharray={running ? 'none' : '4 4'} />
  {#each BLOCKS as b (b.level)}
    {#if stats.cacheKb[b.level] > 0}
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={C.ruby} />
    {:else}
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={theme.paper} stroke={theme.dashed} stroke-width="1.4" stroke-dasharray="4 3" />
    {/if}
    <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} text-anchor="middle" font-family="Martian Mono, monospace" font-size="9" fill={stats.cacheKb[b.level] > 0 ? theme.paper : theme.disabled}>
      {t.memoria.level[b.level]}
    </text>
  {/each}
  {#each words as word (word.i)}
    <rect
      class="palavra"
      x="48"
      y="51"
      width="6"
      height="6"
      fill={theme.ink}
      {@attach loopAnimation(word.keyframes, { duration: word.seconds, delay: (-word.i * word.seconds) / 3, enabled: animate })}
    />
  {/each}
  <rect x="210" y="18" width="70" height="72" fill={C.ruby} />
  <text x="245" y="58" text-anchor="middle" font-family="Martian Mono, monospace" font-size="10" fill={theme.paper}>RAM</text>
  {#if running}
    <text x="6" y="110" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
      {t.memoria.average(t.memoria.cycles(formatCycles(stats.averageCycles)))}
    </text>
  {/if}
</svg>

<style>
  .palavra {
    opacity: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
