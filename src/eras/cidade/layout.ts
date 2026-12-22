// Where things are on the city era's page. The drawing is an SVG placed at
// (left, top) of the 1280 × 800 sheet. The click target (the lamp posts: "tu
// acendes os postes") is given in sheet coordinates, from the same numbers.
// The map's grid (which cell is a block, the river, the park) is here too,
// as pure data.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The map: columns × rows of cells; a block leaves a street around it. */
const MAP = { x: 20, y: 30, columns: 15, rows: 9, cellWidth: 40, cellHeight: 46, street: 9 } as const;

/** The lamp posts, top right. */
const LAMPS = { x: 700, y: 24, width: 190, height: 96, posts: 5 } as const;

export const CIDADE_LAYOUT = {
  svg: SVG,
  map: MAP,
  lamps: LAMPS,
  battery: { x: 960, y: 52, width: 130, height: 34 },
  /** The day hour by hour. */
  day: { x: 700, y: 180, width: 396, height: 150 },
  latency: { x: 700, y: 430, width: 396, height: 14 },
  clickTarget: { x: SVG.left + LAMPS.x, y: SVG.top + LAMPS.y, width: LAMPS.width, height: LAMPS.height },
  /** The hint, to the right of the lamps (sheet coordinates). */
  hintAt: { x: SVG.left + LAMPS.x + LAMPS.width + 14, y: SVG.top + LAMPS.y + 26 },
} as const;

/** The river's column in each row. */
const RIVER = [11, 11, 10, 10, 9, 9, 9, 10, 10] as const;
const PARK = new Set(['2-3', '2-4', '3-3', '3-4']);
/** The plants, by the river at the edge of the city, and the city's datacenter. */
export const PLANT_CELL = { row: 7, column: 12 } as const;
export const DATACENTER_CELL = { row: 6, column: 5 } as const;

export interface Cell {
  row: number;
  column: number;
}
export type CellKind = 'block' | 'river' | 'park' | 'plant' | 'datacenter';

export function cellKind(row: number, column: number): CellKind {
  if (RIVER[row] === column) return 'river';
  if (PARK.has(`${row}-${column}`)) return 'park';
  if (row === PLANT_CELL.row && (column === PLANT_CELL.column || column === PLANT_CELL.column + 1)) return 'plant';
  if (row === DATACENTER_CELL.row && column === DATACENTER_CELL.column) return 'datacenter';
  return 'block';
}

/** The blocks in the order the city grows: from the center out. */
export const BLOCKS: readonly Cell[] = Array.from({ length: MAP.rows * MAP.columns }, (_, i) => ({
  row: Math.floor(i / MAP.columns),
  column: i % MAP.columns,
}))
  .filter((cell) => cellKind(cell.row, cell.column) === 'block')
  .sort((a, b) => distance(a) - distance(b));

function distance({ row, column }: Cell): number {
  return Math.hypot(column - 6, (row - 4) * 1.15) + column * 0.001 + row * 0.0001;
}

export const RIVER_CELLS: readonly Cell[] = RIVER.map((column, row) => ({ row, column }));

export const cellX = (column: number) => MAP.x + column * MAP.cellWidth;
export const cellY = (row: number) => MAP.y + row * MAP.cellHeight;
export const BLOCK_WIDTH = MAP.cellWidth - MAP.street;
export const BLOCK_HEIGHT = MAP.cellHeight - MAP.street;
export const MAP_WIDTH = MAP.columns * MAP.cellWidth - MAP.street;
export const MAP_HEIGHT = MAP.rows * MAP.cellHeight - MAP.street;

/** Homes per block while the city still fits in 125 per block; then every block grows. */
export function cityBlocks(homes: number): { count: number; perBlock: number } {
  const perBlock = Math.max(125, homes / BLOCKS.length);
  return { count: Math.min(BLOCKS.length, Math.max(1, Math.round(homes / perBlock))), perBlock };
}
