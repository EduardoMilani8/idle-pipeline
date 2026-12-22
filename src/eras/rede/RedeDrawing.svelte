<!--
  Era 5 drawing: the office floor plan in cyanotype (white lines on Prussian
  blue), the second dark era.

  - The work room: desks with the computers bought (the rest of the row
    dashed), each row's cable down to the concentrator (bus, hub, switch,
    router), and the modem by the door with its line to the street.
  - The server room: the rack ("tu és o pacote": click it to carry a request
    by hand) and the queue in front of it, as long as the average queue
    (ρ ÷ (1 − ρ), Little's law).
  - On the right, the response time against the server's utilization: the
    knee of the M/M/1 queue, with a dot where the server is now. Under it,
    how busy the server and the cable are, and the satisfaction.
  - A blueprint title block in the corner.
  - Motion (stage 3): packets travel desk → row cable → concentrator →
    server, faster with faster cabling; on a shared cable (bus, hub) some
    collide halfway (✕), more the busier the cable. The queue grows and
    shrinks moment by moment (k or more waiting with chance ρᵏ: on average
    the formula's ρ ÷ (1 − ρ)), and the rack lights up while it serves. A
    click carries a request by hand from a desk to the server. Nothing moves
    with reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatDecimal } from '../../core/format';
  import { t } from '../../i18n';
  import { percent, serviceName } from './describe';
  import { REDE_LAYOUT as L } from './layout';
  import { cableRunning } from './logic';
  import type { RedeStats } from './stats';
  import { REDE_COLORS as C, redeTheme as theme } from './theme';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { slotKeyframes } from '../shared-motion';
  import { carriedKeyframes, collisionKeyframes, lostKeyframes, packetPlan, pathTrip, queueTimeline, REDE_MOTION, type Point } from './motion';

  interface Props {
    state: GameState;
    stats: RedeStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(cableRunning(gameState));
  const { building: B, desks: D, rack: R, queue: Q, concentrator: H, modem: M, chart: G, titleBlock: TB } = L;
  const shared = $derived(stats.topology < 2);

  // ---- desks: the computers bought, then the rest of their row dashed
  const deskX = (i: number) => D.x + (i % D.perRow) * D.gapX;
  const deskY = (i: number) => D.y + Math.floor(i / D.perRow) * D.gapY;
  const rowsUsed = $derived(Math.min(D.rows, Math.ceil(stats.computers / D.perRow)));
  const slots = $derived(Array.from({ length: rowsUsed * D.perRow }, (_, i) => i));
  const trunkY = (row: number) => D.y + row * D.gapY + D.height + L.trunkBelow;
  /** Where a row's cable starts: under its first desk. */
  const rowStart = (row: number) => deskX(row * D.perRow) + D.width / 2;

  // ---- the queue in front of the server
  // One packet per request waiting on average; a fraction shows as a faint one.
  const queued = $derived(Math.min(Q.max, Math.ceil(stats.queueLength - 0.05)));
  const overloaded = $derived(stats.serverUtilization >= 0.9);

  // ---- the response time curve: 1 ÷ (1 − ρ), from 1 (idle) to 10 (90%) up the axis
  const curveY = (rho: number) => G.y + G.height - (G.height * Math.min(1 / (1 - rho) - 1, 9)) / 9;
  const curve = Array.from({ length: 46 }, (_, i) => {
    const rho = (i / 45) * 0.9;
    return `${i === 0 ? 'M' : 'L'}${(G.x + rho * G.width).toFixed(1)} ${curveY(rho).toFixed(1)}`;
  }).join(' ');
  const dotRho = $derived(Math.min(stats.serverUtilization, 0.9));

  // ---- motion: the queue, moment by moment, and the rack serving
  const animate = $derived(running && !reduceMotion);
  const CYCLE = REDE_MOTION.slots * REDE_MOTION.slotSeconds;
  const timeline = $derived(queueTimeline(stats.serverUtilization));
  const slotFrames = $derived(Array.from({ length: Q.max }, (_, i) => slotKeyframes(timeline.map((n) => n > i))));
  const serving = $derived(slotKeyframes(timeline.map((n) => n >= 1)));

  // ---- motion: packets along the cables
  const serverEnd = $derived<Point[]>([
    [H.x + H.width, H.y + H.height / 2],
    [L.serverCableX, H.y + H.height / 2],
    [L.serverCableX, R.y + R.height - 24],
    [R.x + R.width, R.y + R.height - 24],
  ]);
  const packets = $derived(
    packetPlan(stats.computers, shared, stats.networkUtilization).map((plan, i, all) => {
      const row = Math.floor(plan.desk / D.perRow);
      const x = deskX(plan.desk) + D.width / 2;
      const start: Point[] = [
        [x, deskY(plan.desk) + D.height],
        [x, trunkY(row)],
      ];
      const points: Point[] = plan.collides
        ? [...start, [(x + L.riserX) / 2, trunkY(row)]]
        : [...start, [L.riserX, trunkY(row)], [L.riserX, H.y], ...serverEnd];
      const speed = REDE_MOTION.cableSpeed[stats.cabling] ?? REDE_MOTION.cableSpeed[0];
      const trip = pathTrip(points, speed, plan.collides ? REDE_MOTION.collisionHoldSeconds : 0);
      return { ...plan, i, end: points.at(-1)!, trip, delay: (-i / all.length) * trip.seconds };
    }),
  );

  // ---- clicks: a request carried by hand, from a desk to the server
  const CLICK_SECONDS = 0.6;
  const CARRIED = carriedKeyframes([deskX(0) + D.width / 2, deskY(0) + D.height / 2], [R.x + R.width / 2, R.y + R.height / 2]);
  let carried: number[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      carried = [...untrack(() => carried).slice(-4), count];
      setTimeout(() => (carried = carried.filter((c) => c !== count)), CLICK_SECONDS * 1000);
    }
    lastClicks = count;
  });
</script>

<svg
  class="planta"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.rede.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <!-- the walls: double lines, a door to the server room and one to the street -->
  <g class="aparece" fill="none" stroke={theme.ink}>
    <rect x={B.x} y={B.y} width={B.width} height={B.height} stroke-width="5" />
    <rect x={B.x + 8} y={B.y + 8} width={B.width - 16} height={B.height - 16} stroke-width="1" />
    <path d="M{B.innerWall} {B.y + 8} V{B.doorY} M{B.innerWall} {B.doorY + 60} V{B.y + B.height - 8}" stroke-width="4" />
    <path d="M{B.innerWall} {B.doorY} A60 60 0 0 1 {B.innerWall + 60} {B.doorY + 60}" stroke-width="1" stroke-dasharray="3 4" />
    <path d="M{B.x} {M.y - 30} V{M.y + 30}" stroke={theme.paper} stroke-width="8" />
    <path d="M{B.x} {M.y - 30} A60 60 0 0 1 {B.x + 60} {M.y + 30}" stroke-width="1" stroke-dasharray="3 4" />
  </g>

  <!-- the work room -->
  <g class="aparece">
    <text x={D.x} y={D.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.rede.workRoom(stats.computers)}</text>
    {#each slots as i (i)}
      {#if i < stats.computers}
        <g fill="none" stroke={theme.ink} stroke-width="1.5">
          <rect x={deskX(i)} y={deskY(i)} width={D.width} height={D.height} />
          <rect x={deskX(i) + 13} y={deskY(i) + 6} width={D.width - 26} height={D.height - 18} />
          <path d="M{deskX(i) + 16} {deskY(i) + D.height - 6} H{deskX(i) + D.width - 16}" />
        </g>
      {:else}
        <rect x={deskX(i)} y={deskY(i)} width={D.width} height={D.height} fill="none" stroke={theme.dashed} stroke-width="1.2" stroke-dasharray="4 4" />
      {/if}
    {/each}
  </g>

  <!-- the cables: one per row, down to the concentrator, and on to the server -->
  {#if running}
    <g class="aparece" fill="none" stroke={theme.ink} stroke-width={shared ? 2.2 : 1.3} stroke-dasharray="7 4">
      {#each Array.from({ length: rowsUsed }, (_, r) => r) as row (row)}
        <path d="M{rowStart(row)} {trunkY(row)} H{L.riserX}" />
        {#each Array.from({ length: Math.min(D.perRow, stats.computers - row * D.perRow) }, (_, c) => c) as c (c)}
          <path d="M{deskX(row * D.perRow + c) + D.width / 2} {deskY(row * D.perRow + c) + D.height} V{trunkY(row)}" />
        {/each}
      {/each}
      <path d="M{L.riserX} {trunkY(0)} V{H.y}" />
      <path d="M{H.x + H.width} {H.y + H.height / 2} H{L.serverCableX} V{R.y + R.height - 24} H{R.x + R.width}" />
    </g>
    <!-- the concentrator, its ports -->
    <g class="aparece">
      <rect x={H.x} y={H.y} width={H.width} height={H.height} fill={theme.paper} stroke={theme.ink} stroke-width="1.5" />
      {#each [0, 1, 2, 3] as p (p)}<circle cx={H.x + 10 + p * 12} cy={H.y + H.height / 2} r="2.5" fill={theme.ink} />{/each}
      <text x={H.x + H.width} y={H.y + H.height + 18} text-anchor="end" font-size="10" letter-spacing="1" fill={theme.textMuted}>
        {t.rede.topology[stats.topology]} · {t.rede.cabling[stats.cabling]}
      </text>
    </g>
  {:else}
    <text class="aparece" x={D.x} y={trunkY(0) + 30} font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.ink}>{t.rede.noNetwork}</text>
  {/if}

  <!-- packets on the cables; on a shared cable some collide (✕) -->
  {#if animate}
    {#each packets as packet (packet.i)}
      <rect
        class="pisca"
        x="-5"
        y="-4"
        width="10"
        height="8"
        fill={C.packet}
        pointer-events="none"
        {@attach loopAnimation(packet.trip.keyframes, { duration: packet.trip.seconds, delay: packet.delay })}
        {@attach loopAnimation(packet.collides ? lostKeyframes(packet.trip.arrive) : [{ opacity: 1 }, { opacity: 1 }], { duration: packet.trip.seconds, delay: packet.delay })}
      />
      {#if packet.collides}
        <g
          class="pisca"
          stroke={C.overload}
          stroke-width="2.5"
          stroke-linecap="round"
          {@attach loopAnimation(collisionKeyframes(packet.trip.arrive), { duration: packet.trip.seconds, delay: packet.delay })}
        >
          <path d="M{packet.end[0] - 7} {packet.end[1] - 7} L{packet.end[0] + 7} {packet.end[1] + 7} M{packet.end[0] + 7} {packet.end[1] - 7} L{packet.end[0] - 7} {packet.end[1] + 7}" />
        </g>
      {/if}
    {/each}
  {/if}

  {#each carried as c (c)}
    <rect x="-6" y="-5" width="12" height="10" fill={C.packet} pointer-events="none" {@attach playOnce(CARRIED, { duration: CLICK_SECONDS })} />
  {/each}

  <!-- the modem by the door, once there is a router -->
  {#if stats.topology >= 3 || stats.internet > 0}
    <g class="aparece">
      <rect
        x={M.x}
        y={M.y}
        width={M.width}
        height={M.height}
        fill={theme.paper}
        stroke={stats.internet > 0 ? theme.ink : theme.dashed}
        stroke-width="1.5"
        stroke-dasharray={stats.internet > 0 ? undefined : '4 4'}
      />
      <path
        d="M{M.x} {M.y + M.height / 2} H{B.x - 34}"
        fill="none"
        stroke={stats.internet > 0 ? theme.ink : theme.dashed}
        stroke-width="1.5"
        stroke-dasharray="9 3 2 3"
      />
      <text x={B.x - 35} y={M.y - 8} font-size="9" letter-spacing="-0.4" fill={theme.textMuted}>← {t.rede.street}</text>
      <text x={M.x} y={M.y + M.height + 18} font-size="10" letter-spacing="1" fill={theme.textMuted} stroke={theme.paper} stroke-width="5" paint-order="stroke">{t.rede.internet[stats.internet]}</text>
      {#if stats.internet > 0}
        <path d="M{M.x + M.width} {M.y + M.height / 2} H{H.x}" fill="none" stroke={theme.ink} stroke-width="1.2" stroke-dasharray="7 4" />
      {/if}
    </g>
  {/if}

  <!-- the server room: the rack and its queue -->
  <g class="aparece">
    <text x={R.x} y={R.y - 12} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.rede.server}</text>
    <rect x={R.x} y={R.y} width={R.width} height={R.height} fill={theme.paper} stroke={theme.ink} stroke-width="2" />
    {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
      <path d="M{R.x + 10} {R.y + 20 + i * 20} H{R.x + R.width - 10}" stroke={theme.ink} stroke-width="1" />
      <circle cx={R.x + R.width - 18} cy={R.y + 12 + i * 20} r="2" fill={theme.ink} />
    {/each}
    {#if animate}
      <!-- the rack lit while it serves, and the queue moment by moment -->
      <rect
        class="pisca"
        x={R.x + 4}
        y={R.y + 4}
        width={R.width - 8}
        height={R.height - 8}
        fill={C.packet}
        fill-opacity="0.14"
        {@attach loopAnimation(serving, { duration: CYCLE })}
      />
      {#each slotFrames as frames, i (i)}
        <rect
          class="pisca"
          x={Q.x}
          y={Q.y + i * (Q.size + Q.gap)}
          width={Q.size}
          height={Q.size - 3}
          fill={overloaded ? C.overload : C.packet}
          {@attach loopAnimation(frames, { duration: CYCLE })}
        />
      {/each}
    {:else if running}
      {#each Array.from({ length: queued }, (_, i) => i) as i (i)}
        <rect
          x={Q.x}
          y={Q.y + i * (Q.size + Q.gap)}
          width={Q.size}
          height={Q.size - 3}
          fill={overloaded ? C.overload : C.packet}
          opacity={i === queued - 1 && stats.queueLength < queued - 0.5 ? 0.5 : 1}
        />
      {/each}
    {/if}
    {#if running}
      <text x={Q.x + Q.size + 14} y={Q.y + 10} font-size="10" fill={theme.ink}>{t.rede.queue(formatDecimal(stats.queueLength, 1))}</text>
      <text x={Q.x + Q.size + 14} y={Q.y + 26} font-size="10" fill={overloaded ? C.overload : theme.ink}>{t.rede.busy(percent(stats.serverUtilization))}</text>
    {/if}
  </g>

  <!-- the knee: response time against the server's utilization -->
  <g class="aparece">
    <text x={G.x} y={G.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.rede.chartTitle}</text>
    <path d="M{G.x} {G.y} V{G.y + G.height} H{G.x + G.width}" fill="none" stroke={theme.ink} stroke-width="1.2" />
    <path d={curve} fill="none" stroke={theme.ink} stroke-width="2" />
    <path d="M{G.x + 0.9 * G.width} {G.y} V{G.y + G.height}" stroke={theme.dashed} stroke-width="1" stroke-dasharray="3 4" />
    {#if running}
      <circle cx={G.x + dotRho * G.width} cy={curveY(dotRho)} r="6" fill={overloaded ? C.overload : C.packet} />
    {/if}
    <text x={G.x} y={G.y + G.height + 18} font-size="10" fill={theme.textMuted}>0%</text>
    <text x={G.x + 0.9 * G.width} y={G.y + G.height + 18} text-anchor="middle" font-size="10" fill={theme.textMuted}>90%</text>
    <text x={G.x + G.width / 2} y={G.y + G.height + 38} text-anchor="middle" font-size="10" fill={theme.textMuted}>{t.rede.chartAxis}</text>
    {#if running}
      <g font-size="11" fill={theme.ink}>
        <text x={G.x} y={G.y + G.height + 72}>{t.rede.busy(percent(stats.serverUtilization))} · {t.rede.response(formatDecimal(stats.responseSeconds, 2))}</text>
        <text x={G.x} y={G.y + G.height + 92}>{t.rede.satisfaction(percent(stats.satisfaction))}</text>
        <text x={G.x} y={G.y + G.height + 112} fill={theme.textMuted}>{t.rede.cableBusy(percent(stats.networkUtilization))}</text>
        <text x={G.x} y={G.y + G.height + 132} fill={theme.textMuted}>{t.rede.serviceLine(serviceName(stats.services))}</text>
      </g>
      <text x={G.x} y={G.y + G.height + 170} font-family="Caveat, cursive" font-weight="500" font-size="24" fill={theme.ink}>{t.rede.note}</text>
    {/if}
  </g>

  <!-- the blueprint's title block -->
  <g class="aparece" fill="none" stroke={theme.ink} stroke-width="1">
    <rect x={TB.x} y={TB.y} width={TB.width} height={TB.height} />
    <path d="M{TB.x} {TB.y + 36} H{TB.x + TB.width} M{TB.x} {TB.y + 72} H{TB.x + TB.width} M{TB.x + 150} {TB.y + 72} V{TB.y + TB.height}" />
    <g stroke="none">
      <text x={TB.x + 12} y={TB.y + 24} font-size="11" letter-spacing="1" fill={theme.ink}>{t.rede.titleBlock[0]}</text>
      <text x={TB.x + 12} y={TB.y + 60} font-size="10" fill={theme.textMuted}>{t.rede.titleBlock[1]}</text>
      <text x={TB.x + 12} y={TB.y + 96} font-size="10" fill={theme.textMuted}>{t.rede.titleBlock[2]}</text>
      <text x={TB.x + 162} y={TB.y + 96} font-size="10" fill={theme.textMuted}>{t.rede.titleBlock[3]}</text>
    </g>
  </g>

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-size="11" fill={theme.ink}>10 m</text>
    <g fill="none" stroke={C.packet} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .planta {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  /* Shown only by their animation (in its slots, or along a trip). */
  .pisca {
    opacity: 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
