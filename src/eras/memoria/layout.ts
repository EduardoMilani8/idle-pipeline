// Where things are on the memory era's page. The drawing is an SVG placed at
// (left, top) of the 1280 × 800 sheet. The click target (the RAM: "tu és o
// barramento") is given in sheet coordinates, derived from the same numbers.
import type { Cache } from './balance';

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** Each block of the hierarchy: further from the CPU, bigger and slower. */
const BLOCKS: Record<Cache | 'ram', { x: number; y: number; width: number; height: number }> = {
  l1: { x: 250, y: 185, width: 90, height: 80 },
  l2: { x: 390, y: 165, width: 130, height: 120 },
  l3: { x: 570, y: 145, width: 170, height: 160 },
  ram: { x: 790, y: 115, width: 250, height: 220 },
};

export const MEMORIA_LAYOUT = {
  svg: SVG,
  /** The processor from Era 2, seen under the film. */
  cpu: { x: 10, y: 150, width: 170, height: 150 },
  blocks: BLOCKS,
  /** The bus runs through the middle of the blocks. */
  busY: 225,
  /** The average access time, split by level. */
  bar: { x: 0, y: 404, width: 1040, height: 30 },
  /** The lens: the L1 seen up close (sets × ways). */
  lens: { cx: 1040, cy: 30, r: 40 },
  /** "Tu és o barramento": the RAM, in sheet coordinates. */
  clickTarget: { x: SVG.left + BLOCKS.ram.x, y: SVG.top + BLOCKS.ram.y, width: BLOCKS.ram.width, height: BLOCKS.ram.height },
  /** The handwritten hint, under the RAM (sheet coordinates). */
  hintAt: { x: SVG.left + BLOCKS.ram.x, y: SVG.top + BLOCKS.ram.y + BLOCKS.ram.height + 34 },
} as const;
