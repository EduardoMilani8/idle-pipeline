<!--
  Era 6 drawing: the dark server room, the third dark era, with its LEDs in
  the colors of silicon under the lens from the original design.

  - The hall: rows of racks between cold and hot aisles. Each LED is one
    server (or, past 256 servers, a group of them): teal working together,
    violet on but not joined by the network, dark with no power. Racks not
    bought yet are dashed. The first rack is the click target before the
    automation ("tu ligas os cabos").
  - On the right, Amdahl's law on log–log axes: the ideal (twice the servers,
    twice as fast), the real curve bending under the ceiling 1 ÷ s, and a dot
    where the datacenter is. Under it, the speedup, the efficiency, the
    sequential share, what holds the servers, and the power with the PUE.
  - Motion (stage 3): each round of the job starts with the sequential part,
    one server gold and all the others working together magenta (waiting),
    then the parallel part, all teal. The sequential part takes s × the
    speedup of the round: with a big room and a big s, it waits almost all
    the time. A click plugs a cable into the first rack. Nothing moves with
    reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatDecimal, formatNumber } from '../../core/format';
  import { t } from '../../i18n';
  import { DATACENTER_BALANCE as BAL } from './balance';
  import { formatCount, formatKw, formatShare, formatSpeedup } from './describe';
  import { DATACENTER_LAYOUT as L } from './layout';
  import { ledPlan, type LedState } from './leds';
  import { amdahl, rackRunning } from './logic';
  import type { DatacenterStats } from './stats';
  import { DATACENTER_COLORS as C, datacenterTheme as theme } from './theme';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { DATACENTER_MOTION as M, PLUG, serialKeyframes, serialPhase } from './motion';

  interface Props {
    state: GameState;
    stats: DatacenterStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(rackRunning(gameState));
  const { hall: H, racks: R, chart: G } = L;

  // ---- the racks and their LEDs
  const plan = $derived(ledPlan(stats));
  const racksUsed = $derived(running ? Math.ceil(plan.states.length / R.leds) : 0);
  const rackX = (i: number) => R.x + (i % R.perRow) * R.gapX;
  const rackY = (i: number) => R.y + Math.floor(i / R.perRow) * R.gapY;
  const ledX = (rack: number, led: number) => rackX(rack) + 18 + (led % 2) * 24;
  const ledY = (rack: number, led: number) => rackY(rack) + 16 + Math.floor(led / 2) * 16;
  const color: Record<LedState, string> = { working: C.working, idle: C.idle, off: C.off };
  const slots = Array.from({ length: R.perRow * R.rows }, (_, i) => i);
  /** Where each legend item starts (they have different lengths). */
  const legendX = [0, 120, 350, 520, 640];
  const ledsOf = (rack: number) => plan.states.slice(rack * R.leds, (rack + 1) * R.leds);

  // ---- motion: each round, the sequential part (one gold, the rest waiting) then the parallel part
  const animate = $derived(running && !reduceMotion);
  const waiting = $derived(serialKeyframes(serialPhase(stats.serialShare, stats.servers)));

  // ---- clicks: a cable plugged into the first rack
  const PLUG_SECONDS = 0.6;
  let plugged: number[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      plugged = [...untrack(() => plugged).slice(-3), count];
      setTimeout(() => (plugged = plugged.filter((c) => c !== count)), PLUG_SECONDS * 1000);
    }
    lastClicks = count;
  });

  // ---- the Amdahl chart: log2 of the servers (1 … 8.192) against log2 of the speedup
  const maxLog = BAL.servers.maxLevel;
  const px = (n: number) => G.x + (Math.log2(Math.max(1, n)) / maxLog) * G.width;
  const py = (speedup: number) => G.y + G.height - (Math.log2(Math.max(1, speedup)) / maxLog) * G.height;
  const curve = $derived(
    Array.from({ length: 53 }, (_, i) => {
      const n = 2 ** ((i / 52) * maxLog);
      return `${i === 0 ? 'M' : 'L'}${px(n).toFixed(1)} ${py(amdahl(stats.serialShare, n)).toFixed(1)}`;
    }).join(' '),
  );
</script>

<svg
  class="sala"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.datacenter.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <!-- the hall, its aisles -->
  <g class="aparece">
    <rect x={H.x} y={H.y} width={H.width} height={H.height} fill="none" stroke={theme.ink} stroke-opacity="0.7" stroke-width="2" />
    <text x={H.x + 16} y={H.y + 24} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>
      {running ? t.datacenter.hall(formatCount(stats.servers), formatCount(stats.serversBought)) : t.datacenter.hallEmpty}
    </text>
    <text x={H.x + H.width - 16} y={H.y + 24} text-anchor="end" font-size="10" fill={theme.textMuted}>{t.datacenter.perLed(formatCount(plan.unit))}</text>
    {#if running}
      <!-- the two pieces that change no LED by themselves: the network and the generation -->
      <text x={H.x + 16} y={H.y + H.height - 12} font-size="10" fill={theme.textMuted}>{t.datacenter.networkLine(t.datacenter.networkNames[stats.network], formatCount(stats.cluster))}</text>
      <text x={H.x + H.width - 16} y={H.y + H.height - 12} text-anchor="end" font-size="10" fill={theme.textMuted}>{t.datacenter.generationLine(stats.generation + 1, formatNumber(stats.tasksPerServer, { round: true }))}</text>
    {/if}
    {#each [0, 1, 2] as aisle (aisle)}
      {@const y = R.y + aisle * R.gapY + R.height + (R.gapY - R.height) / 2}
      {@const cold = aisle % 2 === 0}
      <line x1={H.x + 16} y1={y} x2={H.x + H.width - 110} y2={y} stroke={cold ? C.idle : C.waiting} stroke-opacity="0.55" stroke-dasharray="6 6" />
      <text x={H.x + H.width - 16} y={y + 4} text-anchor="end" font-size="10" fill={theme.textMuted} stroke={theme.paper} stroke-width="6" paint-order="stroke">{cold ? t.datacenter.coldAisle : t.datacenter.hotAisle}</text>
    {/each}
  </g>

  <!-- the racks: bought ones with their LEDs, the rest dashed -->
  <g class="aparece">
    {#each slots as i (i)}
      {#if i < racksUsed}
        <rect x={rackX(i)} y={rackY(i)} width={R.width} height={R.height} rx="3" fill={C.rack} stroke={theme.ink} stroke-opacity="0.6" />
        {#each ledsOf(i) as led, k (k)}
          <circle cx={ledX(i, k)} cy={ledY(i, k)} r="4" fill={color[led]} />
          {#if animate && led === 'working'}
            <!-- the sequential part: the first server works (gold), the others wait (magenta) -->
            <circle
              class="pisca"
              cx={ledX(i, k)}
              cy={ledY(i, k)}
              r="4"
              fill={i === 0 && k === 0 ? C.serial : C.waiting}
              {@attach loopAnimation(waiting, { duration: M.cycleSeconds })}
            />
          {/if}
        {/each}
        <path d="M{rackX(i) + 10} {rackY(i) + R.height - 12} H{rackX(i) + R.width - 10}" stroke={theme.textMuted} stroke-opacity="0.5" />
      {:else}
        <rect x={rackX(i)} y={rackY(i)} width={R.width} height={R.height} rx="3" fill="none" stroke={theme.dashed} stroke-dasharray="4 4" />
      {/if}
    {/each}
  </g>

  {#each plugged as p (p)}
    <!-- a cable plugged by hand into the first rack -->
    <g pointer-events="none" {@attach playOnce(PLUG, { duration: PLUG_SECONDS })}>
      <path d="M{rackX(0) - 26} {rackY(0) + R.height / 2} H{rackX(0)}" stroke={C.serial} stroke-width="3" stroke-linecap="round" />
      <circle cx={ledX(0, 0)} cy={ledY(0, 0)} r="5" fill={C.serial} />
    </g>
  {/each}

  <!-- the legend -->
  <g class="aparece" font-size="10" fill={theme.textMuted}>
    {#each [['working', C.working], ['waiting', C.waiting], ['serial', C.serial], ['idle', C.idle], ['off', C.off]] as [key, fill], i (key)}
      <circle cx={H.x + 8 + legendX[i]} cy={H.y + H.height + 24} r="4" {fill} stroke={key === 'off' ? theme.dashed : 'none'} />
      <text x={H.x + 18 + legendX[i]} y={H.y + H.height + 28}>{t.datacenter.legend[key as keyof typeof t.datacenter.legend]}</text>
    {/each}
  </g>

  <!-- Amdahl's law, log–log: the ideal, the real curve, the ceiling, and where the datacenter is -->
  <g class="aparece">
    <text x={G.x} y={G.y - 18} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.datacenter.chartTitle}</text>
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.2" />
    <line x1={px(1)} y1={py(1)} x2={px(2 ** maxLog)} y2={py(2 ** maxLog)} stroke={theme.textMuted} stroke-dasharray="3 5" />
        <line x1={G.x} y1={py(stats.ceiling)} x2={G.x + G.width} y2={py(stats.ceiling)} stroke={C.serial} stroke-dasharray="5 5" />
    <text x={G.x + 4} y={py(stats.ceiling) - 6} font-size="10" fill={C.serial} stroke={theme.paper} stroke-width="4" paint-order="stroke">{t.datacenter.ceiling(formatSpeedup(stats.ceiling))}</text>
    <text x={G.x + G.width * 0.78 - 8} y={G.y + G.height * 0.22} text-anchor="end" font-size="10" fill={theme.textMuted} stroke={theme.paper} stroke-width="4" paint-order="stroke">{t.datacenter.ideal}</text>
    <path d={curve} fill="none" stroke={C.working} stroke-width="2" />
    {#if running}
      <circle cx={px(stats.servers)} cy={py(stats.speedup)} r="6" fill={C.serial} />
    {/if}
    <text x={G.x} y={G.y + G.height + 18} font-size="10" fill={theme.textMuted}>1</text>
    <text x={G.x + G.width} y={G.y + G.height + 18} text-anchor="end" font-size="10" fill={theme.textMuted}>{formatCount(2 ** maxLog)}</text>
    <text x={G.x + G.width / 2} y={G.y + G.height + 36} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.datacenter.chartAxis}</text>
  </g>

  {#if running}
    <g class="aparece" font-size="11" fill={theme.ink}>
      <text x={G.x} y={G.y + G.height + 72}>{t.datacenter.together(formatCount(stats.servers), formatSpeedup(stats.speedup))}</text>
      <text x={G.x} y={G.y + G.height + 92}>{t.datacenter.efficiency(formatShare(stats.efficiency))}</text>
      <text x={G.x} y={G.y + G.height + 112}>{t.datacenter.serial(formatShare(stats.serialShare))}</text>
      <text x={G.x} y={G.y + G.height + 132} fill={theme.textMuted}>{t.datacenter.limitedBy(t.datacenter.limits[stats.limitedBy])}</text>
    </g>
    <!-- the power: what the servers on draw, of the building's budget -->
    <g class="aparece">
      <text x={G.x} y={G.y + G.height + 168} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.datacenter.power}</text>
      <rect x={G.x} y={G.y + G.height + 176} width={G.width} height="10" fill="none" stroke={theme.ink} stroke-opacity="0.7" />
      <rect x={G.x + 1} y={G.y + G.height + 177} width={(G.width - 2) * Math.min(1, stats.usedKw / stats.budgetKw)} height="8" fill={C.serial} />
      <text x={G.x} y={G.y + G.height + 204} font-size="10" fill={theme.textMuted}>
        {t.datacenter.powerLine(formatKw(stats.usedKw), formatKw(stats.budgetKw), formatDecimal(stats.pue))}
      </text>
    </g>
    <text class="aparece" x={G.x} y={G.y + G.height + 248} font-family="Caveat, cursive" font-weight="500" font-size="24" fill={theme.ink}>{t.datacenter.note}</text>
  {/if}

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-size="11" fill={theme.ink}>100 m</text>
    <g fill="none" stroke={C.serial} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .sala {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  /* Shown only by their animation (the sequential part of each round). */
  .pisca {
    opacity: 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
