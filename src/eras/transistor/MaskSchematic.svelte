<!--
  The circuit a mask carries, drawn as a logic diagram in a box: the
  transistor symbol, the NOT and NAND gates, then the bigger circuits as the
  NAND gates they are made of ("tudo sai da NAND"), and finally blocks: four
  adders in a row, the ALU.
-->
<script lang="ts">
  import type { MaskId } from './balance';

  interface Props {
    mask: MaskId;
    /** Centre of the drawing area. */
    cx: number;
    cy: number;
    ink: string;
    fill: string;
    /** Scale (1 = the big card, smaller for the mini window). */
    scale?: number;
  }

  let { mask, cx, cy, ink, fill, scale = 1 }: Props = $props();

  /** How many NAND gates the circuits drawn as NANDs are made of. */
  const NANDS: Partial<Record<MaskId, number>> = { xor: 4, meioSomador: 5, flipFlop: 6, somador: 9 };
  const nands = $derived(NANDS[mask] ?? 0);
  /** Small NAND glyphs on a grid of up to 3 columns. */
  const grid = $derived.by(() => {
    const cols = Math.min(3, nands);
    const rows = Math.ceil(nands / cols);
    return Array.from({ length: nands }, (_, i) => ({
      x: ((i % cols) - (cols - 1) / 2) * 58,
      y: (Math.floor(i / cols) - (rows - 1) / 2) * 40,
    }));
  });
</script>

<g transform="translate({cx} {cy}) scale({scale})" fill="none" stroke={ink} stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  {#if mask === 'transistor'}
    <!-- a MOSFET: gate, channel, source and drain -->
    <line x1="-44" y1="0" x2="-14" y2="0" />
    <line x1="-14" y1="-26" x2="-14" y2="26" />
    <line x1="-4" y1="-30" x2="-4" y2="30" stroke-width="3" />
    <path d="M-4 -20 H24 V-46 M-4 20 H24 V46" />
    <path d="M14 20 L4 14 M14 20 L4 26" />
  {:else if mask === 'not'}
    <path d="M-30 -26 L22 0 L-30 26 Z" {fill} />
    <circle cx="28" cy="0" r="6" {fill} />
    <line x1="-56" y1="0" x2="-30" y2="0" />
    <line x1="34" y1="0" x2="56" y2="0" />
  {:else if mask === 'nand'}
    <path d="M-34 -28 H0 A28 28 0 0 1 0 28 H-34 Z" {fill} />
    <circle cx="34" cy="0" r="6" {fill} />
    <line x1="-58" y1="-14" x2="-34" y2="-14" />
    <line x1="-58" y1="14" x2="-34" y2="14" />
    <line x1="40" y1="0" x2="58" y2="0" />
  {:else if nands > 0}
    {#each grid as g, i (i)}
      <g transform="translate({g.x} {g.y}) scale(0.42)">
        <path d="M-34 -28 H0 A28 28 0 0 1 0 28 H-34 Z" {fill} stroke-width="4" />
        <circle cx="34" cy="0" r="6" {fill} stroke-width="4" />
        <line x1="-52" y1="-14" x2="-34" y2="-14" stroke-width="4" />
        <line x1="-52" y1="14" x2="-34" y2="14" stroke-width="4" />
        <line x1="40" y1="0" x2="52" y2="0" stroke-width="4" />
      </g>
    {/each}
  {:else if mask === 'somador4'}
    <!-- four full adders, the carry going from one to the next -->
    {#each [0, 1, 2, 3] as i (i)}
      <rect x={-86 + i * 44} y="-20" width="32" height="40" rx="3" {fill} />
      <text x={-70 + i * 44} y="6" text-anchor="middle" stroke="none" fill={ink} font-family="Fraunces Variable, serif" font-size="20">Σ</text>
      {#if i < 3}<path d="M{-54 + i * 44} 12 h12" />{/if}
    {/each}
  {:else}
    <!-- the ALU: two inputs in, one result out -->
    <path d="M-48 -34 H-8 L0 -20 L8 -34 H48 L24 30 H-24 Z" {fill} />
    <line x1="-28" y1="-50" x2="-28" y2="-34" />
    <line x1="28" y1="-50" x2="28" y2="-34" />
    <line x1="0" y1="30" x2="0" y2="48" />
    <text x="0" y="12" text-anchor="middle" stroke="none" fill={ink} font-family="Martian Mono, monospace" font-size="11">4 bits</text>
  {/if}
</g>
