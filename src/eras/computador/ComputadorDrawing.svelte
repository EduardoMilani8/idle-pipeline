<!--
  Era 4 drawing: the circuit board (green solder mask, copper traces, white
  silkscreen), the first dark era.

  - The CPU from Era 2 in its socket, the RAM sticks (empty slots dashed), the
    disk of the current generation (tape, floppy, hard disk, SSD) and the
    video card, joined by copper traces.
  - The terminal: the programs in memory, one running and the others waiting
    for the disk, the operating system, and the CPU utilization (1 − pⁿ).
  - The keyboard: "tu és o usuário".
  - Motion (stage 3): the scheduler at work. In the terminal each program is
    running, ready or waiting for the disk, slot by slot, and the CPU lights
    up when it runs something (busy 1 − pⁿ of the time on average). The disk
    turns, and a click presses a key. Nothing moves with reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatDecimal, formatHz, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { readBoot, readTapeout } from '../pieces';
  import { COMPUTADOR_BALANCE as B } from './balance';
  import { formatKb, programName } from './describe';
  import { COMPUTADOR_LAYOUT as L } from './layout';
  import { COMPUTADOR, monitorRunning } from './logic';
  import type { ComputadorStats } from './stats';
  import { COMPUTADOR_COLORS as C, computadorTheme as theme } from './theme';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { BLINK, COMPUTADOR_MOTION as M, cpuBusy, KEY_PRESS, schedule, SEEK, slotKeyframes, SPIN } from './motion';

  interface Props {
    state: GameState;
    stats: ComputadorStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(monitorRunning(gameState));
  const cpuPiece = $derived(readTapeout(gameState.results));
  const bootPiece = $derived(readBoot(gameState.results));
  const ramLevel = $derived(gameState.levels[COMPUTADOR.ram] ?? 0);
  const videoLevel = $derived(gameState.levels[COMPUTADOR.video] ?? 0);
  const { cpu, ram, disk, video, terminal: T, keyboard: K } = L;

  /** Sticks in the slots: one more per RAM level, up to the four slots. */
  const sticks = $derived(Math.min(ram.slots, ramLevel + 1));
  const slotX = (i: number) => ram.x + i * ram.gap;

  // ---- motion: the scheduler, slot by slot
  const animate = $derived(running && !reduceMotion);
  const CYCLE = M.slots * M.slotSeconds;
  const states = $derived(schedule(stats.waitShare, Math.min(stats.programs, 8)));
  const busyFrames = $derived(slotKeyframes(cpuBusy(states)));
  const frames = $derived(
    states.map((row) => ({
      running: slotKeyframes(row.map((s) => s === 'running')),
      ready: slotKeyframes(row.map((s) => s === 'ready')),
      disk: slotKeyframes(row.map((s) => s === 'disk')),
    })),
  );

  // ---- clicks: a key pressed on the keyboard
  let pressed: { id: number; key: number }[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      pressed = [...untrack(() => pressed).slice(-4), { id: count, key: (count * 7) % 36 }];
      setTimeout(() => (pressed = pressed.filter((p) => p.id !== count)), 400);
    }
    lastClicks = count;
  });
  const keyX = (key: number) => K.x + 14 + (key % 12) * 19;
  const keyY = (key: number) => K.y + 12 + Math.floor(key / 12) * 18;

  /** The programs in memory, newest first. */
  const rows = $derived(
    Array.from({ length: Math.min(stats.programs, 8) }, (_, i) => programName(Math.max(0, stats.programLevel - i))),
  );
</script>

<svg
  class="placa"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.computador.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
>
  <!-- copper traces -->
  <g class="aparece" fill="none" stroke={C.copper} stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M{cpu.x + cpu.size} {cpu.y + 60} H{ram.x}" />
    <path d="M{cpu.x + cpu.size} {cpu.y + 90} H{ram.x}" />
    <path d="M{cpu.x + cpu.size} {cpu.y + 120} H{ram.x}" />
    <path d="M{cpu.x + 70} {cpu.y + cpu.size} V{disk.y - 30} H{disk.x + 40} V{disk.y}" />
    <path d="M{cpu.x + 100} {cpu.y + cpu.size} V{disk.y - 20} H{disk.x + 70} V{disk.y}" />
    <path d="M{cpu.x + cpu.size - 20} {cpu.y + cpu.size} V{video.y + 30} H{video.x}" />
    <path d="M{slotX(ram.slots - 1) + ram.width} {ram.y + 70} H{T.x}" />
    <path d="M{slotX(ram.slots - 1) + ram.width} {ram.y + 110} H{T.x}" />
    <path d="M{K.x + K.width / 2} {T.y + T.height} V{K.y}" />
  </g>

  <!-- the CPU from Era 2, in its socket -->
  <g class="aparece">
    <text x={cpu.x} y={cpu.y - 12} font-family="Martian Mono, monospace" font-size="11" letter-spacing="1.2" fill={theme.textMuted}>{t.computador.cpu}</text>
    <rect x={cpu.x} y={cpu.y} width={cpu.size} height={cpu.size} rx="6" fill={C.chip} stroke={theme.ink} stroke-width="2" />
    <rect x={cpu.x + 20} y={cpu.y + 20} width={cpu.size - 40} height={cpu.size - 40} rx="4" fill="none" stroke={C.gold} stroke-width="1.5" />
    {#if animate}
      <!-- lit while it runs a program -->
      <rect
        class="pisca"
        x={cpu.x + 20}
        y={cpu.y + 20}
        width={cpu.size - 40}
        height={cpu.size - 40}
        rx="4"
        fill={C.gold}
        fill-opacity="0.16"
        stroke={C.gold}
        stroke-width="3"
        {@attach loopAnimation(busyFrames, { duration: CYCLE })}
      />
    {/if}
    <g fill="none" stroke={theme.textMuted} stroke-width="1.2">
      <rect x={cpu.x + 32} y={cpu.y + 32} width="44" height="22" />
      <rect x={cpu.x + 82} y={cpu.y + 32} width="56" height="22" />
      {#each [0, 1, 2, 3, 4] as i (i)}<rect x={cpu.x + 32 + i * 22} y={cpu.y + 64} width="18" height="20" />{/each}
      <rect x={cpu.x + 32} y={cpu.y + 94} width="50" height="40" />
      <path d="M{cpu.x + 94} {cpu.y + 96} h16 l5 6 l5 -6 h16 l-10 30 h-22 z" />
    </g>
    {#if cpuPiece || bootPiece}
      <!-- A halo in the board's colour: the traces pass under the label, as under silkscreen. -->
      <text
        x={cpu.x}
        y={cpu.y + cpu.size + 22}
        font-family="Martian Mono, monospace"
        font-size="10"
        fill={theme.textMuted}
        stroke={theme.paper}
        stroke-width="5"
        stroke-linejoin="round"
        paint-order="stroke"
      >
        {cpuPiece && bootPiece
          ? t.computador.cpuSpecs(formatHz(cpuPiece.clockHz), t.memoria.cycles(formatDecimal(bootPiece.averageCycles, 2)))
          : cpuPiece
            ? formatHz(cpuPiece.clockHz)
            : ''}
      </text>
    {/if}
  </g>

  <!-- RAM: the sticks bought, the empty slots dashed -->
  <g class="aparece">
    <text x={ram.x} y={ram.y - 12} font-family="Martian Mono, monospace" font-size="11" letter-spacing="1.2" fill={theme.textMuted}>
      {t.computador.ram(formatKb(stats.ramKb / (B.os.virtualRam[stats.os] ?? 1)))}
    </text>
    {#each Array.from({ length: ram.slots }, (_, i) => i) as i (i)}
      {#if i < sticks}
        <rect x={slotX(i)} y={ram.y} width={ram.width} height={ram.height} fill={C.stick} stroke={theme.ink} stroke-width="1.5" />
        {#each [0, 1, 2, 3] as c (c)}<rect x={slotX(i) + 5} y={ram.y + 20 + c * 40} width="16" height="22" fill={C.chip} />{/each}
        <rect x={slotX(i) + 6} y={ram.y + ram.height - 10} width="14" height="8" fill={C.gold} />
      {:else}
        <rect x={slotX(i)} y={ram.y} width={ram.width} height={ram.height} fill="none" stroke={theme.dashed} stroke-width="1.5" stroke-dasharray="5 4" />
      {/if}
    {/each}
    <text x={ram.x} y={ram.y + ram.height + 24} font-family="Martian Mono, monospace" font-size="10" fill={theme.textMuted}>{t.computador.fit(stats.programs)}</text>
  </g>

  <!-- the disk of this generation -->
  <g class="aparece">
    <text x={disk.x} y={disk.y - 12} font-family="Martian Mono, monospace" font-size="11" letter-spacing="1.2" stroke={theme.paper} stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill={theme.textMuted}>{t.computador.disks[stats.disk]}</text>
    <rect x={disk.x} y={disk.y} width={disk.width} height={disk.height} rx="6" fill={C.chip} stroke={theme.ink} stroke-width="2" />
    {#if stats.disk === 0}
      <!-- tape: two reels -->
      <g fill="none" stroke={theme.ink} stroke-width="1.6">
        {#each [45, 115] as cx (cx)}
          <g style:transform-origin="{disk.x + cx}px {disk.y + 52}px" {@attach loopAnimation(SPIN, { duration: 2.4, enabled: animate })}>
            <circle cx={disk.x + cx} cy={disk.y + 52} r="28" /><circle cx={disk.x + cx} cy={disk.y + 52} r="6" />
            <path d="M{disk.x + cx} {disk.y + 30} V{disk.y + 46} M{disk.x + cx - 19} {disk.y + 63} L{disk.x + cx - 5} {disk.y + 55} M{disk.x + cx + 19} {disk.y + 63} L{disk.x + cx + 5} {disk.y + 55}" />
          </g>
        {/each}
        <path d="M{disk.x + 45} {disk.y + 80} H{disk.x + 115}" />
      </g>
    {:else if stats.disk === 1}
      <!-- floppy -->
      <rect x={disk.x + 45} y={disk.y + 14} width="70" height="80" rx="3" fill={theme.paperLight} stroke={theme.ink} stroke-width="1.6" />
      <rect x={disk.x + 60} y={disk.y + 14} width="40" height="26" fill={C.platter} stroke={theme.ink} stroke-width="1.2" />
      <rect x={disk.x + 56} y={disk.y + 56} width="48" height="30" fill={theme.ink} />
    {:else if stats.disk === 2}
      <!-- hard disk: platter and read arm -->
      <circle cx={disk.x + 62} cy={disk.y + 55} r="40" fill={C.platter} stroke={theme.ink} stroke-width="1.5" />
      <g style:transform-origin="{disk.x + 62}px {disk.y + 55}px" {@attach loopAnimation(SPIN, { duration: 0.8, enabled: animate })}>
        <path d="M{disk.x + 62} {disk.y + 55} L{disk.x + 62} {disk.y + 20}" stroke={C.chip} stroke-width="2" stroke-opacity="0.5" />
      </g>
      <circle cx={disk.x + 62} cy={disk.y + 55} r="6" fill={C.chip} />
      <g style:transform-origin="{disk.x + 140}px {disk.y + 16}px" {@attach loopAnimation(SEEK, { duration: 0.9, enabled: animate })}>
        <path d="M{disk.x + 140} {disk.y + 16} L{disk.x + 86} {disk.y + 48}" stroke={theme.ink} stroke-width="4" stroke-linecap="round" />
      </g>
    {:else}
      <!-- SSD: flash chips -->
      {#each [0, 1, 2, 3] as i (i)}
        <rect
          x={disk.x + 18 + i * 32}
          y={disk.y + 30}
          width="24"
          height="50"
          fill={C.screen}
          stroke={C.gold}
          stroke-width="1"
          {@attach loopAnimation(BLINK, { duration: 0.6, delay: -i * 0.15, enabled: animate })}
        />
      {/each}
    {/if}
    <text x={disk.x} y={disk.y + disk.height + 22} font-family="Martian Mono, monospace" font-size="10" fill={theme.textMuted}>{t.computador.wait(formatPercent(stats.waitShare))}</text>
  </g>

  <!-- the video card -->
  <g class="aparece">
    <text x={video.x} y={video.y - 12} font-family="Martian Mono, monospace" font-size="11" letter-spacing="1.2" stroke={theme.paper} stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill={theme.textMuted}>{t.computador.video}</text>
    {#if videoLevel > 0}
      <rect x={video.x} y={video.y} width={video.width} height={video.height} rx="4" fill={C.chip} stroke={theme.ink} stroke-width="1.5" />
      <circle cx={video.x + 40} cy={video.y + 35} r="22" fill="none" stroke={theme.ink} stroke-width="1.5" />
      {#each Array.from({ length: videoLevel }, (_, i) => i) as i (i)}<rect x={video.x + 76 + (i % 2) * 22} y={video.y + 14 + Math.floor(i / 2) * 22} width="16" height="16" fill={C.gold} />{/each}
    {:else}
      <rect x={video.x} y={video.y} width={video.width} height={video.height} rx="4" fill="none" stroke={theme.dashed} stroke-width="1.5" stroke-dasharray="5 4" />
    {/if}
  </g>

  <!-- the terminal: the programs in memory -->
  <g class="aparece" font-family="Martian Mono, monospace">
    <rect x={T.x} y={T.y} width={T.width} height={T.height} rx="8" fill={C.screen} stroke={theme.ink} stroke-width="2" />
    <text x={T.x + 20} y={T.y + 30} font-size="11" fill={theme.textMuted}>{t.computador.osLine(t.computador.os[stats.os], stats.maxPrograms)}</text>
    {#if running}
      <text x={T.x + 20} y={T.y + 60} font-size="10" fill={theme.textMuted}>{t.computador.program}</text>
      <text x={T.x + 220} y={T.y + 60} font-size="10" fill={theme.textMuted}>{t.computador.state}</text>
      {#each rows as name, i (i)}
        {#if animate && frames[i]}
          <!-- running, ready or waiting for the disk, slot by slot -->
          <rect class="pisca" x={T.x + 12} y={T.y + 70 + i * 22} width={T.width - 24} height="19" rx="3" fill={C.gold} fill-opacity="0.16" {@attach loopAnimation(frames[i].running, { duration: CYCLE })} />
          <text x={T.x + 20} y={T.y + 84 + i * 22} font-size="12" fill={theme.ink}>{name}</text>
          <text class="pisca" x={T.x + 220} y={T.y + 84 + i * 22} font-size="12" fill={theme.ink} {@attach loopAnimation(frames[i].running, { duration: CYCLE })}>{t.computador.running}</text>
          <text class="pisca" x={T.x + 220} y={T.y + 84 + i * 22} font-size="12" fill={theme.textMuted} {@attach loopAnimation(frames[i].ready, { duration: CYCLE })}>{t.computador.ready}</text>
          <text class="pisca" x={T.x + 220} y={T.y + 84 + i * 22} font-size="12" fill={theme.textMuted} {@attach loopAnimation(frames[i].disk, { duration: CYCLE })}>{t.computador.waiting}</text>
        {:else}
          <text x={T.x + 20} y={T.y + 84 + i * 22} font-size="12" fill={i === 0 ? theme.ink : theme.textMuted}>{name}</text>
          <text x={T.x + 220} y={T.y + 84 + i * 22} font-size="12" fill={i === 0 ? theme.ink : theme.textMuted}>{i === 0 ? t.computador.running : t.computador.waiting}</text>
        {/if}
      {/each}
      <text x={T.x + 20} y={T.y + T.height - 46} font-size="11" fill={C.gold}>
        {t.computador.utilization(formatDecimal(stats.waitShare, 2), stats.programs, formatPercent(stats.utilization))}
      </text>
      <rect x={T.x + 20} y={T.y + T.height - 32} width={T.width - 40} height="14" fill="none" stroke={theme.ink} stroke-width="1" />
      <rect x={T.x + 21} y={T.y + T.height - 31} width={(T.width - 42) * stats.utilization} height="12" fill={C.gold} />
    {:else}
      <text x={T.x + 20} y={T.y + 60} font-size="13" fill={theme.ink}>$ _</text>
    {/if}
  </g>

  <!-- the keyboard -->
  <g class="aparece">
    <rect x={K.x} y={K.y} width={K.width} height={K.height} rx="8" fill={C.chip} stroke={theme.ink} stroke-width="2" />
    <g stroke={theme.textMuted} stroke-width="1">
      {#each [0, 1, 2] as row (row)}
        {#each Array.from({ length: 12 }, (_, i) => i) as key (key)}
          <rect x={K.x + 14 + key * 19} y={K.y + 12 + row * 18} width="14" height="12" rx="2" fill="none" />
        {/each}
      {/each}
    </g>
  </g>

  {#each pressed as p (p.id)}
    <rect x={keyX(p.key)} y={keyY(p.key)} width="14" height="12" rx="2" fill={C.gold} pointer-events="none" {@attach playOnce(KEY_PRESS, { duration: 0.35 })} />
  {/each}

  {#if running}
    <text class="aparece" x="0" y="560" font-family="Caveat, cursive" font-weight="500" font-size="25" fill={theme.ink}>{t.computador.note}</text>
  {/if}

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>1 m</text>
    <g fill="none" stroke={C.copper} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .placa {
    position: absolute;
    overflow: visible;
  }
  .aparece {
    animation: aparece 0.8s 0.3s both;
  }
  /* Shown only in the slots its animation says. */
  .pisca {
    opacity: 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }
</style>
