<!--
  Era 1 drawing: the yellow room (docs/design/referencias/estetica-ato-1.png).

  - Left, the stepper: the UV lamp and its switch ("tu és o interruptor"),
    the shutter, the mask with the circuit's pattern, the lens and the wafer
    on its stage. Dust in the air: less with each clean room class.
  - Centre, the wafer seen from above: a grid of chips that shrinks with the
    lens (Moore's law). Chips that came out with a defect get an ✕; the share
    of ✕ is the real yield.
  - Right, the circuit of the mask in use, as the NAND gates it is made of.
  - Bottom, the mask drawer: every mask bought with its yield, the one in use
    marked, the next one dashed.
  - Motion (stage 3): the light flashes at the lamp's rate and each flash
    lights one exposure field on the wafer, the stepper walking it in a
    serpentine; the field grows with the copies per exposure. Dust drifts.
    A click flips the switch and flashes the light. Nothing moves with
    reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { GameState } from '../../core/state';
  import { formatNumber, formatPercent } from '../../core/format';
  import { t } from '../../i18n';
  import { MASKS, TRANSISTOR_BALANCE as B } from './balance';
  import { formatClass, formatMicrons } from './describe';
  import { TRANSISTOR_LAYOUT as L } from './layout';
  import { circuitYield, LAST_MASK, shutterRunning, TRANSISTOR } from './logic';
  import MaskSchematic from './MaskSchematic.svelte';
  import { loopAnimation, playOnce } from '../../ui/loop-animation';
  import {
    DUST_DRIFT,
    FIELD_FLASH,
    fieldSide,
    FLASH,
    flashSeconds,
    LEVER_FLIP,
    stepperKeyframes,
    stepperPath,
  } from './motion';
  import type { TransistorStats } from './stats';
  import { TRANSISTOR_COLORS as C, transistorTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: TransistorStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, clicks = 0, reduceMotion = false }: Props = $props();

  const running = $derived(shutterRunning(gameState));
  const maskLevel = $derived(gameState.levels[TRANSISTOR.mask] ?? 0);
  const lensLevel = $derived(gameState.levels[TRANSISTOR.lens] ?? 0);
  const roomLevel = $derived(gameState.levels[TRANSISTOR.cleanroom] ?? 0);
  const inUse = $derived(MASKS[stats.mask]);

  const { stepper: S, wafer: W, schematic: K, drawer: D } = L;

  /** The wafer's outline: a circle with a flat at the bottom (the crystal's orientation). */
  const FLAT = 0.94;
  const half = W.r * Math.sqrt(1 - FLAT ** 2);
  const waferPath = `M${W.cx - half} ${W.cy + W.r * FLAT} A${W.r} ${W.r} 0 1 1 ${W.cx + half} ${W.cy + W.r * FLAT} Z`;

  // ---- the mask plate: one pattern cell per circuit level (pillars and a bar,
  // like the board), centred on the plate
  const maskCells = $derived.by(() => {
    const n = maskLevel + 1;
    const cell = Math.min(40, (S.mask.width - 20) / n);
    const start = S.mask.x + (S.mask.width - cell * n) / 2;
    return Array.from({ length: n }, (_, i) => start + i * cell).map((x) => ({ x, w: cell }));
  });

  // ---- the wafer from above: a grid of chips, smaller with each lens
  const PER_ROW = [5, 6, 7, 9, 12, 14, 16];
  /** Same pseudo-random number for a chip every time: the ✕ do not jump around. */
  const noise = (i: number) => ((i * 2654435761) % 4294967296) / 4294967296;
  const grid = $derived.by(() => {
    const n = PER_ROW[Math.min(lensLevel, PER_ROW.length - 1)];
    const size = (2 * W.r * 0.86) / n;
    return { n, size, x0: W.cx - (size * n) / 2, y0: W.cy - (size * n) / 2 };
  });
  const dies = $derived.by(() => {
    const { n, size, x0, y0 } = grid;
    const inside = (x: number, y: number) => (x - W.cx) ** 2 + (y - W.cy) ** 2 <= (W.r - 6) ** 2;
    const list: { x: number; y: number; row: number; col: number; size: number; bad: boolean; printed: boolean }[] = [];
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const x = x0 + col * size;
        const y = y0 + row * size;
        if (!(inside(x, y) && inside(x + size, y) && inside(x, y + size) && inside(x + size, y + size))) continue;
        list.push({ x, y, row, col, size, bad: false, printed: false });
      }
    }
    // By hand, each transistor made is one chip printed; with the shutter, all of them.
    const printed = running ? list.length : Math.min(list.length, Math.floor(gameState.eraTotal.toNumber()));
    list.forEach((die, i) => {
      die.printed = i < printed;
      die.bad = noise(i + 1) < 1 - stats.yield;
    });
    return list;
  });

  // ---- dust in the air: fewer particles with each clean room class
  const DUST = [22, 14, 9, 5, 3, 1];
  const dust = $derived(
    Array.from({ length: DUST[Math.min(roomLevel, DUST.length - 1)] }, (_, i) => ({
      x: 20 + noise(i + 7) * 420,
      y: 10 + noise(i + 101) * 380,
    })),
  );

  // ---- the mask drawer: every mask bought, plus the next one (dashed)
  const drawer = $derived(
    MASKS.slice(0, Math.min(LAST_MASK, maskLevel + (running ? 1 : 0)) + 1).map((mask, i) => ({
      mask,
      x: i * (D.width + D.gap),
      owned: i <= maskLevel,
      yield: circuitYield(mask.transistors, stats.defectsPerTransistor),
    })),
  );

  // ---- motion
  const animate = $derived(running && !reduceMotion);
  const flash = $derived(flashSeconds(stats.exposuresPerSecond));
  /** The exposure field: side × side chips, walked in a serpentine, one position per flash. */
  const side = $derived(fieldSide(stats.copies));
  const stepper = $derived.by(() => {
    const { n, size, x0, y0 } = grid;
    const chips = new Set(dies.map((d) => d.row * n + d.col));
    const path = stepperPath(n, side, (row, col) => row < n && col < n && chips.has(row * n + col));
    return {
      frames: stepperKeyframes(path.map((p) => ({ x: x0 + p.col * size, y: y0 + p.row * size }))),
      seconds: path.length * flash,
      size: side * size,
    };
  });
  const DUST_SECONDS = [7, 8.5, 6.5, 9];

  // ---- clicks: the switch flips and the light flashes once
  const CLICK_SECONDS = 0.5;
  let lever: SVGLineElement | undefined = $state();
  let pulses: number[] = $state([]);
  let lastClicks = 0;
  $effect(() => {
    const count = clicks;
    if (count > lastClicks && !untrack(() => reduceMotion)) {
      pulses = [...untrack(() => pulses).slice(-4), count];
      setTimeout(() => (pulses = pulses.filter((p) => p !== count)), CLICK_SECONDS * 1000 + 100);
      untrack(() => lever)?.animate?.(LEVER_FLIP, { duration: 260 });
    }
    lastClicks = count;
  });

  /** The two cones of light: through the mask to the lens, and onto the wafer. */
  const CONE_TOP = `${S.mask.x},${S.mask.y + S.mask.height} ${S.mask.x + S.mask.width},${S.mask.y + S.mask.height} ${S.cx + 52},${S.lensY - 6} ${S.cx - 52},${S.lensY - 6}`;
  const CONE_BOTTOM = `${S.cx - 52},${S.lensY + 8} ${S.cx + 52},${S.lensY + 8} ${S.cx + 16},${S.waferY - 8} ${S.cx - 16},${S.waferY - 8}`;

  /** "1 defeito a cada 20 transistores". */
  const oneIn = $derived(Math.round(1 / stats.defectsPerTransistor).toLocaleString('pt-BR'));
</script>

<svg
  class="sala"
  width={L.svg.width}
  height={L.svg.height}
  viewBox="0 0 {L.svg.width} {L.svg.height}"
  role="img"
  aria-label={t.transistor.ariaLabel}
  style:left="{L.svg.left}px"
  style:top="{L.svg.top}px"
>
  <defs>
    <clipPath id="wafer-de-cima"><path d={waferPath} /></clipPath>
  </defs>

  <g class="aparece" font-family="Martian Mono, monospace" font-size="10" letter-spacing="1.2" fill={theme.textMuted}>
    <text x={S.lamp.x} y={S.lamp.y - 10}>{t.transistor.lamp}</text>
    <text x="0" y={S.mask.y + 14}>{t.transistor.mask}</text>
    <text x="0" y={S.lensY - 6}>{t.transistor.lens}</text>
    <text x="0" y={S.waferY + 2}>{t.transistor.wafer}</text>
    <text x="0" y="384">{t.transistor.room}</text>
    <text x={K.x} y={K.y - 6}>{t.transistor.maskInUse}</text>
    <text x="0" y={D.y - 10}>{t.transistor.masks}</text>
  </g>
  <g class="aparece" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
    {#if running}
      <text x={S.lamp.x + S.lamp.width + 12} y={S.lamp.y + 36}>{t.transistor.exposures(formatNumber(stats.exposuresPerSecond, { round: true }))}</text>
    {/if}
    <text x="0" y={S.mask.y + 30}>{t.transistor.short[inUse.id]}</text>
    <text x="0" y={S.lensY + 10}>{t.transistor.process(formatMicrons(stats.featureUm), B.lens.year[lensLevel])}</text>
    <text x="0" y="400">{t.transistor.roomClass(formatClass(stats.cleanroomClass))}</text>
  </g>

  <!-- dust -->
  <g class="aparece" fill={theme.ink} fill-opacity="0.45">
    {#each dust as d, i (i)}
      <circle cx={d.x} cy={d.y} r="1.8" {@attach loopAnimation(DUST_DRIFT, { duration: DUST_SECONDS[i % 4], delay: -i * 0.9, enabled: animate })} />
    {/each}
  </g>

  <!-- the stepper -->
  <g class="traca" fill="none" stroke={theme.ink} stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <!-- the switch and its wire -->
    <rect x={S.switch.x} y={S.switch.y} width={S.switch.width} height={S.switch.height} rx="6" fill={theme.paperLight} />
    <circle cx={S.switch.x + S.switch.width / 2} cy={S.switch.y + S.switch.height / 2 + 8} r="4" fill={theme.ink} />
    <line
      bind:this={lever}
      style:transform-origin="{S.switch.x + S.switch.width / 2}px {S.switch.y + S.switch.height / 2 + 8}px"
      x1={S.switch.x + S.switch.width / 2}
      y1={S.switch.y + S.switch.height / 2 + 8}
      x2={S.switch.x + S.switch.width / 2 + (running ? 12 : -12)}
      y2={S.switch.y + 10}
      stroke-width="4"
    />
    <path d="M{S.switch.x + S.switch.width} {S.lamp.y + 30} H{S.lamp.x}" stroke-width="1.6" />

    <!-- the lamp -->
    <rect x={S.lamp.x} y={S.lamp.y} width={S.lamp.width} height={S.lamp.height} rx="10" fill={theme.ink} />
    <circle
      cx={S.cx}
      cy={S.lamp.y + 30}
      r="17"
      fill={C.uv}
      fill-opacity={running ? 0.85 : 0.3}
      stroke={theme.paperLight}
      stroke-width="1.5"
      {@attach loopAnimation(FLASH, { duration: flash, enabled: animate })}
    />

    <!-- the shutter: dashed until it opens by itself -->
    <rect
      class:vazio={!running}
      x={S.cx - 34}
      y={S.shutterY}
      width="68"
      height="8"
      rx="2"
      fill={running ? theme.ink : 'none'}
      stroke={running ? theme.ink : theme.dashed}
    />

    <!-- the mask: chrome on glass, the circuit's pattern as clear openings -->
    <rect x={S.mask.x} y={S.mask.y} width={S.mask.width} height={S.mask.height} fill={C.chrome} />
    <g fill={theme.paper} stroke="none">
      {#each maskCells as cell, i (i)}
        <rect x={cell.x + cell.w * 0.18} y={S.mask.y + 8} width={Math.max(2, cell.w * 0.12)} height="20" />
        <rect x={cell.x + cell.w * 0.42} y={S.mask.y + 8} width={Math.max(2, cell.w * 0.12)} height="20" />
        <rect x={cell.x + cell.w * 0.18} y={S.mask.y + 16} width={cell.w * 0.62} height="4" />
      {/each}
    </g>

    <!-- light through the mask, the lens, light onto the wafer: one flash per exposure -->
    <g fill={C.uv} fill-opacity={running ? 0.4 : 0.1} stroke="none" {@attach loopAnimation(FLASH, { duration: flash, enabled: animate })}>
      <polygon points={CONE_TOP} />
      <polygon points={CONE_BOTTOM} />
    </g>
    <ellipse cx={S.cx} cy={S.lensY} rx="58" ry="9" fill={theme.paperLight} />

    <!-- the wafer on its stage -->
    <ellipse cx={S.cx} cy={S.waferY} rx="84" ry="12" fill={C.silicon} stroke-width="1.5" />
    <g fill={C.uv} stroke="none">
      <rect x={S.cx - 18} y={S.waferY - 3} width="4" height="5" />
      <rect x={S.cx - 11} y={S.waferY - 3} width="4" height="5" />
      <rect x={S.cx - 4} y={S.waferY - 1} width="9" height="2" />
      <rect x={S.cx + 8} y={S.waferY - 3} width="4" height="5" />
      <rect x={S.cx + 15} y={S.waferY - 1} width="9" height="2" />
    </g>
    <rect x={S.cx - 80} y={S.waferY + 12} width="160" height="14" rx="3" />
    <path d="M{S.cx - 60} {S.waferY + 26} v20 M{S.cx + 60} {S.waferY + 26} v20" />
  </g>

  <!-- each click flashes the light once -->
  {#each pulses as pulse (pulse)}
    <g fill={C.uv} fill-opacity="0.55" pointer-events="none" {@attach playOnce(FLASH, { duration: CLICK_SECONDS })}>
      <polygon points={CONE_TOP} />
      <polygon points={CONE_BOTTOM} />
      <circle cx={S.cx} cy={S.lamp.y + 30} r="17" />
    </g>
  {/each}

  <!-- the wafer from above -->
  <g class="aparece">
    <path d={waferPath} fill={C.silicon} />
    <g clip-path="url(#wafer-de-cima)">
      {#each dies as die, i (i)}
        {#if die.printed}
          <rect x={die.x + 1.5} y={die.y + 1.5} width={die.size - 3} height={die.size - 3} fill={C.uv} fill-opacity={die.bad ? 0.18 : 0.55} />
          {#if die.bad}
            <path
              d="M{die.x + die.size * 0.25} {die.y + die.size * 0.25} L{die.x + die.size * 0.75} {die.y + die.size * 0.75} M{die.x + die.size * 0.75} {die.y + die.size * 0.25} L{die.x + die.size * 0.25} {die.y + die.size * 0.75}"
              stroke={theme.ink}
              stroke-width="2"
              stroke-linecap="round"
            />
          {/if}
        {:else}
          <rect x={die.x + 1.5} y={die.y + 1.5} width={die.size - 3} height={die.size - 3} fill="none" stroke={theme.ink} stroke-opacity="0.25" stroke-dasharray="3 3" />
        {/if}
      {/each}
      <!-- the exposure field: one position per flash, in a serpentine -->
      {#if animate && stepper.frames.length > 0}
        {#key stepper}
          <rect
            width={stepper.size}
            height={stepper.size}
            fill={C.uv}
            stroke={C.uv}
            stroke-width="2.5"
            {@attach loopAnimation(stepper.frames, { duration: stepper.seconds })}
            {@attach loopAnimation(FIELD_FLASH, { duration: flash })}
          />
        {/key}
      {/if}
    </g>
    <path d={waferPath} fill="none" stroke={theme.ink} stroke-width="2.5" stroke-linejoin="round" />
    <text x={W.cx} y={W.cy + W.r + 30} text-anchor="middle" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
      {t.transistor.waferCaption(formatPercent(stats.yield))}
    </text>
    <text x={W.cx} y={W.cy + W.r + 62} text-anchor="middle" font-family="Caveat, cursive" font-weight="500" font-size="23" fill={theme.ink}>
      {t.transistor.note}
    </text>
  </g>

  <!-- the circuit in use -->
  <g class="aparece">
    <rect x={K.x} y={K.y} width={K.width} height={K.height} rx="6" fill={theme.paperLight} stroke={theme.ink} stroke-width="1.5" />
    <text x={K.x + K.width / 2} y={K.y + 40} text-anchor="middle" font-family="Caveat, cursive" font-weight="600" font-size="28" fill={theme.ink}>
      {t.transistor.circuit[inUse.id]}
    </text>
    <MaskSchematic mask={inUse.id} cx={K.x + K.width / 2} cy={K.y + 132} ink={theme.ink} fill={theme.paperLight} />
    <text x={K.x + K.width / 2} y={K.y + 236} text-anchor="middle" font-family="Caveat, cursive" font-weight="500" font-size="20" fill={theme.ink}>
      {t.transistor.madeOf[inUse.id]}
    </text>
    <text x={K.x + K.width / 2} y={K.y + 262} text-anchor="middle" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>
      {t.transistor.transistors(String(inUse.transistors))}
    </text>
    <text x={K.x + K.width / 2} y={K.y + 282} text-anchor="middle" font-family="Martian Mono, monospace" font-size="11" fill={theme.textMuted}>
      {t.transistor.yield(formatPercent(stats.yield))}
    </text>
    <text x={K.x + K.width / 2} y={K.y + K.height + 34} text-anchor="middle" font-family="Caveat, cursive" font-weight="500" font-size="21" fill={theme.ink}>
      {t.transistor.defects(oneIn)}
    </text>
  </g>

  <!-- the mask drawer -->
  <g class="aparece" font-family="Martian Mono, monospace">
    {#each drawer as card, i (card.mask.id)}
      <g transform="translate({card.x} {D.y})">
        <rect
          width={D.width}
          height={D.height}
          rx="5"
          fill={card.owned ? theme.paperLight : 'none'}
          stroke={card.owned ? theme.ink : theme.dashed}
          stroke-width={i === stats.mask ? 3 : 1.5}
          stroke-dasharray={card.owned ? 'none' : '5 5'}
        />
        <text x="10" y="20" font-size="9" letter-spacing="0.8" fill={card.owned ? theme.ink : theme.disabled}>{t.transistor.short[card.mask.id]}</text>
        <text x="10" y="38" font-size="9" letter-spacing={card.mask.transistors >= 100 ? -0.5 : 0} fill={card.owned ? theme.textMuted : theme.disabled}>{t.transistor.transistors(String(card.mask.transistors))}</text>
        {#if card.owned}
          <text x="10" y="56" font-size="9" fill={theme.ink}>{t.transistor.yield(formatPercent(card.yield))}</text>
        {/if}
        {#if i === stats.mask}
          <text x={D.width / 2} y={D.height + 22} text-anchor="middle" font-family="Caveat, cursive" font-weight="600" font-size="19" fill={theme.ink}>
            ↑ {t.transistor.inUse}
          </text>
        {/if}
      </g>
    {/each}
  </g>

  <!-- ruler and alignment cross -->
  <g class="aparece">
    <g stroke={theme.ink} stroke-width="1.5"><line x1="0" y1="608" x2="40" y2="608" /><line x1="0" y1="603" x2="0" y2="613" /><line x1="40" y1="603" x2="40" y2="613" /></g>
    <text x="46" y="612" font-family="Martian Mono, monospace" font-size="11" fill={theme.ink}>10 µm</text>
    <g fill="none" stroke={C.uv} stroke-width="1.5"><circle cx="1108" cy="608" r="5" /><line x1="1098" y1="608" x2="1118" y2="608" /><line x1="1108" y1="598" x2="1108" y2="618" /></g>
  </g>
</svg>

<style>
  .sala {
    position: absolute;
    overflow: visible;
  }

  /* The stepper fades in, the rest appears after it. */
  .traca {
    animation: aparece 1s ease-out both;
  }
  .aparece {
    animation: aparece 0.8s 0.6s both;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }

  /* Not built yet: dashed. */
  .vazio {
    stroke-dasharray: 5 5;
  }
</style>
