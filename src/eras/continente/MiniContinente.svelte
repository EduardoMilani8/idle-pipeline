<!--
  Era 9 in the mini window: the continent, small, with its cities, regions
  and requests in motion, and the latency split into its parts.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { formatMs } from './describe';
  import { CITIES, openRegions, PARENT } from './geo';
  import { CITY_AT, COAST } from './layout';
  import { repeaterOn } from './logic';
  import { lightTrip, requestsOf } from './motion';
  import type { ContinenteStats } from './stats';
  import { CONTINENTE_COLORS as C, continenteTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: ContinenteStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(repeaterOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const regions = $derived(openRegions(stats.cities, stats.regions));
  /** Only the requests that travel, half as many as on the big map. */
  const requests = $derived(requestsOf(stats.reach, stats.cdnHit).filter((request, i) => !request.local && i % 2 === 0));
  const parts = $derived([
    { key: 'server', ms: stats.parts.server, fill: theme.ink },
    { key: 'files', ms: stats.parts.files, fill: C.amber },
    { key: 'region', ms: stats.parts.region, fill: C.red },
    { key: 'copies', ms: stats.parts.copies, fill: C.sea },
  ] as const);
  const BAR = { x: 104, width: 172 };
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <g transform="translate(10 4) scale(0.18)">
    <path d={COAST} fill={C.land} stroke={theme.ink} stroke-width="6" stroke-linejoin="round" />
    {#each CITIES.slice(0, stats.cities) as city, i (city.name)}
      {#if PARENT[i] >= 0}
        <line x1={CITY_AT[i][0]} y1={CITY_AT[i][1]} x2={CITY_AT[PARENT[i]][0]} y2={CITY_AT[PARENT[i]][1]} stroke={C.red} stroke-width="6" />
      {/if}
      <circle cx={CITY_AT[i][0]} cy={CITY_AT[i][1]} r="10" fill={theme.ink} />
    {/each}
    {#each regions as index (index)}
      <rect x={CITY_AT[index][0] - 20} y={CITY_AT[index][1] - 20} width="40" height="40" fill={C.sea} />
    {/each}
    {#if animate}
      {#each requests as request (request.city)}
        <circle r="17" fill={C.red} stroke={theme.paperLight} stroke-width="5" {@attach loopAnimation(lightTrip(request.path.map((index) => CITY_AT[index])), { duration: request.seconds, delay: -request.seconds * 0.4 })} />
      {/each}
    {/if}
  </g>
  {#each parts as part, i (part.key)}
    <text x={BAR.x} y={18 + i * 19} font-family="Martian Mono, monospace" font-size="8" fill={theme.ink}>{t.continente.parts[part.key]}</text>
    <rect x={BAR.x} y={22 + i * 19} width={Math.max(1, (part.ms / stats.latencyMs) * BAR.width)} height="6" fill={part.fill} />
  {/each}
  <text x={BAR.x} y="106" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.continente.mini(t.continente.cities(String(stats.cities)), formatMs(stats.latencyMs)) : t.continente.noRepeater}
  </text>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
