// Where things are on the datacenter era's page. The drawing is an SVG
// placed at (left, top) of the 1280 × 800 sheet. The click target (the first
// rack: "tu ligas os cabos") is given in sheet coordinates, from the same
// numbers.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

const HALL = { x: 20, y: 30, width: 740, height: 520 } as const;

/** Racks: 8 per row, 4 rows, 8 LEDs each (2 columns × 4). */
const RACKS = { x: HALL.x + 30, y: HALL.y + 44, width: 60, height: 84, gapX: 88, gapY: 120, perRow: 8, rows: 4, leds: 8 } as const;

export const DATACENTER_LAYOUT = {
  svg: SVG,
  hall: HALL,
  racks: RACKS,
  /** The Amdahl chart (log–log), on the right. */
  chart: { x: 820, y: 50, width: 260, height: 170 },
  clickTarget: { x: SVG.left + RACKS.x, y: SVG.top + RACKS.y, width: RACKS.width, height: RACKS.height },
  /** The hint, to the right of the first rack (sheet coordinates). */
  hintAt: { x: SVG.left + RACKS.x + RACKS.width + 16, y: SVG.top + RACKS.y + 18 },
} as const;

/** LEDs drawn in the whole room. */
export const LED_SLOTS = RACKS.perRow * RACKS.rows * RACKS.leds;
