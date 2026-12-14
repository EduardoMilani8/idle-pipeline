<!--
  Era 3 drawing: rubylith film on the light table
  (docs/design/referencias/estetica-ato-1.png).

  - Left, the processor from Era 2 seen under the film, in grey.
  - The memory hierarchy cut in red film, nearest first: L1, L2, L3 and the
    RAM. A cache not built yet is a dashed outline ("↑ cortar aqui"). Each
    block says its size, its latency and how often it misses.
  - Below, the average access time split by level: where the time goes. The
    biggest share is circled.
  - Top right, the lens: the L1 up close, its sets and ways.
  - Motion (stage 3): words travel on the bus to the level that has them and
    back, following the real miss rates; a new cache is cut out of the film
    with the knife and its corner peeled; a click carries a word from the
    RAM to the CPU. Nothing moves with reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatHz, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { readTapeout } from '../pieces';
  import { CACHES, MEMORIA_BALANCE as MB, type Cache } from './balance';
  import { formatCycles, formatKb } from './describe';
  import { MEMORIA_LAYOUT as L } from './layout';
  import { controllerRunning } from './logic';
  import type { MemoriaStats } from './stats';
  import { MEMORIA_COLORS as C, memoriaTheme as theme } from './theme';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { busSpeed, carriedKeyframes, dwellSeconds, MEMORIA_MOTION, tripTiming, wordDestinations } from './motion';

  interface Props {
    state: GameState;
    stats: MemoriaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(controllerRunning(gameState));
  const cpu = $derived(readTapeout(gameState.results));
  const { blocks: B, bar, lens } = L;
  const LEVELS = ['l1', 'l2', 'l3', 'ram'] as const;

  /** The first cache not built yet gets the "cut here" note. */
  const nextToCut = $derived(CACHES.find((cache) => stats.cacheKb[cache] === 0) ?? null);

  // ---- the bar: each level's share of the average access time
  const OPACITY: Record<Cache | 'ram', number> = { l1: 1, l2: 0.72, l3: 0.48, ram: 1 };
  const segments = $derived.by(() => {
    let x = bar.x;
    return LEVELS.filter((level) => stats.share[level] > 0).map((level) => {
      const width = (bar.width * stats.share[level]) / stats.averageCycles;
      const segment = { level, x, width };
      x += width;
      return segment;
    });
  });
  const biggest = $derived(segments.find((s) => s.level === stats.bottleneck) ?? segments[0]);

  // ---- the lens: the L1's sets (rows) and ways (columns)
  const lensGrid = $derived.by(() => {
    const ways = stats.ways;
    const rows = 6;
    const size = (lens.r * 1.5) / Math.max(ways, 4);
    const width = size * ways;
    return Array.from({ length: rows * ways }, (_, i) => ({
      x: lens.cx - width / 2 + (i % ways) * size,
      y: lens.cy - (rows * 9) / 2 + Math.floor(i / ways) * 9,
      w: size - 1.5,
      used: (i * 7) % 5 !== 0,
    }));
  });

  const pct = (value: number) => formatPercent(value);

  // ---- motion: words on the bus, each to the level that has it
  const animate = $derived(running && !reduceMotion);
  const cpuRight = L.cpu.x + L.cpu.width;
  const centre = (level: Cache | 'ram') => B[level].x + B[level].width / 2;
  const words = $derived.by(() => {
    const built = { l1: stats.cacheKb.l1 > 0, l2: stats.cacheKb.l2 > 0, l3: stats.cacheKb.l3 > 0 };
    const speed = busSpeed(stats.clockHz);
    return wordDestinations(stats.missRate, built, MEMORIA_MOTION.words).map((level, i) => {
      const trip = tripTiming(centre(level) - cpuRight, dwellSeconds(level, stats.ramCycles), speed);
      return { i, level, ...trip };
    });
  });

  // ---- clicks: a word carried by hand from the RAM to the CPU
  const CLICK_SECONDS = 0.7;
  const CARRIED = carriedKeyframes(B.ram.x + 20 - cpuRight);
  let pulses: number[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      pulses = [...untrack(() => pulses).slice(-4), count];
      setTimeout(() => (pulses = pulses.filter((p) => p !== count)), CLICK_SECONDS * 1000 + 100);
    }
    lastClicks = count;
  });
  const channelOffsets = $derived(stats.channels === 1 ? [0] : stats.channels === 2 ? [-4, 4] : [-9, -3, 3, 9]);
</script>

<svg
  class="mesa"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.memoria.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
>
  <defs>
    <clipPath id="lupa-l1"><circle cx={lens.cx} cy={lens.cy} r={lens.r} /></clipPath>
  </defs>

  <!-- the processor from Era 2, under the film -->
  <g class="aparece" fill="none" stroke={C.under} stroke-width="1.6">
    <rect x={L.cpu.x} y={L.cpu.y} width={L.cpu.width} height={L.cpu.height} rx="10" />
    {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
      <line x1={L.cpu.x + 18 + i * 22} y1={L.cpu.y - 10} x2={L.cpu.x + 18 + i * 22} y2={L.cpu.y} />
      <line x1={L.cpu.x + 18 + i * 22} y1={L.cpu.y + L.cpu.height} x2={L.cpu.x + 18 + i * 22} y2={L.cpu.y + L.cpu.height + 10} />
    {/each}
    <rect x={L.cpu.x + 16} y={L.cpu.y + 16} width="56" height="30" />
    <rect x={L.cpu.x + 80} y={L.cpu.y + 16} width="74" height="30" />
    {#each [0, 1, 2, 3, 4] as i (i)}<rect x={L.cpu.x + 16 + i * 28} y={L.cpu.y + 58} width="22" height="26" />{/each}
    <rect x={L.cpu.x + 16} y={L.cpu.y + 96} width="64" height="40" />
    <path d="M{L.cpu.x + 98} {L.cpu.y + 98} h20 l6 8 l6 -8 h20 l-12 34 h-28 z" />
  </g>
  <g class="aparece">
    <text x={L.cpu.x} y={L.cpu.y - 22} font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.textMuted}>{t.memoria.cpu}</text>
    {#if cpu}
      <text x={L.cpu.x} y={L.cpu.y + L.cpu.height + 32} font-family="Martian Mono, monospace" font-size="10" fill={theme.textMuted}>
        {t.memoria.cpuSpecs(formatHz(cpu.clockHz), cpu.widthBits)}
      </text>
    {/if}
  </g>

  <!-- the bus: one line per channel, from the CPU to the RAM -->
  <g class="aparece" stroke={running ? theme.ink : theme.dashed} stroke-width="1.8" stroke-dasharray={running ? 'none' : '6 5'}>
    {#each channelOffsets as dy (dy)}
      <line x1={L.cpu.x + L.cpu.width} y1={L.busY + dy} x2={B.ram.x} y2={L.busY + dy} />
    {/each}
  </g>

  <!-- words on the bus -->
  {#each words as word (word.i)}
    <rect
      class="palavra"
      x={cpuRight}
      y={L.busY + channelOffsets[word.i % channelOffsets.length] - 4}
      width="10"
      height="8"
      fill={theme.ink}
      {@attach loopAnimation(word.keyframes, { duration: word.seconds, delay: (-word.i * word.seconds) / words.length, enabled: animate })}
    />
  {/each}

  <!-- the hierarchy cut in red film -->
  {#each LEVELS as level (level)}
    {@const b = B[level]}
    {@const built = level === 'ram' || stats.cacheKb[level] > 0}
    <g class="aparece">
      <text x={b.x} y={b.y - 10} font-family="Martian Mono, monospace" font-size="10" letter-spacing="1.2" fill={theme.textMuted}>
        {t.memoria.level[level]}
      </text>
      {#if built}
        <!-- the knife goes around, then the film is peeled off the cut -->
        <rect class="filme" x={b.x} y={b.y} width={b.width} height={b.height} fill={C.ruby} />
        <rect class="faca" x={b.x} y={b.y} width={b.width} height={b.height} fill="none" stroke={theme.ink} stroke-width="1.5" pathLength="1" />
        <!-- a corner of film lifted by the knife -->
        <polygon
          class="ponta"
          style:transform-origin="{b.x + b.width}px {b.y}px"
          points="{b.x + b.width - 16},{b.y} {b.x + b.width},{b.y + 16} {b.x + b.width - 10},{b.y + 22}"
          fill={C.peel}
          stroke={C.ruby}
          stroke-width="1"
        />
        <text
          x={b.x + b.width / 2}
          y={b.y + b.height / 2 + 6}
          text-anchor="middle"
          font-family={level === 'ram' ? 'Fraunces Variable, serif' : 'Martian Mono, monospace'}
          font-size={level === 'ram' ? 30 : 13}
          fill={theme.paper}
        >
          {level === 'ram' ? t.memoria.level.ram : formatKb(stats.cacheKb[level])}
        </text>
      {:else}
        <rect x={b.x} y={b.y} width={b.width} height={b.height} fill="none" stroke={theme.dashed} stroke-width="1.5" stroke-dasharray="6 5" />
        {#if level === nextToCut && running}
          <text x={b.x + 4} y={b.y + b.height + 26} font-family="Caveat, cursive" font-weight="600" font-size="20" fill={theme.ink}>{t.memoria.cut}</text>
        {/if}
      {/if}
      {#if built}
        <text x={b.x} y={b.y + b.height + 20} font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
          {t.memoria.cycles(level === 'ram' ? String(Math.round(stats.ramCycles)) : String(MB.caches[level].cycles))}
        </text>
        {#if level !== 'ram'}
          <text x={b.x} y={b.y + b.height + 36} font-family="Martian Mono, monospace" font-size="10" fill={theme.textMuted}>{t.memoria.misses(pct(stats.missRate[level]))}</text>
        {/if}
      {/if}
    </g>
  {/each}

  <!-- each click: a word carried by hand from the RAM to the CPU -->
  {#each pulses as pulse (pulse)}
    <rect x={B.ram.x + 20} y={L.busY - 5} width="12" height="10" fill={theme.ink} pointer-events="none" {@attach playOnce(CARRIED, { duration: CLICK_SECONDS })} />
  {/each}

  <!-- the clock and the channels -->
  <text class="aparece" x={B.l1.x} y="60" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
    {running ? `${t.memoria.clock(formatHz(stats.clockHz))} · ${t.memoria.channels(stats.channels)}` : ''}
  </text>

  <!-- the lens: the L1 up close -->
  <g class="aparece">
    <circle cx={lens.cx} cy={lens.cy} r={lens.r} fill={theme.paperLight} />
    {#if stats.cacheKb.l1 > 0}
      <g clip-path="url(#lupa-l1)">
        {#each lensGrid as cell, i (i)}
          <rect x={cell.x} y={cell.y} width={cell.w} height="7.5" fill={C.ruby} fill-opacity={cell.used ? 0.85 : 0.25} />
        {/each}
      </g>
      <text x={lens.cx - lens.r - 14} y={lens.cy + 4} text-anchor="end" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
        {t.memoria.lens(stats.ways)}
      </text>
    {/if}
    <circle cx={lens.cx} cy={lens.cy} r={lens.r} fill="none" stroke={theme.ink} stroke-width="2.5" />
    <line x1={lens.cx + lens.r * 0.7} y1={lens.cy + lens.r * 0.7} x2={lens.cx + lens.r * 1.05} y2={lens.cy + lens.r * 1.1} stroke={theme.ink} stroke-width="7" stroke-linecap="round" />
  </g>

  <!-- where the time goes -->
  {#if running}
    <g class="aparece">
      <text x={bar.x} y={bar.y - 12} font-family="Martian Mono, monospace" font-size="12" fill={theme.ink}>
        {t.memoria.average(t.memoria.cycles(formatCycles(stats.averageCycles)))}
      </text>
      {#each segments as seg (seg.level)}
        <rect x={seg.x} y={bar.y} width={Math.max(0, seg.width - 2)} height={bar.height} fill={seg.level === 'ram' ? theme.textMuted : C.ruby} fill-opacity={OPACITY[seg.level]} />
        {#if seg.width > 48}
          <text x={seg.x + 8} y={bar.y + 20} font-family="Martian Mono, monospace" font-size="11" fill={theme.paper}>
            {t.memoria.level[seg.level]} {formatCycles(stats.share[seg.level])}
          </text>
        {/if}
      {/each}
      {#if biggest}
        {#key stats.bottleneck}
          <g class="marca">
            <ellipse
              cx={biggest.x + biggest.width / 2}
              cy={bar.y + bar.height / 2}
              rx={Math.max(36, biggest.width / 2 + 8)}
              ry={bar.height / 2 + 9}
              fill="none"
              stroke={theme.ink}
              stroke-width="2"
            />
            <text
              x={Math.min(biggest.x + biggest.width / 2, bar.x + bar.width - 80)}
              y={bar.y + bar.height + 34}
              text-anchor="middle"
              font-family="Caveat, cursive"
              font-weight="600"
              font-size="22"
              fill={theme.ink}
            >
              {t.memoria.bottleneck}
            </text>
          </g>
        {/key}
      {/if}
      {#if stats.cacheKb.l1 > 0}
        <text x={bar.x} y={bar.y + bar.height + 74} font-family="Martian Mono, monospace" font-size="11" fill={theme.textMuted}>
          {t.memoria.threeCs(pct(stats.l1Misses.capacity), pct(stats.l1Misses.conflict), pct(stats.l1Misses.compulsory))}
        </text>
      {/if}
      <text x={bar.x} y={bar.y + bar.height + 110} font-family="Caveat, cursive" font-weight="500" font-size="24" fill={theme.ink}>{t.memoria.note}</text>
    </g>
  {/if}

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>10 cm</text>
    <g fill="none" stroke={C.ruby} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .mesa {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  .marca {
    animation: aparece 0.5s both;
  }

  /* Words wait hidden until their trip starts. */
  .palavra {
    opacity: 0;
  }

  /* A new cache: the knife goes around the block, the red film appears in
     the cut and a corner is lifted. */
  .faca {
    stroke-dasharray: 1;
    animation: faca 0.7s ease-in-out both;
  }
  @keyframes faca {
    from {
      stroke-dashoffset: 1;
    }
    85% {
      opacity: 1;
    }
    to {
      stroke-dashoffset: 0;
      opacity: 0;
    }
  }
  .filme {
    animation: aparece 0.5s 0.6s both;
  }
  .ponta {
    animation: descasca 0.5s 1s both;
  }
  @keyframes descasca {
    from {
      transform: scale(0);
    }
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
