<!--
  Era 11 drawing: an old celestial chart, seen from above the north pole.

  - The Earth turns once every 24 s under the light of the Sun (from the
    right). Low satellites run, geostationary ones stay over the same place,
    the Moon crawls: Kepler's third law.
  - Rockets leave for the destination of now on half an ellipse and meet
    their target there.
  - Top right, the launch pad (the click target before the first rocket:
    "tu és o foguete"). With reuse the booster comes back to land.
  - What the rocket is made of, what arrives by Δv (one line per propellant)
    and a memory word: radiation flips bits, the code turns them back.
  - With reduced motion everything stands still, spread along the orbits.
-->
<script lang="ts">
  import { formatDecimal } from '../../core/format';
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { slotKeyframes } from '../shared-motion';
  import { ORBITA_BALANCE as BAL } from './balance';
  import { formatLaunches, formatShare, formatTonnes } from './describe';
  import { chartX, chartY, ORBITA_LAYOUT as L } from './layout';
  import { padOn, payloadShareOf } from './logic';
  import {
    bitsOf, CLICK_LIFTOFF, CLICK_SECONDS, FLAME, LANDING, LIFTOFF, lowSatellites, ORBITA_MOTION as MO, periodAt, rocketsOnTheWay, transferKeyframes, TURN,
  } from './motion';
  import type { OrbitaStats } from './stats';
  import { ORBITA_COLORS as C, orbitaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: OrbitaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(padOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const { sky: S, pad: P, made: M, chart: G, word: W, facts: T } = L;

  // ---- the sky: what turns on each orbit, and which ones have a rocket coming
  const bodies = $derived.by(() => {
    if (!running) return [{ key: 'moon', orbit: 2, phase: 38, rockets: 0 }];
    const coming = rocketsOnTheWay(stats.line);
    const low = lowSatellites(stats.line);
    return [
      ...Array.from({ length: low }, (_, i) => ({ key: `low${i}`, orbit: 0, phase: (i * 360) / low, rockets: stats.destination === 0 && i < coming ? 1 : 0 })),
      ...Array.from({ length: stats.destination >= 1 ? 3 : 0 }, (_, i) => ({ key: `geo${i}`, orbit: 1, phase: 30 + i * 120, rockets: stats.destination === 1 && i < coming ? 1 : 0 })),
      { key: 'moon', orbit: 2, phase: 38, rockets: stats.destination === 2 ? coming : 0 },
    ];
  });
  const trip = $derived(transferKeyframes(stats.destination));
  const tripSeconds = $derived(MO.tripSeconds[stats.destination]);
  /** Stars by a fixed rule, a few of them joined into constellations. */
  const STARS = Array.from({ length: 46 }, (_, i) => {
    const angle = i * 2.39996;
    const r = 82 + ((i * 53) % 186);
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r, r: 0.6 + ((i * 7) % 5) * 0.22 };
  });
  const CONSTELLATIONS = ['M-196 -92 L-172 -118 L-141 -112 L-118 -142 L-92 -136', 'M96 128 L118 104 L146 112 L152 144 L122 152 Z', 'M-150 96 L-128 122 L-134 152 M-128 122 L-98 118', 'M128 -146 L150 -120 L182 -116 M150 -120 L146 -92'];

  // ---- the pad: a rocket with its stages, taller as it grows
  const height = $derived(62 + Math.min(1, stats.rocket / 16) * 44);
  const sections = $derived(Array.from({ length: stats.stages }, (_, i) => (i + 1) / stats.stages));

  // ---- what the rocket is made of
  const parts = $derived([
    { key: 'propellant', share: stats.propellantShare, fill: C.cyan, text: t.orbita.propellantShare(formatShare(stats.propellantShare)), x: 0 },
    { key: 'structure', share: stats.structureShare, fill: theme.disabled, text: t.orbita.structureShare(formatShare(stats.structureShare)), x: 142 },
    { key: 'payload', share: stats.payloadShare, fill: C.gold, text: t.orbita.payloadShare(formatShare(stats.payloadShare)), x: 352 },
  ] as const);
  const partX = (i: number) => M.x + parts.slice(0, i).reduce((sum, part) => sum + part.share, 0) * M.width;

  // ---- the chart
  const SPEEDS = Array.from({ length: 49 }, (_, i) => G.from + ((G.to - G.from) * i) / 48);
  const curves = $derived(
    BAL.propellant.exhaust.map((exhaust) =>
      SPEEDS.map((deltaV) => ({ deltaV, share: payloadShareOf(deltaV, exhaust, stats.stages) }))
        .filter(({ share }) => share >= 0.001)
        .map(({ deltaV, share }) => `${chartX(deltaV).toFixed(1)},${chartY(share).toFixed(1)}`)
        .join(' '),
    ),
  );

  // ---- the memory word
  const bits = $derived(bitsOf(BAL.destinations.radiation[stats.destination], BAL.ecc.left[stats.ecc]));
  const bitX = (i: number) => W.x + (i % W.columns) * (W.cell + W.gap) + (i % W.columns === W.columns - 1 ? 5 : 0);
  const bitY = (i: number) => W.y + Math.floor(i / W.columns) * (W.cell + W.gap);
  const kilos = $derived(stats.payloadShare > 0 ? formatDecimal(1 / stats.payloadShare, 0) : '∞');
</script>

{#snippet rocket(tall: number)}
  <!-- the origin is the middle of its base -->
  <path d="M-9 0 V{-tall + 20} C-9 {-tall + 8} -4 {-tall + 2} 0 {-tall} C4 {-tall + 2} 9 {-tall + 8} 9 {-tall + 20} V0 Z" fill={theme.ink} />
  <path d="M-9 {-tall + 20} C-9 {-tall + 8} -4 {-tall + 2} 0 {-tall} C4 {-tall + 2} 9 {-tall + 8} 9 {-tall + 20} Z" fill={C.gold} />
  {#each sections.slice(0, -1) as at (at)}
    <line x1="-9" y1={-(tall - 20) * at} x2="9" y2={-(tall - 20) * at} stroke={theme.paper} stroke-width="1.6" />
  {/each}
  <path d="M-9 -14 L-15 0 H-9 M9 -14 L15 0 H9" fill={theme.disabled} />
{/snippet}

{#snippet booster()}
  <rect x="-9" y={-(height - 20) / stats.stages} width="18" height={(height - 20) / stats.stages} fill={theme.ink} />
  <path d="M-9 -10 L-17 0 M9 -10 L17 0" stroke={theme.ink} stroke-width="2.4" />
{/snippet}

<svg
  class="ceu"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.orbita.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <defs>
    <clipPath id="orbita-terra"><circle r={S.earth} /></clipPath>
    <clipPath id="orbita-plataforma"><rect x={P.x} y={P.y} width={P.width} height={P.height} /></clipPath>
  </defs>

  <!-- the celestial chart -->
  <g class="aparece" transform="translate({S.x} {S.y})">
    <circle r={S.outer} fill="none" stroke={C.gold} stroke-width="1.6" />
    <circle r={S.outer - 18} fill="none" stroke={C.gold} stroke-width="0.7" />
    {#each { length: 72 }, i (i)}
      <line x1="0" y1={-(S.outer - 18)} x2="0" y2={-(S.outer - (i % 3 === 0 ? 8 : 13))} stroke={C.gold} stroke-width="0.8" transform="rotate({i * 5})" />
    {/each}
    {#each { length: 12 }, i (i)}
      <line x1="0" y1="-34" x2="0" y2={-(S.outer - 18)} stroke={theme.dashed} stroke-width="0.5" transform="rotate({i * 30})" />
    {/each}
    {#each STARS as star, i (i)}
      <circle cx={star.x.toFixed(1)} cy={star.y.toFixed(1)} r={star.r} fill={theme.ink} fill-opacity="0.75" />
    {/each}
    {#each CONSTELLATIONS as path (path)}
      <path d={path} fill="none" stroke={theme.disabled} stroke-width="0.9" />
      {#each path.match(/-?\d+ -?\d+/g) ?? [] as point, i (i)}
        <circle cx={point.split(' ')[0]} cy={point.split(' ')[1]} r="2" fill={theme.ink} />
      {/each}
    {/each}

    <!-- the radiation belt -->
    <circle r="98" fill="none" stroke={C.coral} stroke-opacity="0.1" stroke-width="38" />
    {#each S.orbits as r, i (r)}
      <circle {r} fill="none" stroke={running && i === stats.destination ? C.gold : theme.disabled} stroke-width={running && i === stats.destination ? 1.8 : 1} stroke-dasharray={i === 2 ? '2 5' : '5 4'} />
      <text y={-r - 6} text-anchor="middle" font-size="10" fill={running && i === stats.destination ? C.gold : theme.textMuted} paint-order="stroke" stroke={theme.paper} stroke-width="4">{t.orbita.orbits[i]}</text>
    {/each}
    <text y="102" text-anchor="middle" font-size="9.5" fill={C.coral} paint-order="stroke" stroke={theme.paper} stroke-width="3">{t.orbita.belt}</text>

    <!-- the Earth, the Sun to the right -->
    <circle r={S.earth} fill={C.earth} />
    <g clip-path="url(#orbita-terra)">
      <g class="gira" {@attach loopAnimation(TURN, { duration: MO.daySeconds, enabled: animate })}>
        <path d="M4 -4 C14 -12 24 -8 27 2 C26 12 14 14 8 8 Z M-6 6 C-14 6 -20 12 -15 22 C-8 27 -2 18 -6 6 Z M-8 -8 C-12 -16 -22 -14 -22 -6 C-18 0 -12 -2 -8 -8 Z M2 14 C8 14 10 20 6 25 C0 26 0 18 2 14 Z" fill={C.land} />
        <circle r="4.5" fill={theme.ink} fill-opacity="0.9" />
      </g>
      <path d="M0 {-S.earth} A{S.earth} {S.earth} 0 0 0 0 {S.earth} Z" fill="#05030F" fill-opacity="0.6" />
    </g>

    <!-- satellites, the Moon and the rockets on their way to them -->
    {#each bodies as body (body.key)}
      {@const r = S.orbits[body.orbit]}
      <g transform="rotate({-body.phase})">
        <g class="gira" {@attach loopAnimation(TURN, { duration: periodAt(r), enabled: animate })}>
          {#if body.orbit === 2}
            <circle cx={r} cy="0" r="13" fill={C.moon} />
            <circle cx={r - 4} cy="-4" r="3" fill={theme.disabled} />
            <circle cx={r + 5} cy="3" r="2.2" fill={theme.disabled} />
            {#if running && stats.destination === 2}
              <circle cx={r - 9} cy="4" r="2" fill={C.gold} />
              <circle cx={r - 6} cy="7.5" r="1.6" fill={C.gold} />
            {/if}
          {:else}
            <rect x={r - 2.4} y="-2.4" width="4.8" height="4.8" fill={theme.ink} />
            <path d="M{r} -8 V-3 M{r} 3 V8" stroke={C.cyan} stroke-width="3" />
          {/if}
          {#each { length: body.rockets }, i (i)}
            <g
              class="foguete"
              style:transform={animate ? undefined : String(trip[10].transform)}
              {@attach loopAnimation(trip, { duration: tripSeconds, delay: -((i + body.phase / 360) * tripSeconds) / Math.max(1, body.rockets), enabled: animate })}
            >
              <circle r="6" fill={C.gold} fill-opacity="0.25" />
              <circle r="2.8" fill={C.gold} />
            </g>
          {/each}
        </g>
      </g>
    {/each}
    <text x="0" y={S.outer + 18} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.orbita.notToScale}</text>
  </g>

  <!-- the launch pad: the click target before the first rocket -->
  <g class="aparece">
    <rect x={P.x} y={P.y} width={P.width} height={P.height} fill={theme.track} stroke={theme.ink} stroke-width="1.5" />
    <g clip-path="url(#orbita-plataforma)">
      <g stroke={theme.disabled} fill="none">
        <path d="M{P.x + 22} {P.y + 138} V{P.y + 22} M{P.x + 34} {P.y + 138} V{P.y + 22} M{P.x + 34} {P.y + 60} H{P.x + 50}" stroke-width="1.6" />
        {#each { length: 7 }, i (i)}
          <path d="M{P.x + 22} {P.y + 26 + i * 16} L{P.x + 34} {P.y + 42 + i * 16} M{P.x + 34} {P.y + 26 + i * 16} L{P.x + 22} {P.y + 42 + i * 16}" />
        {/each}
      </g>
      <rect x={P.x} y={P.y + 138} width={P.width} height="20" fill={theme.dashed} />
      <g transform="translate({P.x + 66} {P.y + 138})">
        <g class="sobe" {@attach loopAnimation(LIFTOFF, { duration: MO.padSeconds, enabled: animate })}>
          {@render rocket(height)}
          {#if animate}
            <path class="chama" d="M-7 0 L0 26 L7 0 Z" fill={C.coral} {@attach loopAnimation(FLAME, { duration: 0.22 })} />
          {/if}
        </g>
        {#if animate && stats.reuse > 0}
          <g class="desce" {@attach loopAnimation(LANDING, { duration: MO.padSeconds })}>
            {@render booster()}
            <path class="chama" d="M-5 0 L0 16 L5 0 Z" fill={C.coral} {@attach loopAnimation(FLAME, { duration: 0.18 })} />
          </g>
        {/if}
        {#key clicks}
          {#if clicks > 0 && !running}
            <g class="pisca" {@attach playOnce(CLICK_LIFTOFF, { duration: CLICK_SECONDS, enabled: !reduceMotion })}>
              {@render rocket(height)}
              <path d="M-7 0 L0 26 L7 0 Z" fill={C.coral} />
            </g>
          {:else if clicks > 0}
            <g transform="translate(34 0)">
              <g class="pisca" {@attach playOnce(CLICK_LIFTOFF, { duration: CLICK_SECONDS, enabled: !reduceMotion })}>
                <g transform="scale(0.6)">{@render rocket(height)}</g>
                <path d="M-4 0 L0 16 L4 0 Z" fill={C.coral} />
              </g>
            </g>
          {/if}
        {/key}
      </g>
    </g>
  </g>
  {#if running}
    <g class="aparece" font-size="11.5" fill={theme.ink}>
      <text x={P.x + P.width + 20} y={P.y + 14}>{t.orbita.rocketMass(formatTonnes(stats.rocketTonnes))}</text>
      <text x={P.x + P.width + 20} y={P.y + 36}>{t.orbita.stages(stats.stages)}</text>
      <text x={P.x + P.width + 20} y={P.y + 58}>{t.orbita.propellants[stats.propellant]}</text>
      <text x={P.x + P.width + 20} y={P.y + 74} font-size="10.5" fill={C.cyan}>{t.orbita.exhaust(formatDecimal(stats.exhaust, 1))}</text>
      <text x={P.x + P.width + 20} y={P.y + 100}>{t.orbita.flights(stats.flights)}</text>
      <text x={P.x + P.width + 20} y={P.y + 122} font-size="10.5" fill={theme.textMuted}>{formatLaunches(stats.launchesPerSecond)}</text>
    </g>
  {/if}

  <!-- what the rocket is made of -->
  <g class="aparece">
    <text x={M.x} y={M.y - 11} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.orbita.madeTitle}</text>
    {#each parts as part, i (part.key)}
      <rect class="barra" x={partX(i)} y={M.y} width={Math.max(part.key === 'payload' && part.share > 0 ? 2 : 0, part.share * M.width)} height={M.height} fill={part.fill} />
      <rect x={M.x + part.x} y={M.y + 27} width="9" height="9" fill={part.fill} />
      <text x={M.x + part.x + 14} y={M.y + 35} font-size="10" fill={theme.ink}>{part.text}</text>
    {/each}
  </g>

  <!-- what arrives, by Δv -->
  <g class="aparece">
    <text x={M.x} y={G.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.orbita.chartTitle}</text>
    {#each BAL.destinations.deltaV as deltaV, i (deltaV)}
      <line x1={chartX(deltaV)} y1={G.y} x2={chartX(deltaV)} y2={G.y + G.height} stroke={i === stats.destination ? C.gold : theme.dashed} stroke-dasharray="3 4" />
    {/each}
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.5" />
    {#each curves as points, i (i)}
      <polyline {points} fill="none" stroke={i === stats.propellant ? C.gold : theme.textMuted} stroke-width={i === stats.propellant ? 2.6 : 1} />
    {/each}
    {#each ['100%', '10%', '1%', '0,1%'] as label, i (label)}
      <line x1={G.x - 4} y1={G.y + (i * G.height) / 3} x2={G.x} y2={G.y + (i * G.height) / 3} stroke={theme.ink} />
      <text x={G.x - 7} y={G.y + (i * G.height) / 3 + 3.5} text-anchor="end" font-size="9.5" fill={theme.textMuted}>{label}</text>
    {/each}
    {#each [8, 10, 12, 14, 16] as deltaV (deltaV)}
      <line x1={chartX(deltaV)} y1={G.y + G.height} x2={chartX(deltaV)} y2={G.y + G.height + 5} stroke={theme.ink} />
      <text x={chartX(deltaV)} y={G.y + G.height + 18} text-anchor="middle" font-size="10" fill={theme.textMuted}>{deltaV}{deltaV === 16 ? ` ${t.orbita.chartAxis}` : ''}</text>
    {/each}
    <circle class="marca" cx={chartX(stats.deltaV)} cy={chartY(stats.payloadShare)} r="6" fill={theme.paper} stroke={C.gold} stroke-width="3" />
  </g>

  <!-- a memory word under radiation -->
  <g class="aparece">
    <text x={W.x} y={W.y - 16} font-size="11" letter-spacing="0.6" fill={theme.textMuted}>{t.orbita.wordTitle}</text>
    {#each bits as bit, i (i)}
      {@const code = i % W.columns === W.columns - 1}
      <rect x={bitX(i)} y={bitY(i)} width={W.cell} height={W.cell} fill={code && stats.ecc === 0 ? 'none' : code ? C.cyan : theme.dashed} fill-opacity={code ? 0.7 : 1} stroke={theme.dashed} stroke-dasharray={code && stats.ecc === 0 ? '2 2' : undefined} />
      {#if running && bit.flips.some(Boolean)}
        <rect
          class="bit"
          x={bitX(i)}
          y={bitY(i)}
          width={W.cell}
          height={W.cell}
          fill={bit.corrected ? C.green : C.coral}
          style:opacity={animate ? undefined : bit.flips[0] ? 1 : 0}
          {@attach loopAnimation(slotKeyframes(bit.flips), { duration: MO.word.seconds, enabled: animate })}
        />
      {/if}
    {/each}
    <text x={W.x} y={W.y + 142} font-size="10" fill={theme.ink}>{t.orbita.codes[stats.ecc]}</text>
    <text x={W.x} y={W.y + 160} font-size="10" fill={C.coral}>{t.orbita.lost(formatShare(stats.bitsLost))}</text>
  </g>

  <!-- in numbers -->
  <g class="aparece" fill={theme.ink}>
    <text x={T.x} y={T.y} font-size="12">{running ? t.orbita.destination(t.orbita.places[stats.destination]) : t.orbita.noPad}</text>
    <text x={T.x} y={T.y + 22} font-size="12">{t.orbita.payload(formatTonnes(stats.payloadTonnes))}</text>
    <g font-family="Caveat, cursive" font-weight="500" font-size="22">
      <text x={T.x + 304} y={T.y + 2}>{t.orbita.note(kilos)[0]}</text>
      <text x={T.x + 304} y={T.y + 25}>{t.orbita.note(kilos)[1]}</text>
    </g>
  </g>
</svg>

<style>
  .ceu {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  .pisca {
    opacity: 0;
  }
  .chama {
    transform-origin: 0 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
