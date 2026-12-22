<!--
  Era 8 drawing: a printed city map, the first of the cartography act.

  - On the left, the map. The city grows from the center, one block at a time
    until all of them are taken; then every block holds more homes. The river,
    the park, the plants by the river and the fiber along the streets.
  - Top right, the lamp posts (the click target before the photocell relay:
    "tu acendes os postes") and the batteries.
  - The day hour by hour: what the city asks for, split into what the plants
    give, what the batteries carry from dawn, and what stays in the dark. The
    dashed line is the plants' limit: the evening peak goes over it.
  - The latency: the last mile plus the way to the computing, in one bar.
  - Motion (motion.ts): a day every 16 s. The night falls, the homes light
    up, the groups without power go dark in turns, the cursor walks the chart,
    the batteries fill and empty, and packets go from the computing to the
    homes as slowly as the latency says. With reduced motion the map stops at
    19 h, the peak.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { formatCount } from '../datacenter/describe';
  import { slotKeyframes } from '../shared-motion';
  import { formatDark, formatMs, formatMw, serviceName } from './describe';
  import {
    BLOCK_HEIGHT,
    BLOCK_WIDTH,
    BLOCKS,
    cellX,
    cellY,
    CIDADE_LAYOUT as L,
    cityBlocks,
    DATACENTER_CELL,
    MAP_HEIGHT,
    MAP_WIDTH,
    PLANT_CELL,
    RIVER_CELLS,
  } from './layout';
  import { relayWorking } from './logic';
  import {
    chargeKeyframes,
    CIDADE_MOTION as M,
    cursorKeyframes,
    darkSlots,
    groupIsDark,
    LAMP_ON,
    LAMP_SECONDS,
    lightSlots,
    nightKeyframes,
    roundTrip,
    tripSeconds,
  } from './motion';
  import type { CidadeStats } from './stats';
  import { CIDADE_COLORS as C, cidadeTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: CidadeStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(relayWorking(gameState));
  const animate = $derived(running && !reduceMotion);
  const { map: P, lamps: LP, battery: BT, day: G, latency: LT } = L;
  const PEAK_HOUR = 19;
  const DEEPEST_NIGHT = 0.5;

  // ---- the map: the blocks in groups that light up and go dark together
  const city = $derived(cityBlocks(stats.homes));
  const groups = $derived(
    Array.from({ length: M.groups }, (_, group) => ({
      group,
      blocks: BLOCKS.slice(0, city.count).filter((_, i) => i % M.groups === group),
      lights: slotKeyframes(lightSlots(group, stats.hours)),
      dark: slotKeyframes(darkSlots(group, stats.hours)),
      darkAtPeak: groupIsDark(group, PEAK_HOUR, stats.hours[PEAK_HOUR].dark),
    })),
  );
  const blackouts = $derived(stats.darkHours > 1 / 60);
  const river = `M${cellX(RIVER_CELLS[0].column) + BLOCK_WIDTH / 2} ${P.y - 6} ${RIVER_CELLS.map(
    (cell) => `L${cellX(cell.column) + BLOCK_WIDTH / 2} ${cellY(cell.row) + BLOCK_HEIGHT / 2}`,
  ).join(' ')} L${cellX(RIVER_CELLS.at(-1)!.column) + BLOCK_WIDTH / 2} ${P.y + MAP_HEIGHT + 6}`;
  /** The middle of the street above a row, or left of a column. */
  const streetY = (row: number) => cellY(row) - P.street / 2;
  const streetX = (column: number) => cellX(column) - P.street / 2;

  // ---- packets: from the computing, along the streets, to a home and back
  const homesOf = [
    { row: 1, column: 5 },
    { row: 5, column: 8 },
    { row: 7, column: 3 },
    { row: 2, column: 8 },
  ];
  const packets = $derived(
    homesOf.map((home, i) => {
      const end = [streetX(home.column), cellY(home.row) + BLOCK_HEIGHT / 2] as const;
      // each step of the edge brings the computing closer to the home
      const from = [
        { x: P.x - 14, row: 6 },
        { x: streetX(DATACENTER_CELL.column + 1), row: DATACENTER_CELL.row },
        { x: streetX(home.column + 2), row: home.row },
        { x: streetX(home.column + 1), row: home.row },
      ][stats.edge];
      const path = [[from.x, streetY(from.row)], [end[0], streetY(from.row)], end] as const;
      const seconds = tripSeconds(stats.latencyMs);
      return { path, frames: roundTrip(path), seconds, delay: (-seconds * i) / homesOf.length };
    }),
  );
  const fiber = [
    `M${P.x - 14} ${streetY(6)} H${P.x + MAP_WIDTH}`,
    `M${streetX(3)} ${streetY(6)} V${P.y}`,
    `M${streetX(8)} ${streetY(6)} V${P.y}`,
    `M${streetX(6)} ${streetY(6)} V${P.y + MAP_HEIGHT}`,
  ];
  const antennas = [
    { row: 1, column: 3 },
    { row: 1, column: 8 },
    { row: 8, column: 6 },
    { row: 4, column: 13 },
  ];

  // ---- the lamp posts
  const posts = Array.from({ length: LP.posts }, (_, i) => LP.x + 23 + (i * (LP.width - 46)) / (LP.posts - 1));
  const clicked = $derived((clicks - 1 + LP.posts) % LP.posts);
  const streetLight = slotKeyframes(Array.from({ length: 48 }, (_, i) => i / 2 >= 18 || i / 2 < 6.5));

  // ---- the day's chart
  const top = $derived(Math.max(stats.peakMw, Math.min(stats.plantsMw, stats.peakMw * 1.6)) * 1.08);
  const barWidth = G.width / 24;
  const barY = (mw: number) => G.y + G.height - (mw / top) * G.height;
  const bars = $derived(
    stats.hours.map((hour, h) => {
      const x = G.x + h * barWidth + 1.5;
      const width = barWidth - 3;
      const served = hour.plants + hour.battery;
      return {
        h,
        x,
        width,
        plants: { y: barY(hour.plants), height: (hour.plants / top) * G.height },
        battery: { y: barY(served), height: (hour.battery / top) * G.height },
        dark: { y: barY(hour.demand), height: ((hour.demand - served) / top) * G.height },
      };
    }),
  );
  const plantsY = $derived(barY(Math.min(stats.plantsMw, top)));
  const legend = [
    { key: 'plants', fill: C.blue },
    { key: 'battery', fill: C.green },
    { key: 'dark', fill: C.red },
  ] as const;

  // ---- the latency bar: 80 ms is the whole width
  const FULL_MS = 80;
  const lastMileWidth = $derived((stats.lastMileMs / FULL_MS) * LT.width);
  const edgeWidth = $derived((stats.edgeMs / FULL_MS) * LT.width);
</script>

<svg
  class="mapa"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.cidade.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
  font-family="Martian Mono, monospace"
>
  <defs>
    <clipPath id="cidade-mapa"><rect x={P.x - 8} y={P.y - 8} width={MAP_WIDTH + 16} height={MAP_HEIGHT + 16} /></clipPath>
    <pattern id="cidade-escuro" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="5" height="5" fill={C.night} />
      <line x1="0" y1="0" x2="0" y2="5" stroke={C.red} stroke-width="1.6" />
    </pattern>
  </defs>

  <!-- the map: frame, river, park, blocks -->
  <g class="aparece">
    <text x={P.x} y={P.y - 16} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.cidade.mapTitle}</text>
    <rect x={P.x - 8} y={P.y - 8} width={MAP_WIDTH + 16} height={MAP_HEIGHT + 16} fill={theme.paperLight} stroke={theme.ink} stroke-width="1.5" />
    <g clip-path="url(#cidade-mapa)">
      <path d={river} fill="none" stroke={C.water} stroke-width="26" stroke-linejoin="round" />
      <path d={river} fill="none" stroke={C.blue} stroke-opacity="0.5" stroke-width="1" stroke-linejoin="round" />
      <rect x={cellX(3)} y={cellY(2)} width={P.cellWidth + BLOCK_WIDTH} height={P.cellHeight + BLOCK_HEIGHT} rx="6" fill={C.park} />
      {#each BLOCKS as block, i (`${block.row}-${block.column}`)}
        {@const built = i < city.count}
        <rect
          x={cellX(block.column)}
          y={cellY(block.row)}
          width={BLOCK_WIDTH}
          height={BLOCK_HEIGHT}
          fill={built ? theme.track : 'none'}
          stroke={built ? theme.ink : theme.dashed}
          stroke-width={built ? 1 : 0.8}
          stroke-dasharray={built ? undefined : '3 4'}
        />
      {/each}
      <!-- the plants, by the river -->
      <g stroke={theme.ink} stroke-width="1.2" fill={theme.paperLight}>
        <rect x={cellX(PLANT_CELL.column)} y={cellY(PLANT_CELL.row) + 10} width={P.cellWidth + BLOCK_WIDTH} height={BLOCK_HEIGHT - 10} />
        <path d="M{cellX(PLANT_CELL.column) + 8} {cellY(PLANT_CELL.row) + 10} l3 -14 h8 l3 14 M{cellX(PLANT_CELL.column) + 32} {cellY(PLANT_CELL.row) + 10} l3 -14 h8 l3 14" />
        <!-- the city's datacenter -->
        <rect x={cellX(DATACENTER_CELL.column)} y={cellY(DATACENTER_CELL.row)} width={BLOCK_WIDTH} height={BLOCK_HEIGHT} fill={stats.edge >= 1 ? theme.ink : 'none'} stroke-dasharray={stats.edge >= 1 ? undefined : '3 4'} />
      </g>
      <!-- the night over the map -->
      {#if running}
        <rect
          class="noite"
          x={P.x - 8}
          y={P.y - 8}
          width={MAP_WIDTH + 16}
          height={MAP_HEIGHT + 16}
          fill={C.night}
          opacity={animate ? 0 : DEEPEST_NIGHT}
          {@attach loopAnimation(nightKeyframes(DEEPEST_NIGHT), { duration: M.daySeconds, enabled: animate })}
        />
      {/if}
      <!-- the homes: lit in the evening, hatched in red while in the dark -->
      {#each groups as g (g.group)}
        <g
          class="luzes"
          fill={C.light}
          opacity={running && !animate && !g.darkAtPeak ? 1 : 0}
          {@attach loopAnimation(g.lights, { duration: M.daySeconds, enabled: animate })}
        >
          {#each g.blocks as block (`${block.row}-${block.column}`)}
            <rect x={cellX(block.column) + 4} y={cellY(block.row) + 4} width={BLOCK_WIDTH - 8} height={BLOCK_HEIGHT - 8} />
          {/each}
        </g>
        {#if blackouts}
          <g
            class="apagao"
            fill="url(#cidade-escuro)"
            opacity={running && !animate && g.darkAtPeak ? 1 : 0}
            {@attach loopAnimation(g.dark, { duration: M.daySeconds, enabled: animate })}
          >
            {#each g.blocks as block (`${block.row}-${block.column}`)}
              <rect x={cellX(block.column)} y={cellY(block.row)} width={BLOCK_WIDTH} height={BLOCK_HEIGHT} />
            {/each}
          </g>
        {/if}
      {/each}
      <!-- the last mile: copper dashed, cable thin, fiber red; antennas with 5G -->
      {#each fiber as d (d)}
        <path
          {d}
          fill="none"
          stroke={stats.lastMile >= 2 ? C.red : theme.textMuted}
          stroke-width={stats.lastMile >= 2 ? 2.4 : 1.6}
          stroke-dasharray={stats.lastMile === 0 ? '2 4' : undefined}
        />
      {/each}
      {#if stats.lastMile >= 3}
        {#each antennas as a (`${a.row}-${a.column}`)}
          <g class="aparece" stroke={C.red} fill="none" stroke-width="1.6">
            <circle cx={streetX(a.column)} cy={streetY(a.row)} r="4" fill={C.red} />
            <circle cx={streetX(a.column)} cy={streetY(a.row)} r="11" />
            <circle cx={streetX(a.column)} cy={streetY(a.row)} r="18" stroke-opacity="0.6" />
          </g>
        {/each}
      {/if}
      {#if animate}
        {#each packets as packet, i (i)}
          <rect
            class="pacote"
            x="-4"
            y="-4"
            width="8"
            height="8"
            fill={theme.paperLight}
            stroke={theme.ink}
            stroke-width="1.5"
            {@attach loopAnimation(packet.frames, { duration: packet.seconds, delay: packet.delay })}
          />
        {/each}
      {/if}
    </g>
    <g font-size="12" fill={theme.ink}>
      <text x={P.x} y={P.y + MAP_HEIGHT + 32}>{t.cidade.homes(formatCount(stats.homes))}</text>
      <text x={P.x} y={P.y + MAP_HEIGHT + 50} font-size="10" fill={theme.textMuted}>{t.cidade.perBlock(formatCount(city.perBlock))}</text>
      <text x={P.x + MAP_WIDTH} y={P.y + MAP_HEIGHT + 32} text-anchor="end">{t.cidade.plantsLine(formatMw(stats.plantsMw))}</text>
      {#if stats.services > 0}
        <text x={P.x + MAP_WIDTH} y={P.y + MAP_HEIGHT + 50} text-anchor="end" font-size="10" fill={theme.textMuted}>{t.cidade.newest(serviceName(stats.services))}</text>
      {/if}
    </g>
  </g>

  <!-- the lamp posts: the click target before the relay -->
  <g class="aparece">
    <text x={LP.x} y={LP.y - 8} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.cidade.lamps}</text>
    <rect x={LP.x} y={LP.y} width={LP.width} height={LP.height} rx="3" fill={C.night} stroke={theme.ink} stroke-width="1.5" />
    <line x1={LP.x + 6} y1={LP.y + LP.height - 12} x2={LP.x + LP.width - 6} y2={LP.y + LP.height - 12} stroke={theme.dashed} />
    {#each posts as x, i (i)}
      <path d="M{x} {LP.y + LP.height - 12} V{LP.y + 26} q0 -8 9 -8" fill="none" stroke={theme.paper} stroke-width="2" />
      <circle cx={x + 11} cy={LP.y + 21} r="5" fill="none" stroke={theme.paper} stroke-width="1.5" />
      {#if running}
        <g class="poste" fill={C.light} opacity={animate ? 0 : 1} {@attach loopAnimation(streetLight, { duration: M.daySeconds, enabled: animate })}>
          <circle cx={x + 11} cy={LP.y + 21} r="5" />
          <path d="M{x + 7} {LP.y + 27} L{x - 4} {LP.y + LP.height - 13} H{x + 26} L{x + 15} {LP.y + 27} Z" fill-opacity="0.28" />
        </g>
      {/if}
    {/each}
    {#key clicks}
      {#if clicks > 0}
        <g class="pisca" fill={C.light} {@attach playOnce(LAMP_ON, { duration: LAMP_SECONDS, enabled: !reduceMotion })}>
          <circle cx={posts[clicked] + 11} cy={LP.y + 21} r="6" />
          <path d="M{posts[clicked] + 7} {LP.y + 27} L{posts[clicked] - 4} {LP.y + LP.height - 13} H{posts[clicked] + 26} L{posts[clicked] + 15} {LP.y + 27} Z" fill-opacity="0.4" />
        </g>
      {/if}
    {/key}
  </g>

  <!-- the batteries -->
  <g class="aparece">
    <text x={BT.x} y={LP.y - 8} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.cidade.batteries}</text>
    {#if stats.battery > 0}
      <rect x={BT.x} y={BT.y} width={BT.width} height={BT.height} rx="3" fill={theme.paperLight} stroke={theme.ink} stroke-width="1.5" />
      <rect x={BT.x + BT.width + 1} y={BT.y + 10} width="6" height={BT.height - 20} fill={theme.ink} />
      <g transform="translate({BT.x + 3} {BT.y + 3})">
        <rect
          class="carga"
          x="0"
          y="0"
          width={BT.width - 6}
          height={BT.height - 6}
          fill={C.green}
          style:transform="scaleX({stats.hours[PEAK_HOUR].charge})"
          {@attach loopAnimation(chargeKeyframes(stats.hours), { duration: M.daySeconds, enabled: animate })}
        />
      </g>
      <text x={BT.x} y={BT.y + BT.height + 18} font-size="11" fill={theme.ink}>{t.cidade.storage(formatMw(stats.storageMwh))}</text>
    {:else}
      <rect x={BT.x} y={BT.y} width={BT.width} height={BT.height} rx="3" fill="none" stroke={theme.dashed} stroke-dasharray="4 4" />
      <text x={BT.x} y={BT.y + BT.height + 18} font-size="11" fill={theme.textMuted}>{t.cidade.noBatteries}</text>
    {/if}
  </g>

  <!-- the day, hour by hour -->
  <g class="aparece">
    <text x={G.x} y={G.y - 14} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.cidade.dayTitle}</text>
    {#each bars as bar (bar.h)}
      <rect x={bar.x} y={bar.plants.y} width={bar.width} height={Math.max(0, bar.plants.height)} fill={C.blue} />
      {#if bar.battery.height > 0.2}<rect x={bar.x} y={bar.battery.y} width={bar.width} height={bar.battery.height} fill={C.green} />{/if}
      {#if bar.dark.height > 0.2}<rect x={bar.x} y={bar.dark.y} width={bar.width} height={bar.dark.height} fill={C.red} />{/if}
    {/each}
    <line x1={G.x} y1={G.y + G.height} x2={G.x + G.width} y2={G.y + G.height} stroke={theme.ink} stroke-width="1.5" />
    <line x1={G.x} y1={plantsY} x2={G.x + G.width} y2={plantsY} stroke={theme.ink} stroke-dasharray="6 4" />
    {#each [0, 6, 12, 18, 24] as h (h)}
      <text x={G.x + h * barWidth} y={G.y + G.height + 17} text-anchor={h === 0 ? 'start' : h === 24 ? 'end' : 'middle'} font-size="10" fill={theme.textMuted}>{t.cidade.hour(h)}</text>
    {/each}
    {#if animate}
      <line class="cursor" x1={G.x} y1={G.y - 4} x2={G.x} y2={G.y + G.height + 4} stroke={theme.inkStrong} stroke-width="2" {@attach loopAnimation(cursorKeyframes(G.width), { duration: M.daySeconds })} />
    {/if}
    {#each legend as item, i (item.key)}
      <rect x={G.x + i * 118} y={G.y + G.height + 28} width="10" height="10" fill={item.fill} />
      <text x={G.x + 16 + i * 118} y={G.y + G.height + 37} font-size="10" fill={theme.ink}>{t.cidade.legend[item.key]}</text>
    {/each}
    <text x={G.x} y={G.y + G.height + 60} font-size="12" fill={theme.ink}>
      {t.cidade.peak(formatMw(stats.peakMw))}
    </text>
    <text x={G.x + G.width} y={G.y + G.height + 60} text-anchor="end" font-size="12" fill={blackouts ? C.red : C.green}>
      {blackouts ? t.cidade.dark(formatDark(stats.darkHours)) : t.cidade.allLit}
    </text>
  </g>

  <!-- the latency: last mile + way to the computing -->
  <g class="aparece">
    <text x={LT.x} y={LT.y - 10} font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.cidade.latencyTitle}</text>
    <text x={LT.x + LT.width} y={LT.y - 10} text-anchor="end" font-size="12" fill={theme.ink}>{formatMs(stats.latencyMs)}</text>
    <rect x={LT.x} y={LT.y} width={LT.width} height={LT.height} fill="none" stroke={theme.dashed} />
    <rect class="barra" x={LT.x} y={LT.y} width={lastMileWidth} height={LT.height} fill={C.red} />
    <rect class="barra" x={LT.x + lastMileWidth} y={LT.y} width={edgeWidth} height={LT.height} fill={C.blue} />
    <g font-size="11" fill={theme.ink}>
      <rect x={LT.x} y={LT.y + 26} width="10" height="10" fill={C.red} />
      <text x={LT.x + 16} y={LT.y + 35}>{t.cidade.lastMile(t.cidade.lastMileNames[stats.lastMile], formatMs(stats.lastMileMs))}</text>
      <rect x={LT.x} y={LT.y + 46} width="10" height="10" fill={C.blue} />
      <text x={LT.x + 16} y={LT.y + 55}>{t.cidade.edge(t.cidade.edgeNames[stats.edge], formatMs(stats.edgeMs))}</text>
    </g>
  </g>

  <g class="aparece" font-family="Caveat, cursive" font-weight="500" font-size="23" fill={theme.ink}>
    <text x={LT.x} y={LT.y + 98}>{t.cidade.note[0]}</text>
    <text x={LT.x} y={LT.y + 124}>{t.cidade.note[1]}</text>
  </g>

  <!-- scale bar and north -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-size="11" fill={theme.ink}>1 km</text>
    <g transform="translate(1106 604)" stroke={theme.ink} stroke-width="1.2"><path d="M0 12 V-14" /><path d="M0 -18 L-5 -6 H5 Z" fill={theme.ink} /><text y="26" text-anchor="middle" font-size="11" fill={theme.ink} stroke="none">N</text></g>
  </g>
</svg>

<style>
  .mapa {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  .pisca {
    opacity: 0;
  }
  .carga {
    transform-origin: 0 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
