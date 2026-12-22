<!--
  Era 9 drawing: a school atlas, South America with real cities.

  - On the left, the map: the coast, the cities on the network joined by
    fiber (each new one to the closest city already there), and the cloud
    regions as squares.
  - Top right, a strand of fiber, with a repeater every 80 km (the click
    target before the first repeater: "tu és o sinal na fibra").
  - Where the latency comes from, in one bar: the server, the files the CDN
    does not have, the way to the region and the wait for the copies.
  - The latency by number of regions, one line per consistency: with every
    copy waited for, more regions can make the network slower.
  - The traffic against the backbone.
  - Motion (motion.ts): requests follow the fiber to their region and back,
    100 times slower than the light; the CDN answers with a ring on the city;
    writes go to the copies they wait for; one pulse per color of light in
    the strand. With reduced motion nothing moves.
-->
<script lang="ts">
  import { formatPercent } from '../../core/format';
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { formatCount } from '../datacenter/describe';
  import { CONTINENTE_BALANCE as BAL } from './balance';
  import { appName, formatMs, formatTbps } from './describe';
  import { CITIES, openRegions, PARENT } from './geo';
  import { CITY_AT, COAST, CONTINENTE_LAYOUT as L } from './layout';
  import { latencyOf, repeaterOn } from './logic';
  import { CLICK_SECONDS, clickPulse, CONTINENTE_MOTION as M, copiesOf, lightTrip, requestsOf, RING, strandKeyframes, wavesOf } from './motion';
  import type { ContinenteStats } from './stats';
  import { CONTINENTE_COLORS as C, continenteTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: ContinenteStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(repeaterOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const { fiber: F, latency: LT, chart: G, facts: T, traffic: TR } = L;

  // ---- the map
  const online = $derived(CITIES.slice(0, stats.cities).map((city, i) => ({ city, i, x: CITY_AT[i][0], y: CITY_AT[i][1] })));
  const regions = $derived(openRegions(stats.cities, stats.regions));
  /** Cities whose name is written, with the side it goes on. */
  const LABELS: Record<string, 'l' | 'r'> = {
    'São Paulo': 'r', 'Porto Alegre': 'r', 'Buenos Aires': 'r', Fortaleza: 'r', Santiago: 'l', Lima: 'l', Bogotá: 'r', Manaus: 'r', Brasília: 'r', Caracas: 'r', 'Santa Cruz': 'r', 'Punta Arenas': 'r',
  };
  const requests = $derived(
    requestsOf(stats.reach, stats.cdnHit).map((request, i) => ({
      ...request,
      at: CITY_AT[request.city],
      frames: lightTrip(request.path.map((index) => CITY_AT[index])),
      delay: -request.seconds * ((i * 0.37) % 1),
    })),
  );
  const copies = $derived(copiesOf(regions, stats.consistency).map((copy) => ({ ...copy, frames: lightTrip([CITY_AT[copy.from], CITY_AT[copy.to]]) })));

  // ---- the strand: repeaters and one pulse per color of light
  const waves = $derived(wavesOf(stats.backbone));
  const waveY = (i: number) => F.y + F.height / 2 + (i - (waves - 1) / 2) * 4.6;
  const repeaters = [0.25, 0.5, 0.75].map((share) => F.x + F.width * share);

  // ---- where the latency comes from
  const parts = $derived([
    { key: 'server', ms: stats.parts.server, fill: theme.ink },
    { key: 'files', ms: stats.parts.files, fill: C.amber },
    { key: 'region', ms: stats.parts.region, fill: C.red },
    { key: 'copies', ms: stats.parts.copies, fill: C.sea },
  ] as const);
  const partAt = $derived.by(() => {
    let x = LT.x;
    return parts.map((part) => {
      const width = (part.ms / stats.latencyMs) * LT.width;
      const at = { x, width };
      x += width;
      return at;
    });
  });

  // ---- latency × regions: one line per consistency, as far as the network goes
  const counts = $derived(BAL.regions.counts.filter((n) => openRegions(stats.cities, n).length === n));
  const lines = $derived(
    [0, 1, 2].map((consistency) =>
      counts.map((regions) => ({ regions, ms: latencyOf({ cities: stats.cities, regions, cdnHit: stats.cdnHit, consistency }).latencyMs })),
    ),
  );
  const maxMs = $derived(Math.max(10, ...lines.flat().map((point) => point.ms)) * 1.08);
  const gx = (n: number) => G.x + ((n - 1) / 11) * G.width;
  const gy = (ms: number) => G.y + G.height - (ms / maxMs) * G.height;
  const ticks = $derived([0, 0.5, 1].map((share) => Math.round((maxMs / 1.08) * share)));
  const lineColor = [C.sea, C.amber, C.red];

  // ---- the traffic
  const load = $derived(stats.trafficTbps / stats.backboneTbps);
</script>

<svg
  class="atlas"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.continente.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <!-- the map: the sea around the coast, the land, the fiber, the cities -->
  <g class="aparece">
    <path d={COAST} fill="none" stroke={C.sea} stroke-opacity="0.12" stroke-width="22" stroke-linejoin="round" />
    <path d={COAST} fill="none" stroke={C.sea} stroke-opacity="0.18" stroke-width="10" stroke-linejoin="round" />
    <path d={COAST} fill={C.land} stroke={theme.ink} stroke-width="1.4" stroke-linejoin="round" />
    {#each online as place (place.i)}
      {#if PARENT[place.i] >= 0}
        {@const to = CITY_AT[PARENT[place.i]]}
        <line class="aparece" x1={place.x} y1={place.y} x2={to[0]} y2={to[1]} stroke={C.red} stroke-width="1.6" stroke-opacity="0.75" />
      {/if}
    {/each}
    {#each copies as copy (copy.to)}
      <line
        x1={CITY_AT[copy.from][0]}
        y1={CITY_AT[copy.from][1]}
        x2={CITY_AT[copy.to][0]}
        y2={CITY_AT[copy.to][1]}
        stroke={C.sea}
        stroke-width={copy.waited ? 1.4 : 0.8}
        stroke-dasharray={copy.waited ? '5 4' : '2 5'}
      />
    {/each}
    {#each online as place (place.i)}
      {@const region = regions.includes(place.i)}
      {#if region}
        <rect class="aparece" x={place.x - 6} y={place.y - 6} width="12" height="12" fill={C.sea} stroke={theme.paperLight} stroke-width="1.5" />
      {:else}
        <circle class="aparece" cx={place.x} cy={place.y} r="3.2" fill={theme.ink} />
      {/if}
      {#if LABELS[place.city.name]}
        <text
          x={place.x + (LABELS[place.city.name] === 'l' ? -10 : 10)}
          y={place.y + 4}
          text-anchor={LABELS[place.city.name] === 'l' ? 'end' : 'start'}
          font-size="9"
          fill={theme.ink}
          stroke={LABELS[place.city.name] === 'l' ? theme.paper : C.land}
          stroke-width="2.5"
          paint-order="stroke">{place.city.name}</text
        >
      {/if}
    {/each}
    {#if animate}
      {#each requests as request (request.city)}
        {#if request.local}
          <g transform="translate({request.at[0]} {request.at[1]})">
            <circle class="anel" r="13" fill="none" stroke={C.amber} stroke-width="2.2" {@attach loopAnimation(RING, { duration: M.ringSeconds, delay: request.delay })} />
          </g>
        {:else}
          <circle class="luz" r="3.6" fill={C.red} stroke={theme.paperLight} stroke-width="1.2" {@attach loopAnimation(request.frames, { duration: request.seconds, delay: request.delay })} />
        {/if}
      {/each}
      {#each copies as copy (copy.to)}
        <rect
          class="copia"
          x="-3"
          y="-3"
          width="6"
          height="6"
          fill={copy.waited ? C.sea : theme.paperLight}
          stroke={C.sea}
          {@attach loopAnimation(copy.frames, { duration: copy.seconds })}
        />
      {/each}
    {/if}
  </g>

  <!-- the strand of fiber: the click target before the first repeater -->
  <g class="aparece">
    <text x={F.x} y={F.y - 8} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.continente.fiberTitle}</text>
    <rect x={F.x} y={F.y} width={F.width} height={F.height} rx={F.height / 2} fill={theme.paperLight} stroke={theme.ink} stroke-width="1.5" />
    <rect x={F.x + 8} y={F.y + 10} width={F.width - 16} height={F.height - 20} rx={(F.height - 20) / 2} fill="none" stroke={theme.dashed} />
    {#each { length: waves }, i (i)}
      <line x1={F.x + 24} y1={waveY(i)} x2={F.x + F.width - 24} y2={waveY(i)} stroke={C.waves[i]} stroke-opacity="0.35" stroke-width="1.4" />
    {/each}
    {#if animate}
      {#each { length: waves }, i (i)}
        <g transform="translate({F.x + 24} 0)">
          <rect
            class="pulso"
            x="-6"
            y={waveY(i) - 1.8}
            width="14"
            height="3.6"
            rx="1.8"
            fill={C.waves[i]}
            {@attach loopAnimation(strandKeyframes(F.width - 56), { duration: M.strandSeconds, delay: -i * 0.29 })}
          />
        </g>
      {/each}
    {/if}
    {#each repeaters as x (x)}
      <path d="M{x - 7} {F.y + F.height / 2 - 11} L{x + 9} {F.y + F.height / 2} L{x - 7} {F.y + F.height / 2 + 11} Z" fill={running ? theme.ink : 'none'} fill-opacity="0.9" stroke={theme.ink} stroke-dasharray={running ? undefined : '3 3'} />
    {/each}
    {#key clicks}
      {#if clicks > 0}
        <g transform="translate({F.x + 24} 0)">
          <circle class="pisca" cy={F.y + F.height / 2} r="6" fill={C.red} stroke={theme.paperLight} stroke-width="2" {@attach playOnce(clickPulse(F.width - 48), { duration: CLICK_SECONDS, enabled: !reduceMotion })} />
        </g>
      {/if}
    {/key}
    {#if running}
      <text x={F.x + F.width + 18} y={F.y + F.height / 2 + 4} font-size="12" fill={theme.ink}>{t.continente.waves(waves, formatTbps(stats.backboneTbps))}</text>
    {/if}
  </g>

  <!-- where the latency comes from -->
  <g class="aparece">
    <text x={LT.x} y={LT.y - 10} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.continente.latencyTitle}</text>
    <text x={LT.x + LT.width} y={LT.y - 10} text-anchor="end" font-size="12" fill={theme.ink}>{t.continente.average(formatMs(stats.latencyMs))}</text>
    {#each parts as part, i (part.key)}
      <rect x={partAt[i].x} y={LT.y} width={Math.max(0, partAt[i].width)} height={LT.height} fill={part.fill} />
      <rect x={LT.x + (i % 2) * 330} y={LT.y + 26 + Math.floor(i / 2) * 20} width="10" height="10" fill={part.fill} />
      <text x={LT.x + 16 + (i % 2) * 330} y={LT.y + 35 + Math.floor(i / 2) * 20} font-size="11" fill={theme.ink}>{t.continente.parts[part.key]}: {formatMs(part.ms)}</text>
    {/each}
    <rect x={LT.x} y={LT.y} width={LT.width} height={LT.height} fill="none" stroke={theme.ink} />
  </g>

  <!-- latency × regions -->
  <g class="aparece">
    <text x={LT.x} y={G.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.continente.chartTitle}</text>
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.5" />
    {#each ticks as ms (ms)}
      <line x1={G.x - 5} y1={gy(ms)} x2={G.x} y2={gy(ms)} stroke={theme.ink} />
      <text x={G.x - 9} y={gy(ms) + 4} text-anchor="end" font-size="10" fill={theme.textMuted}>{ms}</text>
    {/each}
    {#each BAL.regions.counts as n (n)}
      <line x1={gx(n)} y1={G.y + G.height} x2={gx(n)} y2={G.y + G.height + 5} stroke={theme.ink} />
      <text x={gx(n)} y={G.y + G.height + 18} text-anchor="middle" font-size="10" fill={theme.textMuted}>{n}</text>
    {/each}
    <text x={G.x + G.width / 2} y={G.y + G.height + 36} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.continente.chartAxis}</text>
    {#each lines as line, consistency (consistency)}
      {@const now = consistency === stats.consistency}
      <polyline
        points={line.map((point) => `${gx(point.regions).toFixed(1)},${gy(point.ms).toFixed(1)}`).join(' ')}
        fill="none"
        stroke={lineColor[consistency]}
        stroke-width={now ? 2.6 : 1.2}
        stroke-dasharray={now ? undefined : '3 4'}
      />
      {#each line as point (point.regions)}
        <circle cx={gx(point.regions)} cy={gy(point.ms)} r={now ? 2.6 : 1.6} fill={lineColor[consistency]} />
      {/each}
    {/each}
    {#each t.continente.consistencyShort as name, i (name)}
      <line x1={G.x + G.width - 118} y1={G.y + 4 + i * 15} x2={G.x + G.width - 102} y2={G.y + 4 + i * 15} stroke={lineColor[i]} stroke-width="2.4" stroke-dasharray={i === stats.consistency ? undefined : '3 3'} />
      <text x={G.x + G.width - 96} y={G.y + 8 + i * 15} font-size="9.5" fill={lineColor[i]}>{name}</text>
    {/each}
    <circle class="agora" cx={gx(stats.regions)} cy={gy(stats.latencyMs)} r="7" fill="none" stroke={theme.inkStrong} stroke-width="2" />
  </g>

  <!-- the network in numbers -->
  <g class="aparece" font-size="12" fill={theme.ink}>
    <text x={T.x} y={T.y}>{t.continente.cities(formatCount(stats.cities))}</text>
    <text x={T.x} y={T.y + 20} font-size="10.5" fill={theme.textMuted}>{t.continente.pairs(formatCount(stats.pairs))}</text>
    <text x={T.x} y={T.y + 50}>{t.continente.regions(stats.regions)}</text>
    <text x={T.x} y={T.y + 70} font-size="10.5" fill={theme.textMuted}>{t.continente.cdn(formatPercent(stats.cdnHit))}</text>
    <text x={T.x} y={T.y + 100} font-size="10.5" fill={theme.textMuted}>{t.continente.writes}</text>
    <text x={T.x} y={T.y + 118} font-size="10.5" fill={lineColor[stats.consistency]}>{t.continente.consistencyNames[stats.consistency]}</text>
    {#if stats.apps > 0}
      <text x={T.x} y={T.y + 148} font-size="10.5" fill={theme.textMuted}>{t.continente.newest}</text>
      <text x={T.x} y={T.y + 166}>{appName(stats.apps)}</text>
    {/if}
  </g>

  <!-- the traffic against the backbone -->
  <g class="aparece">
    <text x={TR.x} y={TR.y - 10} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.continente.trafficTitle}</text>
    <text x={TR.x + TR.width} y={TR.y - 10} text-anchor="end" font-size="11" fill={stats.served < 1 ? C.red : theme.ink}>
      {stats.served < 1 ? t.continente.jammed(formatPercent(stats.served)) : t.continente.flowing}
    </text>
    <rect x={TR.x} y={TR.y} width={TR.width} height={TR.height} fill="none" stroke={theme.ink} stroke-opacity="0.7" />
    <rect class="barra" x={TR.x + 1} y={TR.y + 1} width={(TR.width - 2) * Math.min(1, load)} height={TR.height - 2} fill={load > 1 ? C.red : C.sea} />
    <text x={TR.x} y={TR.y + 30} font-size="11" fill={theme.ink}>{t.continente.traffic(formatTbps(stats.trafficTbps), formatTbps(stats.backboneTbps))}</text>
  </g>

  <g class="aparece" font-family="Caveat, cursive" font-weight="500" font-size="23" fill={theme.ink}>
    <text x={TR.x} y={TR.y + 64}>{t.continente.note[0]}</text>
    <text x={TR.x} y={TR.y + 88}>{t.continente.note[1]}</text>
  </g>

  <!-- compass -->
  <g class="aparece" transform="translate(1092 588)" stroke={theme.ink} stroke-width="1.2">
    <circle r="15" fill="none" stroke-opacity="0.6" />
    <path d="M0 -20 L4 0 L0 20 L-4 0 Z" fill={theme.ink} /><path d="M-20 0 L0 -4 L20 0 L0 4 Z" fill={theme.paperLight} />
  </g>
</svg>

<style>
  .atlas {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  .pisca {
    opacity: 0;
  }
  .anel {
    transform-origin: 0 0;
    opacity: 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
