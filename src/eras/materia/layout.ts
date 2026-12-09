// Where things are on the raw materials era's page. The drawing is an SVG
// placed at (left, top) of the 1280 × 800 sheet; stations are laid out in a
// row inside it. The click target (the extraction station) is given in sheet
// coordinates, derived from the same numbers.
import { STATIONS, type Station } from './balance';

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** Each station's frame, in SVG coordinates. */
const FRAME = { y: 162, width: 170, height: 210, gap: 40, firstX: 25 } as const;

const frameX = (index: number) => FRAME.firstX + index * (FRAME.width + FRAME.gap);

export const MATERIA_LAYOUT = {
  svg: SVG,
  frame: FRAME,
  /** Frame of each station (SVG coordinates). */
  stations: Object.fromEntries(
    STATIONS.map((station, i) => [station, { x: frameX(i), y: FRAME.y, cx: frameX(i) + FRAME.width / 2 }]),
  ) as Record<Station, { x: number; y: number; cx: number }>,
  /** Capacity of each station, under its frame. */
  capacityY: FRAME.y + FRAME.height + 26,
  /** The conveyor belt under the stations, and what leaves each one under it. */
  belt: { y: 424, fromX: 20, toX: 1040 },
  outputY: 478,
  /** The handwritten note at the bottom. */
  noteAt: { x: 20, y: 548 },
  /** The lens showing the wafer, top right (its caption to its left). */
  lens: { cx: 990, cy: 30, r: 52 },
  /** "Tu és a pá" click area: the extraction station, in sheet coordinates. */
  extractionTarget: { x: SVG.left + frameX(0), y: SVG.top + FRAME.y, width: FRAME.width, height: FRAME.height },
  /** Where the handwritten hint goes, in sheet coordinates (above the extraction station). */
  hintAt: { x: 92, y: 212 },
} as const;
