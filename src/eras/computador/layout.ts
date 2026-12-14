// Where things are on the computer era's page. The drawing is an SVG placed
// at (left, top) of the 1280 × 800 sheet. The click target (the keyboard:
// "tu és o usuário") is given in sheet coordinates, from the same numbers.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

const KEYBOARD = { x: 760, y: 380, width: 250, height: 72 } as const;

export const COMPUTADOR_LAYOUT = {
  svg: SVG,
  /** The CPU from Era 2 in its socket. */
  cpu: { x: 230, y: 70, size: 170 },
  /** Four RAM slots. */
  ram: { x: 490, y: 50, width: 26, height: 200, gap: 36, slots: 4 },
  /** The disk (tape, floppy, hard disk, SSD). */
  disk: { x: 210, y: 330, width: 160, height: 110 },
  /** The video card. */
  video: { x: 430, y: 330, width: 130, height: 70 },
  /** The terminal: the programs in memory and the CPU utilization. */
  terminal: { x: 720, y: 30, width: 350, height: 320 },
  keyboard: KEYBOARD,
  clickTarget: { x: SVG.left + KEYBOARD.x, y: SVG.top + KEYBOARD.y, width: KEYBOARD.width, height: KEYBOARD.height },
  /** The hint, under the keyboard (sheet coordinates). */
  hintAt: { x: SVG.left + KEYBOARD.x, y: SVG.top + KEYBOARD.y + KEYBOARD.height + 14 },
} as const;
