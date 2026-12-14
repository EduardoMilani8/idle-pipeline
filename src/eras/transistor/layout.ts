// Where things are on the transistor era's page. The drawing is an SVG placed
// at (left, top) of the 1280 × 800 sheet. The click target (the lamp and its
// switch) is given in sheet coordinates, derived from the same numbers.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The stepper, a column on the left: lamp → mask → lens → wafer on its stage. */
const STEPPER = {
  cx: 230,
  lamp: { x: 150, y: 24, width: 160, height: 60 },
  switch: { x: 62, y: 32, width: 58, height: 46 },
  shutterY: 92,
  mask: { x: 130, y: 112, width: 200, height: 36 },
  lensY: 232,
  waferY: 326,
} as const;

export const TRANSISTOR_LAYOUT = {
  svg: SVG,
  stepper: STEPPER,
  /** The wafer seen from above: the big circle. */
  wafer: { cx: 640, cy: 222, r: 190 },
  /** The circuit in use, top right. */
  schematic: { x: 880, y: 14, width: 220, height: 300 },
  /** The mask drawer: one card per mask bought, and the next one dashed. */
  drawer: { y: 500, width: 112, height: 66, gap: 12 },
  /** "tu és o interruptor": the lamp and its switch, in sheet coordinates. */
  clickTarget: {
    x: SVG.left + STEPPER.switch.x - 6,
    y: SVG.top + STEPPER.lamp.y - 4,
    width: STEPPER.lamp.x + STEPPER.lamp.width - STEPPER.switch.x + 12,
    height: STEPPER.shutterY - STEPPER.lamp.y + 12,
  },
  /** The handwritten hint, right of the lamp (sheet coordinates). */
  hintAt: { x: 384, y: 168 },
} as const;
