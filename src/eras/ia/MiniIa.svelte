<!--
  Era 7 in the mini window: the loss × compute chart, small, with the
  frontier of the architecture of now, the floor and the run of now, drawn by
  the same pen as the big drawing.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { frontier, xOf, yOf } from './chart';
  import { formatLoss, formatSize } from './describe';
  import { scriptRunning } from './logic';
  import { loopAnimation } from '../../ui/loop-animation';
  import { penCycle, penTrace, runCurve } from './motion';
  import type { IaStats } from './stats';
  import { IA_COLORS as C, iaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: IaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(scriptRunning(gameState));
  const G = { x: 20, y: 8, width: 250, height: 70 };
  const px = (ops: number) => G.x + xOf(ops) * G.width;
  const py = (loss: number) => G.y + (1 - yOf(loss)) * G.height;
  const line = $derived(
    frontier(stats.architectureFactor, 21)
      .map(([ops, loss], i) => `${i === 0 ? 'M' : 'L'}${px(ops).toFixed(1)} ${py(loss).toFixed(1)}`)
      .join(' '),
  );
  const animate = $derived(running && !reduceMotion);
  const cycle = $derived(penCycle(stats.trainingDays));
  const trace = $derived(penTrace(runCurve(stats.params, stats.tokens, stats.architectureFactor), px, py, cycle));
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.2" />
  <line x1={G.x} y1={G.y + G.height - 1} x2={G.x + G.width} y2={G.y + G.height - 1} stroke={C.red} stroke-dasharray="5 4" />
  <path d={line} fill="none" stroke={C.blue} stroke-width="1.8" />
  {#if running}
    <path
      d={trace.d}
      fill="none"
      stroke={C.red}
      stroke-width="1.6"
      stroke-dasharray={animate ? `${trace.length} ${trace.length}` : undefined}
      {@attach loopAnimation(trace.line, { duration: cycle.seconds, enabled: animate })}
    />
  {/if}
  <circle cx={px(stats.trainingOps)} cy={py(stats.loss)} r="5" fill={C.red} />
  {#if animate}
    <circle class="pena" r="3" fill={theme.ink} {@attach loopAnimation(trace.nib, { duration: cycle.seconds })} />
  {/if}
  <text x="14" y="100" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.ia.mini(formatLoss(stats.loss), t.ia.params(formatSize(stats.params))) : t.ia.noScript}
  </text>
</svg>

<style>
  /* Shown and placed only by its animation. */
  .pena {
    opacity: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
