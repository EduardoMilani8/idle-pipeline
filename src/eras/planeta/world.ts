// The world map: low-detail coasts, the big cities, the continents in the
// order the cables reach them, and the light of day at each place. Longitude
// and latitude in degrees. Pure data and functions.
import { OUTLINE as SOUTH_AMERICA } from '../continente/geo';

export type Point = readonly [lon: number, lat: number];

/** Continents in the order the submarine cables reach them, with their people in millions. */
export const CONTINENTS = [
  { id: 'sa', name: 'América do Sul', people: 440 },
  { id: 'na', name: 'América do Norte', people: 610 },
  { id: 'eu', name: 'Europa', people: 745 },
  { id: 'af', name: 'África', people: 1_500 },
  { id: 'as', name: 'Ásia', people: 4_800 },
  { id: 'oc', name: 'Oceania', people: 46 },
] as const;
export type ContinentId = (typeof CONTINENTS)[number]['id'];

export const COASTS: readonly (readonly Point[])[] = [
  SOUTH_AMERICA,
  // North and Central America
  [
    [-168, 66], [-156, 71], [-141, 70], [-128, 70], [-115, 68], [-95, 69], [-82, 68], [-94, 59], [-88, 57], [-82, 55], [-79, 51], [-78, 58], [-73, 62], [-65, 59],
    [-56, 52], [-60, 47], [-66, 45], [-70, 42], [-74, 40], [-76, 35], [-81, 31], [-80, 26], [-82, 29], [-85, 30], [-90, 29], [-97, 27], [-97, 21], [-94, 18],
    [-91, 19], [-87, 21], [-88, 16], [-83, 14], [-83, 10], [-79, 9], [-80, 7], [-85, 11], [-92, 15], [-98, 16], [-105, 20], [-109, 26], [-113, 31], [-110, 23],
    [-115, 30], [-118, 34], [-124, 40], [-124, 48], [-131, 54], [-140, 60], [-152, 59], [-160, 55], [-158, 59], [-165, 61],
  ],
  // Greenland, Baffin
  [[-55, 80], [-30, 80], [-18, 79], [-22, 72], [-32, 68], [-43, 60], [-51, 64], [-54, 70], [-68, 76]],
  [[-80, 73], [-68, 70], [-62, 66], [-70, 62], [-78, 65], [-88, 71]],
  // Europe and Asia
  [
    [-9, 37], [-9, 43], [-2, 43], [-1, 46], [-4, 48], [2, 51], [8, 54], [8, 57], [11, 56], [10, 54], [14, 54], [20, 55], [24, 59], [30, 60], [22, 60], [21, 63],
    [25, 66], [18, 62], [17, 58], [13, 56], [11, 59], [5, 59], [5, 62], [14, 68], [25, 71], [40, 67], [33, 66], [44, 66], [54, 68], [68, 68], [72, 73], [80, 73],
    [105, 78], [113, 74], [130, 71], [140, 73], [160, 70], [179, 69], [179, 65], [177, 62], [164, 60], [162, 55], [157, 51], [156, 58], [142, 59], [135, 54], [141, 52],
    [140, 46], [130, 42], [129, 36], [126, 35], [125, 39], [121, 40], [118, 38], [122, 37], [120, 34], [122, 30], [118, 24], [110, 21], [106, 20], [109, 13], [105, 9],
    [101, 13], [100, 8], [104, 1], [101, 3], [98, 8], [97, 16], [94, 18], [90, 22], [80, 15], [80, 10], [77, 8], [73, 17], [72, 21], [67, 25], [57, 25], [56, 27],
    [50, 30], [48, 30], [51, 25], [56, 26], [60, 22], [55, 17], [44, 13], [39, 21], [35, 28], [34, 31], [36, 36], [30, 36], [26, 38], [29, 41], [41, 41], [39, 45],
    [31, 46], [28, 42], [23, 40], [23, 37], [19, 42], [13, 45], [18, 40], [16, 38], [10, 44], [3, 43], [-1, 37], [-5, 36],
  ],
  // Great Britain, Ireland, Iceland
  [[-5, 50], [1, 51], [0, 53], [-3, 56], [-2, 58], [-5, 58], [-6, 56], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-9, 54]],
  [[-24, 65], [-16, 66], [-14, 65], [-19, 63]],
  // Japan
  [[130, 31], [131, 34], [137, 35], [141, 36], [142, 40], [141, 45], [145, 43], [140, 42], [140, 38], [136, 37], [132, 35], [129, 33]],
  // Africa, Madagascar
  [
    [-6, 36], [10, 37], [11, 33], [20, 31], [33, 31], [37, 22], [43, 12], [51, 12], [45, 2], [40, -3], [41, -15], [35, -20], [35, -24], [32, -29], [27, -34],
    [18, -34], [12, -18], [14, -10], [9, -1], [9, 4], [4, 6], [-8, 4], [-13, 8], [-17, 14], [-17, 21], [-10, 30],
  ],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // Sumatra, Java, Borneo, Sulawesi, New Guinea, the Philippines
  [[95, 5], [106, -6], [102, -5]],
  [[105, -6], [114, -7], [114, -9], [106, -7.5]],
  [[109, 1], [113, -3], [116, -4], [119, 5], [116, 7], [111, 2]],
  [[119, -5], [123, -5], [121, -1], [125, 1], [120, 1]],
  [[131, -1], [141, -3], [148, -8], [143, -9], [138, -8], [133, -4]],
  [[120, 14], [122, 18], [126, 7], [122, 7]],
  // Australia, New Zealand
  [
    [114, -22], [122, -18], [130, -12], [137, -12], [136, -15], [141, -17], [142, -11], [146, -19], [153, -25], [153, -31], [150, -37], [146, -39], [140, -38],
    [138, -34], [131, -31], [124, -33], [115, -34],
  ],
  [[173, -35], [178, -38], [174, -41], [168, -47], [167, -45], [172, -41]],
];

export interface WorldCity {
  lon: number;
  lat: number;
  continent: ContinentId;
  /** Size of its light, 1 to 3. */
  size: number;
}
const city = (continent: ContinentId, lon: number, lat: number, size = 1): WorldCity => ({ continent, lon, lat, size });

export const WORLD_CITIES: readonly WorldCity[] = [
  city('sa', -46.6, -23.5, 3), city('sa', -43.2, -22.9, 2), city('sa', -58.4, -34.6, 2), city('sa', -74.1, 4.7, 2), city('sa', -77, -12, 2), city('sa', -70.7, -33.4),
  city('sa', -66.9, 10.5), city('sa', -38.5, -3.7), city('sa', -38.5, -13), city('sa', -47.9, -15.8), city('sa', -51.2, -30), city('sa', -60, -3.1),
  city('na', -74, 40.7, 3), city('na', -118.2, 34, 3), city('na', -99.1, 19.4, 3), city('na', -87.6, 41.9, 2), city('na', -95.4, 29.8, 2), city('na', -80.2, 25.8), city('na', -79.4, 43.7),
  city('na', -122.4, 37.8, 2), city('na', -84.4, 33.7), city('na', -104.9, 39.7), city('na', -123.1, 49.3), city('na', -90.5, 14.6), city('na', -82.4, 23.1),
  city('eu', -0.1, 51.5, 3), city('eu', 2.3, 48.9, 3), city('eu', 37.6, 55.8, 3), city('eu', -3.7, 40.4, 2), city('eu', 13.4, 52.5, 2), city('eu', 12.5, 41.9), city('eu', 30.5, 50.5),
  city('eu', -9.1, 38.7), city('eu', 21, 52.2), city('eu', 18.1, 59.3), city('eu', 29, 41, 2),
  city('af', 31.2, 30, 3), city('af', 3.4, 6.5, 3), city('af', 28, -26.2, 2), city('af', 15.3, -4.3, 2), city('af', 36.8, -1.3), city('af', -7.6, 33.6), city('af', 18.4, -33.9),
  city('af', -17.4, 14.7), city('af', 38.7, 9), city('af', 32.5, 15.6), city('af', 13.2, -8.8),
  city('as', 139.7, 35.7, 3), city('as', 121.5, 31.2, 3), city('as', 77.2, 28.6, 3), city('as', 72.8, 19, 3), city('as', 116.4, 39.9, 3), city('as', 114, 22.4, 3), city('as', 126.9, 37.5, 2),
  city('as', 106.8, -6.2, 3), city('as', 121, 14.6, 2), city('as', 100.5, 13.8, 2), city('as', 90.4, 23.8, 2), city('as', 88.4, 22.6, 2), city('as', 67, 24.9, 2), city('as', 51.4, 35.7, 2),
  city('as', 103.8, 1.4), city('as', 55.3, 25.2), city('as', 46.7, 24.6), city('as', 80.3, 13), city('as', 104.1, 30.7, 2), city('as', 82.9, 55), city('as', 106.7, 10.8),
  city('oc', 151.2, -33.9, 2), city('oc', 145, -37.8, 2), city('oc', 153, -27.5), city('oc', 115.9, -31.9), city('oc', 174.8, -36.9),
];

/** Submarine cables, by the level that lays them: landing points on the coast. */
export const CABLES: readonly { level: number; path: readonly Point[] }[] = [
  { level: 1, path: [[-38.5, -3.7], [-55, 12], [-80.2, 25.8]] },
  { level: 1, path: [[-43.2, -22.9], [-30, -5], [-50, 20], [-74, 40.7]] },
  { level: 2, path: [[-74, 40.7], [-40, 46], [-5, 50]] },
  { level: 2, path: [[-38.5, -3.7], [-28, 15], [-9.1, 38.7]] },
  { level: 3, path: [[-9.1, 38.7], [-20, 25], [-20, 10], [3.4, 6.5], [6, -15], [18.4, -33.9]] },
  { level: 3, path: [[-38.5, -3.7], [-10, -8], [13.2, -8.8]] },
  { level: 4, path: [[31.2, 31], [38, 20], [46, 12], [60, 15], [72.8, 19]] },
  { level: 4, path: [[72.8, 19], [78, 6], [95, 6], [103.8, 1.4], [110, 12], [114, 22.4], [128, 28], [139.7, 35.7]] },
  { level: 4, path: [[139.7, 35.7], [160, 42], [179.9, 44]] },
  { level: 4, path: [[-179.9, 44], [-150, 44], [-122.4, 37.8]] },
  { level: 5, path: [[103.8, 1.4], [107, -8], [112, -22], [115.9, -31.9]] },
  { level: 5, path: [[151.2, -33.9], [163, -33], [174.8, -36.9]] },
  { level: 5, path: [[151.2, -33.9], [158, -20], [179.9, 0]] },
  { level: 5, path: [[-179.9, 0], [-150, 22], [-118.2, 34]] },
];

/** The Sun over the southern tropic: the December solstice. */
const DECLINATION = (-23.4 * Math.PI) / 180;
const RAD = Math.PI / 180;

/** Sine of the Sun's height over a place, with noon at longitude `noon`. Below zero it is night. */
export function sunHeight(lon: number, lat: number, noon: number): number {
  return Math.sin(lat * RAD) * Math.sin(DECLINATION) + Math.cos(lat * RAD) * Math.cos(DECLINATION) * Math.cos((lon - noon) * RAD);
}

/** Latitude where day meets night at a longitude, with noon at 0°: it is night north of it. */
export function terminator(lon: number): number {
  return Math.atan(-Math.cos(lon * RAD) / Math.tan(DECLINATION)) / RAD;
}

export const CITY_COUNT_BY_CONTINENT = Object.fromEntries(
  CONTINENTS.map(({ id }) => [id, WORLD_CITIES.filter((place) => place.continent === id).length]),
) as Record<ContinentId, number>;
