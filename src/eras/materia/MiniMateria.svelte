<!--
  Era 0 in the mini window: the five stations in a row on the conveyor, the
  bottleneck drawn heavier with a mark under it, and sand moving along.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { STATIONS } from './balance';
  import { lineRunning } from './logic';
  import type { MateriaStats } from './stats';
  import { MATERIA_COLORS as C, materiaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: MateriaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(lineRunning(gameState));
  const X = [14, 69, 124, 179, 234];
  const BELT: Keyframe[] = [
    { transform: 'translateX(0px)', opacity: 0 },
    { opacity: 1, offset: 0.08 },
    { opacity: 1, offset: 0.92 },
    { transform: 'translateX(246px)', opacity: 0 },
  ];
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <g fill="none" stroke={theme.ink} stroke-linecap="round" stroke-linejoin="round">
    {#each STATIONS as station, i (station)}
      {#if i === 0 || running}
        <rect
          x={X[i]}
          y="22"
          width="40"
          height="44"
          rx="4"
          fill={theme.paperLight}
          stroke-width={running && station === stats.bottleneck ? 3 : 1.8}
        />
      {:else}
        <rect x={X[i]} y="22" width="40" height="44" rx="4" stroke={theme.dashed} stroke-width="1.5" stroke-dasharray="4 4" />
      {/if}
    {/each}
    <line x1="8" y1="84" x2="280" y2="84" stroke={running ? theme.ink : theme.dashed} stroke-width="1.6" stroke-dasharray={running ? 'none' : '4 4'} />
  </g>
  <g font-family="Martian Mono, monospace" font-size="9" text-anchor="middle">
    {#each STATIONS as station, i (station)}
      <text x={X[i] + 20} y="48" fill={i === 0 || running ? theme.ink : theme.disabled}>{t.materia.short[station]}</text>
    {/each}
  </g>
  {#if running}
    <text x={X[STATIONS.indexOf(stats.bottleneck)] + 20} y="108" text-anchor="middle" font-family="Caveat, cursive" font-size="16" fill={theme.ink}>▲</text>
    {#if !reduceMotion}
      {#each [0, -0.8, -1.6] as delay (delay)}
        <circle cx="12" cy="79" r="3.5" fill={C.sand} stroke={theme.ink} stroke-width="1" {@attach loopAnimation(BELT, { duration: 2.4, delay })} class="grao" />
      {/each}
    {/if}
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .grao {
    opacity: 0;
  }
</style>
