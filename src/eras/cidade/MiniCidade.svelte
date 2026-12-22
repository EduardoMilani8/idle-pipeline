<!--
  Era 8 in the mini window: the center of the map with the homes lighting up
  and going dark, and the day's chart with its cursor.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { formatCount } from '../datacenter/describe';
  import { slotKeyframes } from '../shared-motion';
  import { formatDark } from './describe';
  import { relayWorking } from './logic';
  import { CIDADE_MOTION as M, cursorKeyframes, darkSlots, groupIsDark, lightSlots, nightKeyframes } from './motion';
  import type { CidadeStats } from './stats';
  import { CIDADE_COLORS as C, cidadeTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: CidadeStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(relayWorking(gameState));
  const animate = $derived(running && !reduceMotion);
  const COLUMNS = 8;
  const ROWS = 4;
  const PEAK_HOUR = 19;
  /** 500 homes: 4 blocks; from 4.000 on, all 32. */
  const built = $derived(Math.min(COLUMNS * ROWS, Math.round(stats.homes / 125)));
  const x = (i: number) => 10 + (i % COLUMNS) * 16;
  const y = (i: number) => 8 + Math.floor(i / COLUMNS) * 18;
  const groups = $derived(
    Array.from({ length: M.groups }, (_, group) => ({
      group,
      blocks: Array.from({ length: built }, (_, i) => i).filter((i) => i % M.groups === group),
      lights: slotKeyframes(lightSlots(group, stats.hours)),
      dark: slotKeyframes(darkSlots(group, stats.hours)),
      darkAtPeak: groupIsDark(group, PEAK_HOUR, stats.hours[PEAK_HOUR].dark),
    })),
  );
  const G = { x: 152, y: 8, width: 126, height: 68 };
  const bar = G.width / 24;
  const top = $derived(stats.peakMw * 1.05);
  const barHeight = (mw: number) => (mw / top) * G.height;
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <rect x="4" y="3" width="136" height="78" fill={theme.paperLight} stroke={theme.ink} />
  {#each { length: COLUMNS * ROWS }, i (i)}
    <rect
      x={x(i)}
      y={y(i)}
      width="12"
      height="14"
      fill={i < built ? theme.track : 'none'}
      stroke={i < built ? theme.ink : theme.dashed}
      stroke-width="0.8"
      stroke-dasharray={i < built ? undefined : '2 2'}
    />
  {/each}
  {#if running}
    <rect x="4" y="3" width="136" height="78" fill={C.night} opacity={animate ? 0 : 0.5} {@attach loopAnimation(nightKeyframes(0.5), { duration: M.daySeconds, enabled: animate })} />
  {/if}
  {#each groups as g (g.group)}
    <g fill={C.light} opacity={running && !animate && !g.darkAtPeak ? 1 : 0} {@attach loopAnimation(g.lights, { duration: M.daySeconds, enabled: animate })}>
      {#each g.blocks as i (i)}<rect x={x(i) + 2} y={y(i) + 2} width="8" height="10" />{/each}
    </g>
    <g fill={C.night} stroke={C.red} opacity={running && !animate && g.darkAtPeak ? 1 : 0} {@attach loopAnimation(g.dark, { duration: M.daySeconds, enabled: animate })}>
      {#each g.blocks as i (i)}<rect x={x(i)} y={y(i)} width="12" height="14" />{/each}
    </g>
  {/each}

  {#each stats.hours as hour, h (h)}
    <rect x={G.x + h * bar + 0.5} y={G.y + G.height - barHeight(hour.demand)} width={bar - 1} height={barHeight(hour.demand)} fill={C.red} />
    <rect x={G.x + h * bar + 0.5} y={G.y + G.height - barHeight(hour.plants + hour.battery)} width={bar - 1} height={barHeight(hour.plants + hour.battery)} fill={C.blue} />
  {/each}
  <line x1={G.x} y1={G.y + G.height} x2={G.x + G.width} y2={G.y + G.height} stroke={theme.ink} />
  {#if animate}
    <line x1={G.x} y1={G.y - 2} x2={G.x} y2={G.y + G.height} stroke={theme.inkStrong} stroke-width="1.5" {@attach loopAnimation(cursorKeyframes(G.width), { duration: M.daySeconds })} />
  {/if}
  <text x="6" y="102" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.cidade.mini(formatCount(stats.homes), formatDark(stats.darkHours)) : t.cidade.noRelay}
  </text>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
