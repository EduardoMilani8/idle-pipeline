// Where things are on the AI era's page. The drawing is an SVG placed at
// (left, top) of the 1280 × 800 sheet. The click target (the weights: "tu
// ajustas os pesos") is given in sheet coordinates, from the same numbers.

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The loss × compute chart, log–log, on the left. */
const CHART = { x: 80, y: 40, width: 540, height: 380 } as const;

/** The weights: a row of sliders, top right. */
const WEIGHTS = { x: 700, y: 24, width: 208, height: 84, sliders: 8 } as const;

/** The campus: one square per GPU (or per group of them), 16 × 4. */
const CAMPUS = { x: 700, y: 300, columns: 16, rows: 4, cell: 16, gap: 22 } as const;

export const IA_LAYOUT = {
  svg: SVG,
  chart: CHART,
  /** "Onde está o erro", under the chart. */
  where: { x: CHART.x, y: CHART.y + CHART.height + 78, width: CHART.width, height: 14 },
  weights: WEIGHTS,
  model: { x: 700, y: 146 },
  campus: CAMPUS,
  clickTarget: { x: SVG.left + WEIGHTS.x, y: SVG.top + WEIGHTS.y, width: WEIGHTS.width, height: WEIGHTS.height },
  /** The hint, to the right of the weights (sheet coordinates). */
  hintAt: { x: SVG.left + WEIGHTS.x + WEIGHTS.width + 16, y: SVG.top + WEIGHTS.y + 22 },
} as const;

/** Squares drawn for the campus. */
export const GPU_CELLS = CAMPUS.columns * CAMPUS.rows;
