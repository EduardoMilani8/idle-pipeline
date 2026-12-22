// Where things are on the continent era's page. The drawing is an SVG placed
// at (left, top) of the 1280 × 800 sheet. The click target (the fiber: "tu és
// o sinal na fibra") is given in sheet coordinates, from the same numbers.
import { CITIES, OUTLINE, type City } from './geo';

const SVG = { left: 60, top: 150, width: 1120, height: 620 } as const;

/** The map's projection: degrees to pixels (longitude shrunk for the middle of the continent). */
const MAP = { x: 0, y: 0, west: -82, north: 13, perLon: 8, perLat: 8.6 } as const;

/** The strand of fiber, top of the right side. */
const FIBER = { x: 450, y: 24, width: 300, height: 64 } as const;

export const CONTINENTE_LAYOUT = {
  svg: SVG,
  map: MAP,
  fiber: FIBER,
  latency: { x: 450, y: 152, width: 646, height: 14 },
  /** Latency by number of regions, one line per consistency. */
  chart: { x: 490, y: 268, width: 300, height: 170 },
  facts: { x: 868, y: 268 },
  traffic: { x: 450, y: 524, width: 646, height: 12 },
  clickTarget: { x: SVG.left + FIBER.x, y: SVG.top + FIBER.y, width: FIBER.width, height: FIBER.height },
  /** The hint, to the right of the fiber (sheet coordinates). */
  hintAt: { x: SVG.left + FIBER.x + FIBER.width + 18, y: SVG.top + FIBER.y + 8 },
} as const;

export const mapX = (lon: number) => MAP.x + (lon - MAP.west) * MAP.perLon;
export const mapY = (lat: number) => MAP.y + (MAP.north - lat) * MAP.perLat;

/** A place's position on the map. */
export const placeOf = (city: City): [number, number] => [mapX(city.lon), mapY(city.lat)];
export const CITY_AT: readonly (readonly [number, number])[] = CITIES.map(placeOf);

/** The coast as an SVG path. */
export const COAST = `${OUTLINE.map(([lon, lat], i) => `${i === 0 ? 'M' : 'L'}${mapX(lon).toFixed(1)} ${mapY(lat).toFixed(1)}`).join(' ')} Z`;
