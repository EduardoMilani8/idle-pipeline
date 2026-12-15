// Where things are on the local network era's page. The drawing is an SVG
// placed at (left, top) of the 1280 × 800 sheet. The click target (the
// server: "tu és o pacote") is given in sheet coordinates, from the same
// numbers.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The office: outer walls, and the wall between the work room and the server room (with its door). */
const BUILDING = { x: 10, y: 10, width: 740, height: 450, innerWall: 520, doorY: 380 } as const;

/** The server rack, in the server room. */
const RACK = { x: 560, y: 52, width: 100, height: 126 } as const;

export const REDE_LAYOUT = {
  svg: SVG,
  building: BUILDING,
  /** Desks: 8 per row, 4 rows (32 computers at most). */
  desks: { x: 40, y: 50, width: 46, height: 36, gapX: 58, gapY: 88, perRow: 8, rows: 4 },
  /** Where each row's cable runs, under the desks, and the riser down to the concentrator. */
  trunkBelow: 14,
  riserX: 500,
  concentrator: { x: 452, y: 395, width: 56, height: 26 },
  rack: RACK,
  /** The queue: packets stacked under the rack, up to this many drawn. */
  queue: { x: RACK.x + 8, y: RACK.y + RACK.height + 16, size: 14, gap: 4, max: 10 },
  /** The server's cable comes along the far wall and into the rack's side. */
  serverCableX: 730,
  /** The modem by the door, and the line to the street. */
  modem: { x: 30, y: 395, width: 76, height: 22 },
  /** The response time curve. */
  chart: { x: 820, y: 40, width: 250, height: 170 },
  titleBlock: { x: 840, y: 470, width: 260, height: 110 },
  clickTarget: { x: SVG.left + RACK.x, y: SVG.top + RACK.y, width: RACK.width, height: RACK.height },
  /** The hint, under the rack (sheet coordinates). */
  hintAt: { x: SVG.left + RACK.x - 20, y: SVG.top + RACK.y + RACK.height + 24 },
} as const;
