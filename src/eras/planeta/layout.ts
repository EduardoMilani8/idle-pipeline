// Where things are on the planet era's page. The drawing is an SVG placed at
// (left, top) of the 1280 × 800 sheet. The click target (the porthole: "tu
// acendes as cidades") is given in sheet coordinates, from the same numbers.
import { COASTS, terminator, type Point } from './world';

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The world map: a plate carrée without the poles. */
const MAP = { x: 0, y: 0, width: 690, height: 262, north: 80, south: -57 } as const;
const PER_LON = MAP.width / 360;
const PER_LAT = MAP.height / (MAP.north - MAP.south);

/** The station's porthole, top right. */
const PORTHOLE = { x: 862, y: 72, r: 68 } as const;

export const PLANETA_LAYOUT = {
  svg: SVG,
  map: { ...MAP, perLon: PER_LON, perLat: PER_LAT },
  porthole: PORTHOLE,
  /** The Kardashev scale, from 0,7 to 1,05. */
  scale: { x: 0, y: 330, width: 690, from: 0.7, to: 1.05 },
  /** The warming, 0 to 4 °C. */
  heat: { x: 0, y: 408, width: 690, height: 16, max: 4 },
  mix: { x: 0, y: 492, width: 690, height: 14 },
  /** Production by power: one tent per energy mix. */
  chart: { x: 772, y: 196, width: 324, height: 172 },
  facts: { x: 756, y: 438 },
  clickTarget: { x: SVG.left + PORTHOLE.x - PORTHOLE.r, y: SVG.top + PORTHOLE.y - PORTHOLE.r, width: PORTHOLE.r * 2, height: PORTHOLE.r * 2 },
  /** The hint, to the right of the porthole (sheet coordinates). */
  hintAt: { x: SVG.left + PORTHOLE.x + PORTHOLE.r + 16, y: SVG.top + PORTHOLE.y - 26 },
} as const;

export const mapX = (lon: number) => MAP.x + (lon + 180) * PER_LON;
export const mapY = (lat: number) => MAP.y + (MAP.north - lat) * PER_LAT;
export const placeOf = ([lon, lat]: Point): [number, number] => [mapX(lon), mapY(lat)];

const pathOf = (points: readonly Point[]) => points.map((point, i) => `${i === 0 ? 'M' : 'L'}${placeOf(point).map((n) => n.toFixed(1)).join(' ')}`).join(' ');

/** The coasts, as one SVG path. */
export const LAND = COASTS.map((coast) => `${pathOf(coast)} Z`).join(' ');
export const cablePath = pathOf;

/**
 * The night with noon at longitude 180, repeated three times around the
 * world, so sliding it one turn to the left loops without a seam.
 */
export const NIGHT = (() => {
  const top = MAP.y - 2;
  const points: string[] = [];
  for (let lon = -180; lon <= 900; lon += 10) points.push(`${mapX(lon).toFixed(1)} ${Math.min(MAP.y + MAP.height + 40, Math.max(top - 40, mapY(terminator(lon - 180)))).toFixed(1)}`);
  return `M${mapX(-180)} ${top - 40} L${points.join(' L')} L${mapX(900)} ${top - 40} Z`;
})();

/** Along the Kardashev scale. */
export const scaleX = (k: number) => {
  const s = PLANETA_LAYOUT.scale;
  return s.x + ((Math.min(s.to, Math.max(s.from, k)) - s.from) / (s.to - s.from)) * s.width;
};
/** Along the warming bar. */
export const heatX = (celsius: number) => {
  const h = PLANETA_LAYOUT.heat;
  return h.x + (Math.min(h.max, celsius) / h.max) * h.width;
};
