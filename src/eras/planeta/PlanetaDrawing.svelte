<!--
  Era 10 drawing: the Earth at night, as a world map.

  - The night crosses the map once every 24 s, with the curve of the December
    solstice. Cities of the continents already reached light up when it is
    night there; the others stay dim.
  - Submarine cables from continent to continent, and satellites on the sine
    wave their orbit draws over the ground.
  - Top right, the station's porthole (the click target before the world
    grid: "tu acendes as cidades vistas do espaço").
  - Under the map: the Kardashev scale, the warming split into CO₂ and waste
    heat against the 1,5 °C limit, and where the energy comes from.
  - The chart: production by power, one tent per energy mix. Past the top,
    more energy only warms.
  - With reduced motion it is evening in the Americas and nothing moves.
-->
<script lang="ts">
  import { formatPercent } from '../../core/format';
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { PLANETA_BALANCE as BAL } from './balance';
  import { formatCelsius, formatKardashev, formatLandauer, formatMs, formatPeople, formatPower, formatWatts } from './describe';
  import { cablePath, heatX, LAND, NIGHT, PLANETA_LAYOUT as L, placeOf, scaleX } from './layout';
  import { gridOn, kardashevOf, warmingOf } from './logic';
  import {
    cableTrip, CLICK_SECONDS, FLARE, HEAT_WAVE, lightAt, lightKeyframes, lightsOn, NIGHT_SLIDE, nightOffset, PLANETA_MOTION as MO, PORTHOLE_LIGHTS,
    satelliteDelay, satelliteKeyframes, satellitesOf,
  } from './motion';
  import type { PlanetaStats } from './stats';
  import { PLANETA_COLORS as C, planetaTheme as theme } from './theme';
  import { CABLES, CONTINENTS, WORLD_CITIES } from './world';

  interface Props {
    state: GameState;
    stats: PlanetaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(gridOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const { map: M, porthole: P, scale: K, heat: H, mix: X, chart: G, facts: T } = L;
  /** Evening in the Americas, for the still picture. */
  const STILL = 0.86;

  // ---- the map
  const cities = WORLD_CITIES.map((city) => {
    const [x, y] = placeOf([city.lon, city.lat]);
    return { ...city, x, y, frames: lightKeyframes(city.lon, city.lat), still: 0.12 + 0.88 * lightAt(city.lon, city.lat, STILL) };
  });
  const online = $derived(new Set<string>(CONTINENTS.slice(0, stats.continents).map(({ id }) => id)));
  const cables = $derived(CABLES.filter((cable) => cable.level < stats.continents).map((cable) => ({ path: cablePath(cable.path), trip: cableTrip(cable.path) })));
  const satellites = $derived(satellitesOf(stats.satelliteShare));
  const overLimit = $derived(stats.warmingC > BAL.climate.limitC);

  // ---- the porthole
  const lit = $derived(lightsOn(clicks, running));
  const flareAt = $derived(PORTHOLE_LIGHTS[(clicks * 5) % PORTHOLE_LIGHTS.length]);

  // ---- the Kardashev scale
  const TICKS = [0.7, 0.8, 0.9, 1];

  // ---- the chart: log power × log production, one curve per mix with the radiators of now
  const KS = Array.from({ length: 41 }, (_, i) => K.from + ((1.1 - K.from) * i) / 40);
  const gx = (k: number) => G.x + ((k - K.from) / (1.1 - K.from)) * G.width;
  /** Three decades of production. */
  const gy = (value: number) => G.y + G.height - (Math.min(3, Math.max(0, Math.log10(value))) / 3) * G.height;
  const curveOf = (mix: number) => (k: number) => {
    const watts = 10 ** (k * 10 + 6);
    return (watts / BAL.energy.baseWatts) * warmingOf(watts, mix, stats.radiators).climate * 2;
  };
  const curves = $derived(
    BAL.mix.sun.map((_, mix) => {
      const value = curveOf(mix);
      return KS.map((k) => `${gx(k).toFixed(1)},${gy(value(k)).toFixed(1)}`).join(' ');
    }),
  );
  const now = $derived({ x: gx(Math.min(1.1, stats.kardashev)), y: gy(curveOf(stats.mix)(stats.kardashev)) });

  // ---- the mix bar
  const mix = $derived([
    { key: 'fossil', share: stats.fossilShare, fill: C.coral, text: t.planeta.fossil(formatPercent(stats.fossilShare)) },
    { key: 'nuclear', share: stats.nuclearShare, fill: C.cyan, text: t.planeta.nuclear(formatPercent(stats.nuclearShare)) },
    { key: 'sun', share: stats.sunShare, fill: C.gold, text: t.planeta.sun(formatPercent(stats.sunShare)) },
  ] as const);
  const mixX = (i: number) => X.x + mix.slice(0, i).reduce((sum, part) => sum + part.share, 0) * X.width;
</script>

<svg
  class="noite"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.planeta.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <defs>
    <clipPath id="planeta-mapa"><rect x={M.x} y={M.y} width={M.width} height={M.height} rx="6" /></clipPath>
    <clipPath id="planeta-escotilha"><circle cx={P.x} cy={P.y} r={P.r - 7} /></clipPath>
  </defs>

  <!-- the world map -->
  <g class="aparece">
    <g clip-path="url(#planeta-mapa)">
      <rect x={M.x} y={M.y} width={M.width} height={M.height} fill={C.ocean} />
      <path d={LAND} fill={C.land} stroke={theme.paper} stroke-width="0.6" stroke-linejoin="round" />
      <path
        class="escuro"
        d={NIGHT}
        fill="#050915"
        fill-opacity="0.72"
        style:transform={animate ? undefined : `translateX(${nightOffset(STILL)}px)`}
        {@attach loopAnimation(NIGHT_SLIDE, { duration: MO.daySeconds, enabled: animate })}
      />
      {#each cables as cable (cable.path)}
        <path class="aparece" d={cable.path} fill="none" stroke={C.cable} stroke-width="1.3" stroke-opacity="0.8" />
      {/each}
      {#each cities as city, i (i)}
        {@const on = running && online.has(city.continent)}
        <g transform="translate({city.x.toFixed(1)} {city.y.toFixed(1)})">
          {#if on}
            <g class="luz" style:opacity={animate ? undefined : city.still} {@attach loopAnimation(city.frames, { duration: MO.daySeconds, enabled: animate })}>
              <circle r={2 + city.size * 1.6} fill={C.gold} fill-opacity="0.28" />
              <circle r={0.8 + city.size * 0.55} fill={C.gold} />
            </g>
          {:else}
            <circle r="1.1" fill={theme.textMuted} fill-opacity="0.7" />
          {/if}
        </g>
      {/each}
      {#if animate}
        {#each cables as cable (cable.path)}
          <circle class="pulso" r="2.6" fill={theme.inkStrong} {@attach loopAnimation(cable.trip.frames, { duration: cable.trip.seconds })} />
        {/each}
      {/if}
      {#each { length: satellites }, i (i)}
        {@const frames = satelliteKeyframes(i)}
        <g class="satelite" style:transform={animate ? undefined : String(frames[(i * 23) % 36].transform)} {@attach loopAnimation(frames, { duration: MO.orbitSeconds, delay: satelliteDelay(i), enabled: animate })}>
          <rect x="-1.8" y="-1.8" width="3.6" height="3.6" fill={C.cyan} />
          <path d="M-6 0 H-2.4 M2.4 0 H6" stroke={C.cyan} stroke-width="1.8" />
        </g>
      {/each}
      {#if stats.radiators > 0}
        {#each { length: stats.radiators * 3 }, i (i)}
          {@const [x, y] = placeOf([[23, 45, 134, -112, -69, 15][i % 6] + i * 1.5, [23, 24, -25, 34, -23, 27][i % 6]])}
          <g transform="translate({x.toFixed(1)} {y.toFixed(1)})">
            <path class="calor" class:parado={!animate} d="M-3 0 q3 -4 0 -8 q-3 -4 0 -8" fill="none" stroke={C.coral} stroke-width="1.5" {@attach loopAnimation(HEAT_WAVE, { duration: MO.heatSeconds, delay: -i * 0.47, enabled: animate })} />
          </g>
        {/each}
      {/if}
    </g>
    <rect x={M.x} y={M.y} width={M.width} height={M.height} rx="6" fill="none" stroke={overLimit ? C.coral : theme.dashed} stroke-width={overLimit ? 2.5 : 1.5} />
    <text x={M.x} y={M.y + M.height + 20} font-size="11" fill={theme.textMuted}>{running ? t.planeta.power(formatWatts(stats.watts)) : t.planeta.noGrid}</text>
    <text x={M.x + M.width} y={M.y + M.height + 20} text-anchor="end" font-size="11" fill={theme.textMuted}>{t.planeta.continents(stats.continents)}</text>
  </g>

  <!-- the porthole: the click target before the world grid -->
  <g class="aparece">
    <circle cx={P.x} cy={P.y} r={P.r} fill={theme.track} stroke={theme.ink} stroke-width="2" />
    {#each { length: 12 }, i (i)}
      <circle cx={P.x + Math.cos((i * Math.PI) / 6) * (P.r - 3.5)} cy={P.y + Math.sin((i * Math.PI) / 6) * (P.r - 3.5)} r="1.4" fill={theme.textMuted} />
    {/each}
    <g clip-path="url(#planeta-escotilha)">
      <circle cx={P.x} cy={P.y} r={P.r - 7} fill="#04070F" />
      {#each { length: 9 }, i (i)}
        <circle cx={P.x - 52 + ((i * 37) % 104)} cy={P.y - 48 + ((i * 17) % 26)} r="0.8" fill={theme.ink} />
      {/each}
      <circle cx={P.x} cy={P.y + 176} r="186" fill={C.ocean} stroke={C.cyan} stroke-opacity="0.8" stroke-width="2.5" />
      <g transform="translate({P.x} {P.y})">
        {#each PORTHOLE_LIGHTS as light, i (i)}
          <circle cx={light.x} cy={light.y} r={light.r} fill={C.gold} fill-opacity={i < lit ? 1 : 0.1} />
        {/each}
        {#key clicks}
          {#if clicks > 0}
            <g transform="translate({flareAt.x} {flareAt.y})">
              <circle class="pisca" r="16" fill={C.gold} {@attach playOnce(FLARE, { duration: CLICK_SECONDS, enabled: !reduceMotion })} />
            </g>
          {/if}
        {/key}
      </g>
    </g>
  </g>

  <!-- the Kardashev scale -->
  <g class="aparece">
    <text x={K.x} y={K.y - 18} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.planeta.kardashevTitle}</text>
    <text x={K.x + K.width} y={K.y - 18} text-anchor="end" font-size="13" fill={theme.ink}>{t.planeta.kardashev(formatKardashev(stats.kardashev))}</text>
    <line x1={K.x} y1={K.y} x2={K.x + K.width} y2={K.y} stroke={theme.ink} stroke-width="1.5" />
    <line x1={K.x} y1={K.y} x2={scaleX(stats.kardashev)} y2={K.y} stroke={C.gold} stroke-width="5" />
    {#each TICKS as k (k)}
      <line x1={scaleX(k)} y1={K.y - 6} x2={scaleX(k)} y2={K.y + 6} stroke={theme.ink} />
      <text x={scaleX(k)} y={K.y + 21} text-anchor={k === 0.7 ? 'start' : 'middle'} font-size="10" fill={theme.textMuted}>
        {k === 1 ? `1 · ${t.planeta.typeOne}` : String(k).replace('.', ',')}
      </text>
    {/each}
    <line x1={scaleX(0.73)} y1={K.y - 5} x2={scaleX(0.73)} y2={K.y + 9} stroke={theme.textMuted} stroke-dasharray="2 2" />
    <text x={scaleX(0.73)} y={K.y + 21} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.planeta.today}</text>
    <circle class="marca" cx={scaleX(stats.kardashev)} cy={K.y} r="6.5" fill={theme.paper} stroke={C.gold} stroke-width="3" />
  </g>

  <!-- the warming, against the limit -->
  <g class="aparece">
    <text x={H.x} y={H.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.planeta.heatTitle}</text>
    <text x={H.x + H.width} y={H.y - 16} text-anchor="end" font-size="13" fill={overLimit ? C.coral : theme.ink}>{t.planeta.warming(formatCelsius(stats.warmingC))}</text>
    <rect x={H.x} y={H.y} width={H.width} height={H.height} fill={theme.track} />
    <rect class="barra" x={H.x} y={H.y} width={heatX(stats.co2C) - H.x} height={H.height} fill={C.coral} />
    <rect class="barra" x={heatX(stats.co2C)} y={H.y} width={Math.max(0, heatX(stats.warmingC) - heatX(stats.co2C))} height={H.height} fill={C.gold} />
    <line x1={heatX(1.5)} y1={H.y - 7} x2={heatX(1.5)} y2={H.y + H.height + 7} stroke={theme.inkStrong} stroke-width="2" />
    <text x={heatX(1.5) + 7} y={H.y + H.height + 17} font-size="10" fill={theme.ink}>{t.planeta.limit}</text>
    <rect x={H.x} y={H.y + H.height + 9} width="9" height="9" fill={C.coral} />
    <text x={H.x + 14} y={H.y + H.height + 17} font-size="10" fill={theme.ink}>{t.planeta.co2(formatCelsius(stats.co2C))}</text>
    <text x={H.x + H.width} y={H.y + H.height + 17} text-anchor="end" font-size="10" fill={C.gold}>{t.planeta.heat(formatCelsius(stats.heatC))}</text>
    {#if stats.radiated > 0}
      <text x={H.x + H.width} y={H.y + H.height + 33} text-anchor="end" font-size="10" fill={theme.textMuted}>{t.planeta.radiated(formatPercent(stats.radiated))}</text>
    {/if}
  </g>

  <!-- where the energy comes from -->
  <g class="aparece">
    <text x={X.x} y={X.y - 10} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.planeta.mixTitle}</text>
    {#each mix as part, i (part.key)}
      <rect class="barra" x={mixX(i)} y={X.y} width={part.share * X.width} height={X.height} fill={part.fill} />
      <rect x={X.x + [0, 180, 460][i]} y={X.y + 24} width="9" height="9" fill={part.fill} />
      <text x={X.x + [0, 180, 460][i] + 14} y={X.y + 32} font-size="10" fill={theme.ink}>{part.text}</text>
    {/each}
    <text x={X.x} y={X.y + 54} font-size="11" fill={theme.ink}>{t.planeta.mixNames[stats.mix]}</text>
  </g>
  <g class="aparece" font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.ink}>
    <text x={X.x} y={X.y + 86}>{t.planeta.note[0]}</text>
    <text x={X.x} y={X.y + 109}>{t.planeta.note[1]}</text>
  </g>

  <!-- production × power -->
  <g class="aparece">
    <text x={G.x - 16} y={G.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.planeta.chartTitle}</text>
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.5" />
    {#each curves as points, i (i)}
      <polyline {points} fill="none" stroke={i === stats.mix ? C.gold : theme.textMuted} stroke-width={i === stats.mix ? 2.6 : 1} stroke-dasharray={i === stats.mix ? undefined : '3 4'} />
    {/each}
    {#each [0.7, 0.8, 0.9, 1, 1.1] as k (k)}
      <line x1={gx(k)} y1={G.y + G.height} x2={gx(k)} y2={G.y + G.height + 5} stroke={theme.ink} />
      <text x={gx(k)} y={G.y + G.height + 18} text-anchor="middle" font-size="10" fill={theme.textMuted}>{String(k).replace('.', ',')}</text>
    {/each}
    <circle class="marca" cx={now.x} cy={now.y} r="6" fill={theme.paper} stroke={C.gold} stroke-width="3" />
    <text x={G.x + 8} y={G.y + 10} font-size="10" fill={C.gold}>{t.planeta.chartNow}</text>
    <text x={G.x + 8} y={G.y + 25} font-size="10" fill={theme.textMuted}>{t.planeta.chartNext}</text>
  </g>

  <!-- the network and the machines in numbers -->
  <g class="aparece" font-size="12" fill={theme.ink}>
    <text x={T.x} y={T.y}>{t.planeta.people(formatPeople(stats.online))}</text>
    <text x={T.x} y={T.y + 26}>{t.planeta.latency(formatMs(stats.latencyMs))}</text>
    {#if stats.satelliteShare > 0}
      <text x={T.x} y={T.y + 44} font-size="10.5" fill={C.cyan}>{t.planeta.satellites(formatPercent(stats.satelliteShare))}</text>
    {/if}
    <text x={T.x} y={T.y + 76}>{t.planeta.ops(formatPower(stats.opsPerJoule))}</text>
    <text x={T.x} y={T.y + 94} font-size="10.5" fill={theme.textMuted}>{t.planeta.landauer(formatLandauer(stats.landauerShare))}</text>
  </g>
</svg>

<style>
  .noite {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  .pisca {
    opacity: 0;
  }
  .calor {
    opacity: 0;
  }
  .calor.parado {
    opacity: 0.8;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
