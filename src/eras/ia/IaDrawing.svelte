<!--
  Era 7 drawing: lab graph paper, light again after three dark eras, with a
  red and a blue pen.

  - On the left, the loss × compute chart (both axes logarithmic): the
    frontier of the architecture of now in blue (20 tokens per parameter),
    the older architectures' frontiers dotted, the floor in red, the most the
    campus trains in 30 days, and a red dot where the run of now is. The y
    axis is the part of the loss still to learn, so the floor is the bottom.
  - Under it, where the loss is: the floor, the part from a small model and
    the part from little data. The bigger of the two says what to buy.
  - On the right, the weights (the click target before the training script:
    "tu ajustas os pesos"), the model, and the campus: one square per GPU
    (or per group of them), the run's days of the 30 and the power.
  - Motion (stage 3, motion.ts): a recorder's pen draws the run of now down
    to the red dot, slower the longer the run takes; the GPUs compute only
    the interconnect's share of the time (pale while they wait); the weights
    move a lot at the start of a run and settle. A click is one training
    step by hand: a weight moves and the dot hops down. With reduced motion
    the curve is drawn whole and nothing moves.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { formatDecimal } from '../../core/format';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { slotKeyframes } from '../shared-motion';
  import { formatCount } from '../datacenter/describe';
  import { IA_BALANCE as BAL } from './balance';
  import { frontier, LOSS_TICKS, OPS_TICKS, xOf, yOf } from './chart';
  import { formatDays, formatLoss, formatPower, formatRatio, formatSize, pow10 } from './describe';
  import { GPU_CELLS, IA_LAYOUT as L } from './layout';
  import { scriptRunning } from './logic';
  import { gpuWaits, HOP, HOP_SECONDS, IA_MOTION, penCycle, penTrace, runCurve, weightAt, weightKeyframes, weightMoves } from './motion';
  import type { IaStats } from './stats';
  import { IA_COLORS as C, iaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: IaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(scriptRunning(gameState));
  const { chart: G, where: W, weights: P, model: M, campus: K } = L;

  // ---- the chart
  const px = (ops: number) => G.x + xOf(ops) * G.width;
  const py = (loss: number) => G.y + (1 - yOf(loss)) * G.height;
  const pathOf = (points: [number, number][]) =>
    points.map(([ops, loss], i) => `${i === 0 ? 'M' : 'L'}${px(ops).toFixed(1)} ${py(loss).toFixed(1)}`).join(' ');
  /** The frontier of every architecture up to the one of now (the older ones dotted). */
  const frontiers = $derived(
    BAL.architecture.factor.slice(0, stats.architecture + 1).map((factor, level) => {
      const points = frontier(factor);
      return { level, d: pathOf(points), end: points.at(-1)! };
    }),
  );
  const dot = $derived({ x: px(stats.trainingOps), y: py(stats.loss) });
  /**
   * The label of the run of now stays under the frontier and the run's curve:
   * left of the dot once it fits there; before that, to the right and well
   * below, since the frontier falls to the right.
   */
  const labelLeft = $derived(dot.x > G.x + 236);
  const labelY = $derived(Math.min(dot.y + 42, G.y + G.height - 28));
  const label = $derived(
    labelLeft
      ? { line: `M${dot.x - 7} ${dot.y + 7} L${dot.x - 24} ${labelY - 12}`, x: dot.x - 30, y: labelY }
      : { line: `M${dot.x + 5} ${dot.y + 9} L${dot.x + 22} ${dot.y + 138}`, x: dot.x + 28, y: dot.y + 160 },
  );
  const windowX = $derived(px(stats.flops * BAL.trainingWindowSeconds));

  // ---- the pen: the run of now, drawn again and again
  const animate = $derived(running && !reduceMotion);
  const cycle = $derived(penCycle(stats.trainingDays));
  const trace = $derived(penTrace(runCurve(stats.params, stats.tokens, stats.architectureFactor), px, py, cycle));

  // ---- where the loss is
  const parts = $derived([
    { key: 'floor', value: BAL.law.floor, fill: C.redWash, stroke: C.red },
    { key: 'model', value: stats.paramsLoss, fill: C.blue, stroke: C.blue },
    { key: 'data', value: stats.dataLoss, fill: theme.ink, stroke: theme.ink },
  ] as const);
  const partX = $derived.by(() => {
    let x = W.x;
    return parts.map((part) => {
      const width = (part.value / stats.loss) * W.width;
      const at = { x, width };
      x += width;
      return at;
    });
  });

  // ---- the model
  const balance = $derived(stats.tokensPerParam < 14 ? 'low' : stats.tokensPerParam > 28 ? 'high' : 'even');

  // ---- the campus: one square per GPU while they fit, then groups
  const perCell = $derived(Math.max(1, stats.gpus / GPU_CELLS));
  const filled = $derived(Math.min(GPU_CELLS, stats.gpus));
  const cells = Array.from({ length: GPU_CELLS }, (_, i) => i);
  const cellX = (i: number) => K.x + (i % K.columns) * K.gap;
  const cellY = (i: number) => K.y + Math.floor(i / K.columns) * K.gap;
  const campusBottom = K.y + (K.rows - 1) * K.gap + K.cell;
  /** The slots in which each square waits for the others (the interconnect's waste). */
  const waits = $derived(gpuWaits(filled, stats.efficiency).map(slotKeyframes));
  const runShare = $derived(Math.min(1, (stats.trainingDays * 86_400) / BAL.trainingWindowSeconds));

  // ---- the weights: sliders at uneven heights; a click by hand moves one of them
  const sliderTop = P.y + 14;
  const sliderHeight = P.height - 28;
  const sliders = $derived(
    Array.from({ length: P.sliders }, (_, i) => ({
      x: P.x + 18 + (i * (P.width - 36)) / (P.sliders - 1),
      y: sliderTop + weightAt(i, running ? 0 : weightMoves(i, P.sliders, clicks)) * sliderHeight - 4,
      moves: weightKeyframes(i, sliderHeight, cycle),
    })),
  );
</script>

<svg
  class="papel"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.ia.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <!-- the chart: axes, ticks, the floor -->
  <g class="aparece">
    <text x={G.x} y={G.y - 22} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.ia.chartTitle}</text>
    <text x={G.x - 10} y={G.y - 4} text-anchor="end" font-size="10" fill={theme.textMuted}>{t.ia.axisY}</text>
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.5" />
    {#each LOSS_TICKS as loss (loss)}
      <line x1={G.x - 5} y1={py(loss)} x2={G.x} y2={py(loss)} stroke={theme.ink} />
      <text x={G.x - 9} y={py(loss) + 4} text-anchor="end" font-size="10" fill={theme.textMuted}>{formatDecimal(loss, 1)}</text>
    {/each}
    {#each OPS_TICKS as exponent (exponent)}
      <line x1={px(10 ** exponent)} y1={G.y + G.height} x2={px(10 ** exponent)} y2={G.y + G.height + 5} stroke={theme.ink} />
      <text x={px(10 ** exponent)} y={G.y + G.height + 20} text-anchor="middle" font-size="10" fill={theme.textMuted}>{pow10(exponent)}</text>
    {/each}
    <text x={G.x + G.width / 2} y={G.y + G.height + 40} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.ia.axisX}</text>
    <line x1={G.x} y1={G.y + G.height - 1} x2={G.x + G.width} y2={G.y + G.height - 1} stroke={C.red} stroke-width="1.5" stroke-dasharray="7 5" />
    <text x={G.x + 8} y={G.y + G.height - 8} font-size="10" fill={C.red}>{t.ia.floor}</text>
  </g>

  <!-- the frontiers: the architecture of now in blue, the older ones dotted -->
  <g class="aparece">
    {#each frontiers as f (f.level)}
      {@const now = f.level === stats.architecture}
      <path
        d={f.d}
        fill="none"
        stroke={now ? C.blue : theme.textMuted}
        stroke-width={now ? 2.2 : 1.2}
        stroke-dasharray={now ? undefined : '2 4'}
      />
      <text x={px(f.end[0]) + 4} y={py(f.end[1]) + 3} font-size="9" fill={now ? C.blue : theme.textMuted}>{t.ia.architectureShort[f.level]}</text>
    {/each}
    <text x={G.x + G.width} y={G.y - 6} text-anchor="end" font-size="10" fill={C.blue}>{t.ia.frontier}</text>
  </g>

  {#if running}
    <!-- the run of now, drawn by the pen down to the dot -->
    <path
      class={animate ? undefined : 'aparece'}
      d={trace.d}
      fill="none"
      stroke={C.red}
      stroke-width="2"
      stroke-linejoin="round"
      stroke-dasharray={animate ? `${trace.length} ${trace.length}` : undefined}
      {@attach loopAnimation(trace.line, { duration: cycle.seconds, enabled: animate })}
    />
  {/if}

  <!-- the most the campus trains in 30 days, and the run of now -->
  <g class="aparece">
    <line x1={windowX} y1={G.y + 24} x2={windowX} y2={G.y + G.height} stroke={C.blue} stroke-opacity="0.7" stroke-dasharray="4 4" />
    <text
      x={windowX + (windowX > G.x + G.width - 140 ? -6 : 6)}
      y={G.y + 36}
      text-anchor={windowX > G.x + G.width - 140 ? 'end' : 'start'}
      font-size="10"
      fill={C.blue}>{t.ia.window}</text
    >
    {#key clicks}
      <circle cx={dot.x} cy={dot.y} r="7" fill={C.red} {@attach playOnce(HOP, { duration: HOP_SECONDS, enabled: clicks > 0 && !reduceMotion })} />
    {/key}
    <path d={label.line} fill="none" stroke={theme.ink} stroke-width="1.5" />
    <text
      x={label.x}
      y={label.y}
      text-anchor={labelLeft ? 'end' : 'start'}
      font-family="Caveat, cursive"
      font-weight="500"
      font-size="22"
      fill={theme.ink}>{t.ia.now(formatLoss(stats.loss))}</text
    >
  </g>

  {#if animate}
    <g class="pena" {@attach loopAnimation(trace.nib, { duration: cycle.seconds })}>
      <path d="M0 0 L4 -13 L11 -9 Z" fill={theme.ink} />
      <path d="M4 -13 L17 -36 L24 -32 L11 -9 Z" fill={C.red} stroke={theme.ink} />
    </g>
  {/if}

  <!-- where the loss is: the floor, the part from a small model, the part from little data -->
  <g class="aparece">
    <text x={W.x} y={W.y - 12} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.ia.whereTitle}</text>
    {#each parts as part, i (part.key)}
      <rect x={partX[i].x} y={W.y} width={Math.max(0, partX[i].width)} height={W.height} fill={part.fill} stroke={part.stroke} />
      <rect x={W.x + i * 186} y={W.y + 28} width="10" height="10" fill={part.fill} stroke={part.stroke} />
      <text x={W.x + 16 + i * 186} y={W.y + 37} font-size="10" fill={theme.ink}>
        {t.ia.parts[part.key]} {formatLoss(part.value)}
      </text>
    {/each}
  </g>

  <!-- the weights: the click target before the training script -->
  <g class="aparece">
    <text x={P.x} y={P.y - 8} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.ia.weights}</text>
    <rect x={P.x} y={P.y} width={P.width} height={P.height} rx="3" fill={theme.paperLight} stroke={theme.ink} stroke-width="1.5" />
    {#each sliders as slider, i (i)}
      <line x1={slider.x} y1={sliderTop} x2={slider.x} y2={sliderTop + sliderHeight} stroke={theme.textMuted} />
      <g class="peso" class:parado={reduceMotion} style:transform="translateY({slider.y}px)">
        <rect
          x={slider.x - 7}
          y="0"
          width="14"
          height="8"
          rx="1"
          fill={running ? C.blue : theme.ink}
          {@attach loopAnimation(slider.moves, { duration: cycle.seconds, enabled: animate })}
        />
      </g>
    {/each}
  </g>

  <!-- the model -->
  <g class="aparece" font-size="12" fill={theme.ink}>
    <text x={M.x} y={M.y} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.ia.modelTitle}</text>
    <text x={M.x} y={M.y + 24}>{t.ia.params(formatSize(stats.params))}</text>
    <text x={M.x} y={M.y + 44}>{t.ia.tokens(formatSize(stats.tokens))}</text>
    <text x={M.x} y={M.y + 64}>{t.ia.ratio(formatRatio(stats.tokensPerParam))}</text>
    <text x={M.x} y={M.y + 88} font-family="Caveat, cursive" font-weight="500" font-size="20" fill={C.blue}>{t.ia.balance[balance]}</text>
    <text x={M.x} y={M.y + 110}>{t.ia.architectureNames[stats.architecture]}</text>
  </g>

  <!-- the campus -->
  <g class="aparece">
    <text x={K.x} y={K.y - 12} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.ia.campusTitle}</text>
    {#each cells as i (i)}
      {#if i < filled}
        <rect x={cellX(i)} y={cellY(i)} width={K.cell} height={K.cell * 0.75} fill={theme.ink} />
        {#if animate}
          <!-- pale while it waits for the other GPUs -->
          <rect
            class="pisca"
            x={cellX(i)}
            y={cellY(i)}
            width={K.cell}
            height={K.cell * 0.75}
            fill={theme.dashed}
            {@attach loopAnimation(waits[i], { duration: IA_MOTION.gpuSlots * IA_MOTION.gpuSlotSeconds })}
          />
        {/if}
      {:else}
        <rect x={cellX(i)} y={cellY(i)} width={K.cell} height={K.cell * 0.75} fill="none" stroke={theme.dashed} stroke-dasharray="3 3" />
      {/if}
    {/each}
    <g font-size="12" fill={theme.ink}>
      <text x={K.x} y={campusBottom + 24}>
        {t.ia.gpus(formatCount(stats.gpus))} · {t.ia.precisionNames[stats.precision]} · {t.ia.interconnectNames[stats.interconnect]}
      </text>
      {#if perCell > 1}
        <text x={K.x} y={campusBottom + 42} font-size="10" fill={theme.textMuted}>{t.ia.perCell(formatCount(perCell))}</text>
      {/if}
    </g>
    <rect x={K.x} y={campusBottom + 54} width={(K.columns - 1) * K.gap + K.cell} height="10" fill="none" stroke={theme.ink} stroke-opacity="0.7" />
    <rect x={K.x + 1} y={campusBottom + 55} width={((K.columns - 1) * K.gap + K.cell - 2) * runShare} height="8" fill={C.blue} />
    <g font-size="11" fill={theme.textMuted}>
      <text x={K.x} y={campusBottom + 82}>{t.ia.run(formatDays(stats.trainingDays))}</text>
      <text x={K.x} y={campusBottom + 102}>{t.ia.power(formatPower(stats.powerMw))}</text>
    </g>
  </g>

  <g class="aparece" font-family="Caveat, cursive" font-weight="500" font-size="23" fill={theme.ink}>
    <text x={K.x} y={campusBottom + 148}>{t.ia.note[0]}</text>
    <text x={K.x} y={campusBottom + 174}>{t.ia.note[1]}</text>
  </g>

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-size="11" fill={theme.ink}>1 km</text>
    <g fill="none" stroke={C.red} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .papel {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  /* Shown and placed only by their animations. */
  .pisca,
  .pena {
    opacity: 0;
  }
  .peso {
    transition: transform 0.25s;
  }
  .peso.parado {
    transition: none;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
