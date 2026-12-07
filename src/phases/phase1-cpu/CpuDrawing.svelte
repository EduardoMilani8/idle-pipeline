<!--
  Phase 1 drawing: the processor in pencil. Coordinates come straight from the
  prototype (docs/design/referencias/tela-principal.dc.html).

  - Static lines go through the pencil filter (feTurbulence + feDisplacementMap).
  - On open, lines draw themselves (`traca`: stroke-dashoffset with pathLength=1).
  - Pieces not bought yet are dashed (`vazio`); when bought they draw in (`desenha`).
  - Animations follow the real stats (see motion.ts): the crystal pulses with
    the clock, instructions wait at IF for memory, then cross the stages.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import type { Stats } from '../../core/stats';
  import { t } from '../../i18n';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import { dataWidthBits, issueWidth, pipelineStages, registerCount } from './logic';
  import { ALU_KEYFRAMES, packetKeyframes, pipelineTiming, pulseSeconds, tokenKeyframes } from './motion';
  import { phase1Theme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: Stats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` is renamed here: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const stages = $derived(pipelineStages(gameState));
  const registers = $derived(registerCount(gameState));
  const bits = $derived(dataWidthBits(gameState));
  const issue = $derived(issueWidth(gameState));

  // ---- animation timing (from the real clock and memory efficiency)
  /** The clock runs on its own (after the crystal oscillator). */
  const running = $derived(stats.clockHz > 0);
  const animate = $derived(running && !reduceMotion);
  const pulse = $derived(pulseSeconds(stats.clockHz));
  const timing = $derived(pipelineTiming(stats.clockHz, stats.memEfficiency, stages));
  const tokenFrames = $derived(tokenKeyframes(timing.wait, timing.travel));
  const packetFrames = $derived(packetKeyframes(timing.wait));

  // ---- clicks on the crystal: each one is a clock tick that sends one
  // instruction through (and a quick trip to memory).
  const CLICK_SECONDS = 0.8;
  const CLICK_WAIT = 0.35;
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
  const clickTokenFrames = $derived(tokenKeyframes(CLICK_WAIT, timing.travel));
  const clickPacketFrames = packetKeyframes(CLICK_WAIT);
  const CRYSTAL_FLASH: Keyframe[] = [
    { opacity: 0 },
    { opacity: 1, offset: 0.15 },
    { opacity: 0 },
  ];

  /** Superscalar: two pipeline lines; with 4 per cycle, instructions go in pairs. */
  const tracks = $derived(issue > 1 ? [286, 300] : [292]);
  const pairs = $derived(issue >= 4);

  // Control cells that blink (column, row, phase), as in the prototype.
  const BLINKING_CELLS = [
    [400, 132, -0.1],
    [466, 132, -0.55],
    [576, 132, -0.9],
    [422, 148, -0.3],
    [510, 148, -0.75],
    [598, 148, -0.2],
    [378, 164, -0.65],
    [488, 164, -0.45],
    [554, 164, -0.05],
  ] as const;

  // Pipeline stage boxes: IF, ID, EX, MEM, WB.
  const STAGE_X = [194, 288, 382, 476, 570];

  // Register boxes R0–R7: R1 from 2 registers, R2–R3 from 4, R4–R7 from 8.
  const REGISTER_BOXES = [
    { x: 204, y: 392, from: 1 },
    { x: 258, y: 392, from: 2 },
    { x: 312, y: 392, from: 4 },
    { x: 366, y: 392, from: 4 },
    { x: 204, y: 444, from: 8 },
    { x: 258, y: 444, from: 8 },
    { x: 312, y: 444, from: 8 },
    { x: 366, y: 444, from: 8 },
  ];
  /** 16 and 32 registers: extra banks stacked behind the 8 boxes. */
  const banks = $derived(registers >= 32 ? 2 : registers >= 16 ? 1 : 0);

  // Data bus: one line per width level (4, 8, 16, 32, 64 bits).
  const BUS_Y = [266, 273, 280, 287, 294];
  const busLines = $derived(Math.log2(bits) - 1);

  // Static geometry, as in the prototype.
  const PINS =
    'M160 14V40M200 14V40M240 14V40M280 14V40M320 14V40M360 14V40M400 14V40M440 14V40M480 14V40M520 14V40M560 14V40M600 14V40M640 14V40' +
    'M160 580V606M200 580V606M240 580V606M280 580V606M320 580V606M360 580V606M400 580V606M440 580V606M480 580V606M520 580V606M560 580V606M600 580V606M640 580V606' +
    'M94 80H120M94 120H120M94 160H120M94 200H120M94 240H120M94 320H120M94 360H120M94 400H120M94 440H120M94 480H120M94 520H120' +
    'M720 80H746M720 120H746M720 160H746M720 200H746M720 240H746M720 280H746M720 320H746M720 360H746M720 400H746M720 440H746M720 480H746M720 520H746';

  const CONTROL_COLUMNS = [378, 400, 422, 444, 466, 488, 510, 532, 554, 576, 598, 620];
  const CONTROL_ROWS = [132, 148, 164];
  const CONTROL_CELLS = CONTROL_ROWS.flatMap((y) => CONTROL_COLUMNS.map((x) => `M${x} ${y}h16v10h-16z`)).join('');

  const SQUARE_WAVE =
    '236,166 246,166 246,138 256,138 256,166 266,166 266,138 276,138 276,166 286,166 286,138 296,138 296,166 306,166 306,138 316,138 316,166 326,166 326,138 336,138 336,166 346,166 346,138 356,138 356,166 366,166 366,138 376,138 376,166';
</script>

<svg
  class="cpu"
  width="780"
  height="620"
  viewBox="0 0 780 620"
  role="img"
  aria-label={t.chip.ariaLabel}
>
  <defs>
    <filter id="pencil" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <clipPath id="wave-window"><rect x="256" y="130" width="64" height="44" /></clipPath>
  </defs>

  <!-- Static pencil lines -->
  <g filter="url(#pencil)" fill="none" stroke={theme.ink} stroke-linecap="round" stroke-linejoin="round">
    <!-- package, pins and die -->
    <rect class="traca" pathLength="1" x="120" y="40" width="600" height="540" rx="22" fill={theme.paperLight} stroke-width="2.6" />
    <path class="traca" pathLength="1" stroke-width="3" stroke-linecap="butt" d={PINS} />
    <rect class="traca" pathLength="1" x="160" y="76" width="520" height="468" rx="6" stroke-width="1.2" />

    <!-- blocks: clock, control, pipeline, registers, ALU -->
    <rect class="traca" pathLength="1" x="184" y="100" width="150" height="92" rx="4" stroke-width="1.8" />
    <rect class="traca" pathLength="1" x="358" y="100" width="298" height="92" rx="4" stroke-width="1.8" />
    <rect class="traca" pathLength="1" x="184" y="216" width="472" height="112" rx="4" stroke-width="1.8" />
    <rect class="traca" pathLength="1" x="184" y="352" width="232" height="168" rx="4" stroke-width="1.8" />
    <rect class="traca" pathLength="1" x="440" y="352" width="216" height="168" rx="4" stroke-width="1.8" />

    <!-- crystal plates and leads -->
    <path class="traca" pathLength="1" stroke-width="2.4" d="M210 130V176M238 130V176M196 153H210M238 153H256" />
    <!-- control cells -->
    <path class="traca" pathLength="1" stroke-width="1" d={CONTROL_CELLS} />

    <!-- pipeline stages: IF is always there, the rest are bought -->
    {#each STAGE_X as x, i (x)}
      {#if i === 0}
        <rect class="traca" pathLength="1" {x} y="244" width="76" height="64" stroke-width="2" />
      {:else}
        <rect class:desenha={stages > i} class:vazio={stages <= i} {x} y="244" width="76" height="64" stroke-width="2" />
      {/if}
    {/each}
    {#each tracks as y (y)}
      <line x1="232" y1={y} x2="608" y2={y} stroke={theme.track} stroke-width="1.2" />
    {/each}

    <!-- register banks (16 and 32 registers), behind the boxes -->
    <!-- stacked up and to the left, where the block has room -->
    {#each Array.from({ length: banks }, (_, b) => (banks - b) * 3) as offset (offset)}
      {#each REGISTER_BOXES as box (box.x * 1000 + box.y)}
        <rect class="desenha" x={box.x - offset} y={box.y - offset} width="44" height="40" fill={theme.paperLight} stroke-width="1.4" />
      {/each}
    {/each}

    <!-- registers R0–R7 -->
    {#each REGISTER_BOXES as box, i (i)}
      {#if i === 0}
        <rect class="traca" pathLength="1" x={box.x} y={box.y} width="44" height="40" fill={theme.paperLight} stroke-width="1.8" />
      {:else}
        <rect
          class:desenha={registers >= box.from}
          class:vazio={registers < box.from}
          x={box.x}
          y={box.y}
          width="44"
          height="40"
          fill={theme.paperLight}
          stroke-width="1.8"
        />
      {/if}
    {/each}

    <!-- ALU -->
    <polygon class="traca" pathLength="1" points="488,402 530,402 548,426 566,402 608,402 580,486 516,486" stroke-width="2" />
    <path class="traca" pathLength="1" stroke-width="1.8" d="M509 384V402M587 384V402M548 486V496" />

    <!-- data bus to memory: one line per width level -->
    {#each BUS_Y as y, i (y)}
      {#if i === 0}
        <line class="traca" pathLength="1" x1="0" y1={y} x2="194" y2={y} stroke-width="2" />
      {:else}
        <line class:desenha={busLines > i} class:oculto={busLines <= i} x1="0" y1={y} x2="194" y2={y} stroke-width="2" />
      {/if}
    {/each}
  </g>

  <!-- pin 1 mark -->
  <circle class="aparece" cx="144" cy="64" r="5" fill={theme.ink} />

  <!-- clock crystal and square wave, at the speed of the clock -->
  <rect class:pulsa={running} x="216" y="124" width="16" height="58" fill={theme.ink} style:animation-duration="{pulse}s" />
  <g clip-path="url(#wave-window)">
    <polyline
      class:onda={running}
      points={SQUARE_WAVE}
      fill="none"
      stroke={theme.ink}
      stroke-width="1.8"
      style:animation-duration="{pulse}s"
    />
  </g>

  {#if running}
    <g class="aparece">
      <!-- control unit cells blinking in sequence -->
      {#each BLINKING_CELLS as [x, y, phase] (`${x},${y}`)}
        <rect
          class="pisca"
          {x}
          {y}
          width="16"
          height="10"
          fill={theme.ink}
          style:animation-duration="{timing.cycle / 2}s"
          style:animation-delay="{phase}s"
        />
      {/each}

      <!-- registers in use -->
      {#each [0, 1, 6] as i (i)}
        {#if registers >= REGISTER_BOXES[i].from}
          <rect
            class="pisca"
            x={REGISTER_BOXES[i].x + 3}
            y={REGISTER_BOXES[i].y + 3}
            width="38"
            height="34"
            fill={theme.ink}
            fill-opacity="0.25"
            style:animation-duration="{timing.cycle / 2}s"
            style:animation-delay="{-0.2 - i * 0.25}s"
          />
        {/if}
      {/each}

      <!-- ALU lights up when an instruction goes through EX -->
      <polygon
        points="488,402 530,402 548,426 566,402 608,402 580,486 516,486"
        fill={theme.ink}
        fill-opacity="0"
        {@attach loopAnimation(ALU_KEYFRAMES, { ...timing.alu, enabled: animate })}
      />

      <!-- memory packets: along the bus to memory and back -->
      {#each timing.delays as delay, i (i)}
        <rect
          class="moving"
          x="176"
          y="262"
          width="12"
          height="8"
          rx="2"
          fill={theme.ink}
          {@attach loopAnimation(packetFrames, { duration: timing.cycle, delay, enabled: animate })}
        />
      {/each}

      <!-- instructions: wait at IF for memory, then cross the stages -->
      {#each tracks as y (y)}
        {#each timing.delays as delay, i (i)}
          <g class="moving" {@attach loopAnimation(tokenFrames, { duration: timing.cycle, delay, enabled: animate })}>
            <circle cx="232" cy={y} r={tracks.length > 1 ? 5.5 : 6.5} fill={theme.ink} />
            {#if pairs}
              <circle cx="219" cy={y} r="5.5" fill={theme.ink} />
            {/if}
          </g>
        {/each}
      {/each}
    </g>
  {/if}

  <!-- one pulse per click on the crystal -->
  {#each pulses as pulse (pulse)}
    <g>
      <rect
        x="208"
        y="118"
        width="32"
        height="70"
        rx="3"
        fill={theme.ink}
        fill-opacity="0.18"
        {@attach playOnce(CRYSTAL_FLASH, { duration: 0.45 })}
      />
      <rect x="176" y="262" width="12" height="8" rx="2" fill={theme.ink} {@attach playOnce(clickPacketFrames, { duration: CLICK_SECONDS })} />
      <circle cx="232" cy={tracks[0]} r="6.5" fill={theme.ink} {@attach playOnce(clickTokenFrames, { duration: CLICK_SECONDS })} />
    </g>
  {/each}

  <!-- labels -->
  <g class="aparece" font-family="Martian Mono, monospace" font-size="10" letter-spacing="1.2" fill={theme.textMuted}>
    <text x="192" y="118">{t.chip.clock}</text>
    <text x="366" y="118">{t.chip.control}</text>
    <text x="192" y="234">{t.chip.pipeline}</text>
    <text x="192" y="370">{t.chip.registers}</text>
    <text x="448" y="370">{t.chip.alu}</text>
  </g>
  <g class="aparece" font-family="Martian Mono, monospace" font-size="12" text-anchor="middle">
    {#each STAGE_X as x, i (x)}
      <text x={x + 38} y="272" fill={stages > i ? theme.ink : theme.disabled}>{t.chip.stages[i]}</text>
    {/each}
  </g>
  <g class="aparece" font-family="Martian Mono, monospace" font-size="11" text-anchor="middle">
    {#each REGISTER_BOXES as box, i (i)}
      <text x={box.x + 22} y={box.y + 24} fill={registers >= box.from ? theme.ink : theme.disabled}>R{i}</text>
    {/each}
  </g>
  {#if banks > 0}
    <text class="aparece" x="356" y="372" font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.ink}>
      ×{banks === 1 ? 2 : 4}
    </text>
  {/if}
  <text class="aparece" x="548" y="512" text-anchor="middle" font-family="Martian Mono, monospace" font-size="11" fill={theme.textMuted}>
    {t.chip.bits(bits)}
  </text>
  <text class="aparece" x="6" y="250" font-family="Caveat, cursive" font-weight="500" font-size="22" fill={theme.ink}>
    {t.chip.memory}
  </text>
</svg>

<style>
  .cpu {
    position: absolute;
    left: 150px;
    top: 140px;
    overflow: visible;
  }

  /* Lines draw themselves when the screen opens. */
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

  /* A piece that was just bought draws itself. */
  .desenha {
    stroke-dasharray: 400;
    animation: desenha 1s ease-out both;
  }
  @keyframes desenha {
    from {
      stroke-dashoffset: 400;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  /* Not bought yet: dashed, lighter pencil. */
  .vazio {
    stroke: var(--dashed);
    stroke-dasharray: 4 4;
  }
  .oculto {
    opacity: 0;
  }

  .aparece {
    animation: aparece 0.8s 1.2s both;
  }

  /* Crystal pulse and square wave (duration set inline from the clock). */
  .pulsa {
    animation: pulsa ease-in-out infinite;
  }
  @keyframes pulsa {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.25;
    }
  }
  .onda {
    animation: onda linear infinite;
  }
  @keyframes onda {
    to {
      transform: translateX(-20px);
    }
  }

  /* Control cells and registers blinking. Invisible when animations are off. */
  .pisca {
    opacity: 0;
    animation: pisca ease-in-out infinite;
  }
  @keyframes pisca {
    0%,
    100% {
      opacity: 0;
    }
    50% {
      opacity: 0.85;
    }
  }

  /* Instructions and packets are moved by the Web Animations API (motion.ts).
     Without it (reduced motion), they stay hidden. */
  .moving {
    opacity: 0;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
</style>
