// Where things are on the orbit era's page. The drawing is an SVG placed at
// (left, top) of the 1280 × 800 sheet. The click target (the launch pad: "tu
// és o foguete") is given in sheet coordinates, from the same numbers.
const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The launch pad, top right. */
const PAD = { x: 640, y: 0, width: 116, height: 158 } as const;

export const ORBITA_LAYOUT = {
  svg: SVG,
  /** The celestial chart: the Earth and three orbits (not to scale). */
  sky: { x: 285, y: 292, outer: 278, earth: 30, orbits: [58, 138, 236] },
  pad: PAD,
  /** What the rocket is made of. */
  made: { x: 640, y: 208, width: 456, height: 18 },
  /** What arrives by Δv, one line per propellant. */
  chart: { x: 676, y: 296, width: 240, height: 172, from: 8, to: 16, decades: 3 },
  /** A memory word: 64 bits and the 8 of the code. */
  word: { x: 962, y: 296, columns: 9, rows: 8, cell: 13, gap: 2 },
  facts: { x: 640, y: 540 },
  clickTarget: { x: SVG.left + PAD.x, y: SVG.top + PAD.y, width: PAD.width, height: PAD.height },
  /** The hint, to the right of the pad (sheet coordinates). */
  hintAt: { x: SVG.left + PAD.x + PAD.width + 18, y: SVG.top + PAD.y + 22 },
} as const;

/** Along the chart's Δv axis, km/s. */
export const chartX = (deltaV: number) => {
  const g = ORBITA_LAYOUT.chart;
  return g.x + ((Math.min(g.to, Math.max(g.from, deltaV)) - g.from) / (g.to - g.from)) * g.width;
};
/** Along the chart's share axis: from 100% down, three decades. */
export const chartY = (share: number) => {
  const g = ORBITA_LAYOUT.chart;
  return g.y + (Math.min(g.decades, -Math.log10(Math.max(1e-9, share))) / g.decades) * g.height;
};
