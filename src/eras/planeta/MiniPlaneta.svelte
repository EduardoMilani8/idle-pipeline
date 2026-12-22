<!--
  Era 10 in the mini window: the world map with the night crossing it, the
  Kardashev scale and the warming against the limit.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { formatCelsius, formatKardashev } from './describe';
  import { LAND, NIGHT, PLANETA_LAYOUT as L, placeOf } from './layout';
  import { gridOn } from './logic';
  import { lightAt, lightKeyframes, NIGHT_SLIDE, nightOffset, PLANETA_MOTION as MO } from './motion';
  import type { PlanetaStats } from './stats';
  import { PLANETA_COLORS as C, planetaTheme as theme } from './theme';
  import { CONTINENTS, WORLD_CITIES } from './world';

  interface Props {
    state: GameState;
    stats: PlanetaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(gridOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const STILL = 0.86;
  const M = L.map;
  const SCALE = 200 / M.width;
  const cities = WORLD_CITIES.filter((city) => city.size > 1);
  const online = $derived(new Set<string>(CONTINENTS.slice(0, stats.continents).map(({ id }) => id)));
  const scaleX = $derived(212 + ((Math.min(1.05, stats.kardashev) - 0.7) / 0.35) * 66);
  const warmX = (celsius: number) => 212 + (Math.min(4, celsius) / 4) * 66;
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <defs><clipPath id="planeta-mini"><rect width={M.width} height={M.height} rx="12" /></clipPath></defs>
  <g transform="translate(4 6) scale({SCALE})">
    <g clip-path="url(#planeta-mini)">
      <rect width={M.width} height={M.height} fill={C.ocean} />
      <path d={LAND} fill={C.land} />
      <path
        d={NIGHT}
        fill="#050915"
        fill-opacity="0.72"
        style:transform={animate ? undefined : `translateX(${nightOffset(STILL)}px)`}
        {@attach loopAnimation(NIGHT_SLIDE, { duration: MO.daySeconds, enabled: animate })}
      />
      {#each cities as city (city.lon)}
        {#if running && online.has(city.continent)}
          {@const [x, y] = placeOf([city.lon, city.lat])}
          <circle cx={x} cy={y} r="7" fill={C.gold} style:opacity={animate ? undefined : lightAt(city.lon, city.lat, STILL)} {@attach loopAnimation(lightKeyframes(city.lon, city.lat), { duration: MO.daySeconds, enabled: animate })} />
        {/if}
      {/each}
    </g>
  </g>
  <g font-family="Martian Mono, monospace" font-size="7.5" fill={theme.ink}>
    <text x="212" y="16">K {formatKardashev(stats.kardashev)}</text>
    <line x1="212" y1="26" x2="278" y2="26" stroke={theme.dashed} stroke-width="3" />
    <line x1="212" y1="26" x2={scaleX} y2="26" stroke={C.gold} stroke-width="3" />
    <text x="212" y="48">+{formatCelsius(stats.warmingC)} °C</text>
    <line x1="212" y1="58" x2="278" y2="58" stroke={theme.dashed} stroke-width="3" />
    <line x1="212" y1="58" x2={warmX(stats.warmingC)} y2="58" stroke={C.coral} stroke-width="3" />
    <line x1={warmX(1.5)} y1="53" x2={warmX(1.5)} y2="63" stroke={theme.ink} />
  </g>
  <text x="6" y="106" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.planeta.mini(formatKardashev(stats.kardashev), formatCelsius(stats.warmingC)) : t.planeta.noGrid}
  </text>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
