<!--
  Era 0 drawing: the production line in charcoal on a field notebook page
  (docs/design/referencias/estetica-ato-1.png).

  - Five stations in a row, each in a sketched frame, joined by a conveyor.
  - Before the conveyor ("tu és a pá") only the sand pile is drawn; the rest
    is dashed. Buying the conveyor draws the whole line in.
  - The slowest station (the bottleneck) is marked by hand, with a pile of
    material waiting in front of it.
  - The lens, top right, shows the wafer: its diameter and purity.
  - Motion (stage 4): material rides the conveyor at the line's pace and
    changes on the way (sand, raw silicon, polysilicon); the arc flickers,
    the rods glow, the ingot is pulled, the saw wires run. Each click throws
    sand onto the belt. Nothing moves with reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatMass } from '../../core/format';
  import { t } from '../../i18n';
  import { STATIONS, type Station } from './balance';
  import { formatPurity } from './describe';
  import { MATERIA_LAYOUT as L } from './layout';
  import { lineRunning, MATERIA } from './logic';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import {
    ARC_FLICKER,
    beltSeconds,
    grainKeyframes,
    INGOT_PULL,
    MATERIA_MOTION,
    PIECE_COLORS,
    pieceKeyframes,
    pileGrains,
    ROD_GLOW,
    SHOVEL_DIG,
    WIRE_RUN,
  } from './motion';
  import type { MateriaStats } from './stats';
  import { MATERIA_COLORS as C, materiaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: MateriaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(lineRunning(gameState));
  const level = (station: Station) => gameState.levels[MATERIA.station(station)] ?? 0;

  /** Wafer radius in the lens: 100 mm → 18, 450 mm → 50. */
  const waferRadius = $derived(18 + (32 * (stats.waferMm - 100)) / 350);

  const { frame, belt, lens } = L;
  // Each station's frame (fixed layout).
  const ext = L.stations.extracao;
  const fur = L.stations.forno;
  const pur = L.stations.purificacao;
  const cri = L.stations.cristal;
  const fat = L.stations.fatiamento;
  const FW = frame.width;
  const FH = frame.height;
  // ---- motion
  const animate = $derived(running && !reduceMotion);
  const beltTime = $derived(beltSeconds(stats.production.toNumber()));
  const PIECES = Array.from({ length: MATERIA_MOTION.pieces }, (_, i) => i);
  const PIECE_FRAMES = pieceKeyframes(
    belt.fromX + 10,
    belt.toX - 10,
    Object.fromEntries(STATIONS.map((s) => [s, L.stations[s].cx])) as Record<Station, number>,
  );

  /** Material waiting in front of the bottleneck, as a small mound of grains. */
  const pile = $derived.by(() => {
    const count = pileGrains(stats.capacities, stats.bottleneck);
    const right = L.stations[stats.bottleneck].x + 6;
    const grains: { x: number; y: number }[] = [];
    const perRow = [5, 4, 3];
    let left = count;
    for (let row = 0; row < perRow.length && left > 0; row++) {
      const n = Math.min(perRow[row], left);
      for (let i = 0; i < n; i++) grains.push({ x: right - 4.5 * row - 9 * i, y: belt.y - 5 - 8 * row });
      left -= n;
    }
    return grains;
  });
  /** What waits there: sand before the furnace, raw silicon before the purification, then polysilicon. */
  const pileColor = $derived(
    [PIECE_COLORS.sand, PIECE_COLORS.sand, PIECE_COLORS.raw, PIECE_COLORS.poly, PIECE_COLORS.poly][STATIONS.indexOf(stats.bottleneck)],
  );

  // ---- clicks on the sand: the shovel digs and throws a few grains onto the belt
  const CLICK_SECONDS = 0.7;
  const GRAINS = [grainKeyframes(26, 34, 104), grainKeyframes(40, 46, 104), grainKeyframes(56, 28, 104)];
  let shovel: SVGGElement | undefined = $state();
  let pulses: number[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      pulses = [...untrack(() => pulses).slice(-4), count];
      setTimeout(() => (pulses = pulses.filter((p) => p !== count)), CLICK_SECONDS * 1000 + 100);
      untrack(() => shovel)?.animate?.(SHOVEL_DIG, { duration: 320 });
    }
    lastClicks = count;
  });

  /** Rollers under the belt, evenly spaced. */
  const ROLLERS = Array.from({ length: 13 }, (_, i) => belt.fromX + 20 + (i * (belt.toX - belt.fromX - 40)) / 12);
  /** Stations drawn in: each line measures 1, so the draw-in covers it whole. Dashed ones keep their real length. */
  const pl = $derived(running ? 1 : undefined);
</script>

<svg
  class="linha"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.materia.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
>
  <defs>
    <!-- Charcoal: a grainier, shakier line than the processor's pencil. -->
    <filter id="carvao" x="-4%" y="-4%" width="108%" height="108%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="grain" />
      <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <clipPath id="lente"><circle cx={lens.cx} cy={lens.cy} r={lens.r} /></clipPath>
  </defs>

  <!-- station labels -->
  <g class="aparece" font-family="Martian Mono, monospace" font-size="10" letter-spacing="1.2" fill={theme.textMuted}>
    {#each STATIONS as station (station)}
      <text x={L.stations[station].x} y={frame.y - 12}>{t.materia.stations[station]}</text>
    {/each}
  </g>

  <g filter="url(#carvao)" fill="none" stroke={theme.ink} stroke-linecap="round" stroke-linejoin="round">
    <!-- station frames: the sand pile is there from the start; the rest comes with the conveyor -->
    {#each STATIONS as station, i (station)}
      {@const f = L.stations[station]}
      {#if i === 0}
        <rect class="traca" pathLength="1" x={f.x} y={f.y} width={FW} height={FH} rx="6" stroke-width="2" />
      {:else}
        <rect class:desenha={running} class:vazio={!running} pathLength={pl} x={f.x} y={f.y} width={FW} height={FH} rx="6" stroke-width="2" />
      {/if}
    {/each}

    <!-- 1. extraction: a sand pile and a shovel -->
    <path class="traca" pathLength="1" d="M{ext.x + 18} {ext.y + 172} Q{ext.cx - 10} {ext.y + 70} {ext.x + 152} {ext.y + 172} Z" fill={C.sand} stroke-width="2.2" />
    <g
      bind:this={shovel}
      style:transform-origin="{ext.cx + 30}px {ext.y + 30}px"
      {@attach loopAnimation(SHOVEL_DIG, { duration: 1.8, enabled: animate })}
    >
      <path class="traca" pathLength="1" d="M{ext.cx + 30} {ext.y + 30} L{ext.cx + 8} {ext.y + 118}" stroke-width="3" />
      <path class="traca" pathLength="1" d="M{ext.cx - 4} {ext.y + 112} L{ext.cx + 18} {ext.y + 118} L{ext.cx + 10} {ext.y + 146} L{ext.cx - 10} {ext.y + 140} Z" fill={theme.paperLight} stroke-width="2" />
      <path class="traca" pathLength="1" d="M{ext.cx + 22} {ext.y + 26} h16" stroke-width="3" />
    </g>

    <!-- 2. arc furnace: body, crucible and three electrodes -->
    <g class:desenha={running} class:vazio={!running}>
      <rect pathLength={pl} x={fur.x + 32} y={fur.y + 96} width="106" height="76" rx="8" fill={running ? theme.paperLight : 'none'} stroke-width="2.2" />
      <path pathLength={pl} d="M{fur.x + 42} {fur.y + 96} Q{fur.cx} {fur.y + 116} {fur.x + 128} {fur.y + 96}" stroke-width="1.6" />
      <path pathLength={pl} d="M{fur.cx - 26} {fur.y + 24} V{fur.y + 98} M{fur.cx} {fur.y + 18} V{fur.y + 102} M{fur.cx + 26} {fur.y + 24} V{fur.y + 98}" stroke-width="4" />
      <path pathLength={pl} d="M{fur.x + 50} {fur.y + 150} h70" stroke-width="1.2" stroke-dasharray="3 5" />
    </g>

    <!-- 3. purification: a bell jar with silicon rods inside (Siemens reactor) -->
    <g class:desenha={running} class:vazio={!running}>
      <path pathLength={pl} d="M{pur.x + 38} {pur.y + 166} V{pur.y + 78} A47 47 0 0 1 {pur.x + 132} {pur.y + 78} V{pur.y + 166}" fill={running ? theme.paperLight : 'none'} stroke-width="2.2" />
      <path pathLength={pl} d="M{pur.x + 28} {pur.y + 170} h114" stroke-width="3" />
      <path pathLength={pl} d="M{pur.cx - 22} {pur.y + 166} V{pur.y + 84} h14 V{pur.y + 166} M{pur.cx + 8} {pur.y + 166} V{pur.y + 84} h14 V{pur.y + 166}" stroke-width="2" />
    </g>

    <!-- 4. crystal: the Czochralski puller, an ingot rising out of the melt -->
    <g class:desenha={running} class:vazio={!running}>
      <g {@attach loopAnimation(INGOT_PULL, { duration: 3.2, enabled: animate })}>
        <path pathLength={pl} d="M{cri.cx} {cri.y + 14} V{cri.y + 46}" stroke-width="2" />
        <path pathLength={pl} d="M{cri.cx - 4} {cri.y + 46} L{cri.cx - 16} {cri.y + 62} V{cri.y + 118} Q{cri.cx} {cri.y + 128} {cri.cx + 16} {cri.y + 118} V{cri.y + 62} L{cri.cx + 4} {cri.y + 46} Z" fill={running ? theme.paperLight : 'none'} stroke-width="2.2" />
      </g>
      <path pathLength={pl} d="M{cri.x + 40} {cri.y + 138} Q{cri.cx} {cri.y + 182} {cri.x + 130} {cri.y + 138}" fill={running ? C.sand : 'none'} stroke-width="2.4" />
      <path pathLength={pl} d="M{cri.x + 40} {cri.y + 138} h90" stroke-width="1.4" />
    </g>

    <!-- 5. slicing: a wire saw cutting the ingot into wafers -->
    <g class:desenha={running} class:vazio={!running}>
      <rect pathLength={pl} x={fat.x + 16} y={fat.y + 66} width="96" height="34" rx="16" fill={running ? theme.paperLight : 'none'} stroke-width="2.2" />
      <path pathLength={pl} d="M{fat.x + 40} {fat.y + 44} V{fat.y + 124} M{fat.x + 58} {fat.y + 44} V{fat.y + 124} M{fat.x + 76} {fat.y + 44} V{fat.y + 124} M{fat.x + 94} {fat.y + 44} V{fat.y + 124}" stroke-width="1.1" />
      <ellipse pathLength={pl} cx={fat.x + 130} cy={fat.y + 150} rx="22" ry="7" fill={running ? theme.paperLight : 'none'} stroke-width="1.8" />
      <ellipse pathLength={pl} cx={fat.x + 130} cy={fat.y + 140} rx="22" ry="7" fill={running ? theme.paperLight : 'none'} stroke-width="1.8" />
      <ellipse pathLength={pl} cx={fat.x + 130} cy={fat.y + 130} rx="22" ry="7" fill={running ? theme.paperLight : 'none'} stroke-width="1.8" />
    </g>

    <!-- the conveyor: belt and rollers -->
    <g class:desenha={running} class:vazio={!running}>
      <path pathLength={pl} d="M{belt.fromX} {belt.y} H{belt.toX} M{belt.fromX} {belt.y + 14} H{belt.toX}" stroke-width="2" />
      {#each ROLLERS as x (x)}
        <circle pathLength={pl} cx={x} cy={belt.y + 7} r="5" stroke-width="1.4" />
      {/each}
    </g>
  </g>

  {#if running}
    <g class="aparece" pointer-events="none">
      <!-- the arc under the electrodes -->
      <ellipse cx={fur.cx} cy={fur.y + 106} rx="34" ry="8" fill={C.glow} opacity="0.6" {@attach loopAnimation(ARC_FLICKER, { duration: 0.7, enabled: animate })} />
      <!-- the rods in the reactor, red hot -->
      <g fill={C.glow} opacity="0.4" {@attach loopAnimation(ROD_GLOW, { duration: 2.4, enabled: animate })}>
        <rect x={pur.cx - 20} y={pur.y + 86} width="10" height="78" />
        <rect x={pur.cx + 10} y={pur.y + 86} width="10" height="78" />
      </g>
      <!-- the saw wires running -->
      <path
        d="M{fat.x + 40} {fat.y + 44} V{fat.y + 124} M{fat.x + 58} {fat.y + 44} V{fat.y + 124} M{fat.x + 76} {fat.y + 44} V{fat.y + 124} M{fat.x + 94} {fat.y + 44} V{fat.y + 124}"
        stroke={theme.paper}
        stroke-width="1.4"
        stroke-dasharray="3 7"
        fill="none"
        {@attach loopAnimation(WIRE_RUN, { duration: 0.5, enabled: animate })}
      />

      <!-- material waiting in front of the bottleneck -->
      {#each pile as grain, i (i)}
        <circle cx={grain.x} cy={grain.y} r="4.5" fill={pileColor} stroke={theme.ink} stroke-width="1.1" />
      {/each}

      <!-- material riding the conveyor -->
      {#each PIECES as i (i)}
        <circle
          class="moving"
          cx={belt.fromX + 10}
          cy={belt.y - 6}
          r="5"
          stroke={theme.ink}
          stroke-width="1.2"
          {@attach loopAnimation(PIECE_FRAMES, { duration: beltTime, delay: (-i * beltTime) / PIECES.length, enabled: animate })}
        />
      {/each}
    </g>
  {/if}

  <!-- each click throws sand onto the belt -->
  {#each pulses as pulse (pulse)}
    <g pointer-events="none">
      {#each GRAINS as frames, i (i)}
        <circle cx={ext.cx - 30 + i * 6} cy={ext.y + 150} r="4" fill={C.sand} stroke={theme.ink} stroke-width="1.1" {@attach playOnce(frames, { duration: CLICK_SECONDS })} />
      {/each}
    </g>
  {/each}

  <!-- capacity and level of each station; the bottleneck in ink -->
  <g class="aparece" font-family="Martian Mono, monospace" font-size="11">
    {#each STATIONS as station (station)}
      {@const f = L.stations[station]}
      {#if running}
        <text
          x={f.cx}
          y={L.capacityY}
          text-anchor="middle"
          fill={station === stats.bottleneck ? theme.inkStrong : theme.textMuted}
          font-weight={station === stats.bottleneck ? 500 : 400}
        >
          {t.materia.rate(formatMass(stats.capacities[station], { round: true }))}
        </text>
        <text x={f.x + FW - 8} y={f.y + 16} text-anchor="end" font-size="9" fill={theme.textMuted}>{t.materia.level(level(station))}</text>
      {/if}
    {/each}
  </g>

  {#if running}
    <!-- the bottleneck: its capacity circled by hand, with the note beside it -->
    {#key stats.bottleneck}
      {@const b = L.stations[stats.bottleneck]}
      <g class="marca">
        <ellipse
          cx={b.cx}
          cy={L.capacityY - 4}
          rx="56"
          ry="17"
          transform="rotate(-3 {b.cx} {L.capacityY - 4})"
          fill="none"
          stroke={C.rust}
          stroke-width="2"
          filter="url(#carvao)"
        />
        <text x={b.cx + 62} y={L.capacityY + 2} font-family="Caveat, cursive" font-weight="600" font-size="24" fill={theme.ink}>
          {t.materia.bottleneck}
        </text>
      </g>
    {/key}

    <!-- what leaves each station, under the conveyor -->
    <g class="aparece" font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.textMuted} text-anchor="middle">
      {#each STATIONS as station (station)}
        <text x={L.stations[station].cx} y={L.outputY}>{t.materia.output[station]}</text>
      {/each}
    </g>

    <text class="aparece" x={L.noteAt.x} y={L.noteAt.y} font-family="Caveat, cursive" font-weight="500" font-size="24" fill={theme.ink}>
      {t.materia.note}
    </text>
  {/if}

  <!-- the lens: the wafer as it is now -->
  <g class="aparece">
    <circle cx={lens.cx} cy={lens.cy} r={lens.r} fill={theme.paperLight} />
    <g clip-path="url(#lente)">
      <circle cx={lens.cx} cy={lens.cy} r={waferRadius} fill="#E7E2D6" stroke={theme.ink} stroke-width="1.6" />
      <path d="M{lens.cx - waferRadius * 0.35} {lens.cy + waferRadius * 0.94} h{waferRadius * 0.7}" stroke={theme.ink} stroke-width="1.6" />
      <circle cx={lens.cx - waferRadius * 0.3} cy={lens.cy - waferRadius * 0.3} r={waferRadius * 0.18} fill="#FFFFFF" fill-opacity="0.7" />
    </g>
    <circle cx={lens.cx} cy={lens.cy} r={lens.r} fill="none" stroke={theme.ink} stroke-width="3" />
    <line x1={lens.cx + lens.r * 0.7} y1={lens.cy + lens.r * 0.7} x2={lens.cx + lens.r * 1.05} y2={lens.cy + lens.r * 1.1} stroke={theme.ink} stroke-width="8" stroke-linecap="round" />
    <text x={lens.cx - lens.r - 18} y={lens.cy - 2} text-anchor="end" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
      <tspan x={lens.cx - lens.r - 18}>{t.materia.lensSize(stats.waferMm)}</tspan>
      <tspan x={lens.cx - lens.r - 18} dy="18">{formatPurity(stats.nines)}</tspan>
    </text>
  </g>

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="20" y1="586" x2="60" y2="586" /><line x1="20" y1="581" x2="20" y2="591" /><line x1="60" y1="581" x2="60" y2="591" /></g>
    <text x="66" y="590" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>1 m</text>
    <g fill="none" stroke={C.rust} stroke-width="1.5"><circle cx="1086" cy="586" r="5" /><line x1="1076" y1="586" x2="1096" y2="586" /><line x1="1086" y1="576" x2="1086" y2="596" /></g>
  </g>
</svg>

<style>
  .linha {
    position: absolute;
    overflow: visible;
  }

  /* Lines draw themselves when the page opens. */
  .traca {
    stroke-dasharray: 1;
    animation: traca 1.8s ease-out both;
  }
  @keyframes traca {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  /* A station that was just built draws itself (its lines measure 1, see `pl`). */
  .desenha {
    stroke-dasharray: 1;
    animation: desenha 1.2s ease-out both;
  }
  @keyframes desenha {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  /* Not built yet: dashed, lighter charcoal. */
  .vazio {
    stroke: var(--dashed);
    stroke-dasharray: 5 5;
  }

  .aparece {
    animation: aparece 0.8s 1.2s both;
  }

  /* Moving pieces stay hidden until their animation runs (not with reduced motion). */
  .moving {
    opacity: 0;
  }

  /* The bottleneck mark moves: it fades in where the new one is. */
  .marca {
    animation: aparece 0.5s both;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
