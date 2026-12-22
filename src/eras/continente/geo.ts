// The continent: South America, with real places. City coordinates (longitude,
// latitude), the outline, the great-circle distance, and what the network
// makes of them: who is closest to each region, and how far the replicas are.
// Pure functions; the heavy ones remember their results, because the rules
// run ten times per second and only a purchase changes the network.

export interface City {
  name: string;
  lon: number;
  lat: number;
}

/** In the order they join the network. */
export const CITIES: readonly City[] = [
  { name: 'São Paulo', lon: -46.6, lat: -23.5 },
  { name: 'Rio de Janeiro', lon: -43.2, lat: -22.9 },
  { name: 'Belo Horizonte', lon: -43.9, lat: -19.9 },
  { name: 'Curitiba', lon: -49.3, lat: -25.4 },
  { name: 'Porto Alegre', lon: -51.2, lat: -30 },
  { name: 'Brasília', lon: -47.9, lat: -15.8 },
  { name: 'Salvador', lon: -38.5, lat: -13 },
  { name: 'Buenos Aires', lon: -58.4, lat: -34.6 },
  { name: 'Montevidéu', lon: -56.2, lat: -34.9 },
  { name: 'Recife', lon: -34.9, lat: -8 },
  { name: 'Fortaleza', lon: -38.5, lat: -3.7 },
  { name: 'Goiânia', lon: -49.3, lat: -16.7 },
  { name: 'Santiago', lon: -70.7, lat: -33.4 },
  { name: 'Córdoba', lon: -64.2, lat: -31.4 },
  { name: 'Assunção', lon: -57.6, lat: -25.3 },
  { name: 'Belém', lon: -48.5, lat: -1.5 },
  { name: 'Lima', lon: -77, lat: -12 },
  { name: 'Bogotá', lon: -74.1, lat: 4.7 },
  { name: 'Medellín', lon: -75.6, lat: 6.2 },
  { name: 'Caracas', lon: -66.9, lat: 10.5 },
  { name: 'Manaus', lon: -60, lat: -3.1 },
  { name: 'Quito', lon: -78.5, lat: -0.2 },
  { name: 'Guayaquil', lon: -79.9, lat: -2.2 },
  { name: 'La Paz', lon: -68.1, lat: -16.5 },
  { name: 'Santa Cruz', lon: -63.2, lat: -17.8 },
  { name: 'Campo Grande', lon: -54.6, lat: -20.4 },
  { name: 'Cuiabá', lon: -56.1, lat: -15.6 },
  { name: 'Cali', lon: -76.5, lat: 3.4 },
  { name: 'Rosário', lon: -60.6, lat: -32.9 },
  { name: 'Mendoza', lon: -68.8, lat: -32.9 },
  { name: 'São Luís', lon: -44.3, lat: -2.5 },
  { name: 'Natal', lon: -35.2, lat: -5.8 },
  { name: 'Florianópolis', lon: -48.5, lat: -27.6 },
  { name: 'Arequipa', lon: -71.5, lat: -16.4 },
  { name: 'Concepción', lon: -73, lat: -36.8 },
  { name: 'Maracaibo', lon: -71.6, lat: 10.6 },
  { name: 'Barranquilla', lon: -74.8, lat: 11 },
  { name: 'Trujillo', lon: -79, lat: -8.1 },
  { name: 'Cusco', lon: -72, lat: -13.5 },
  { name: 'Antofagasta', lon: -70.4, lat: -23.6 },
  { name: 'Salta', lon: -65.4, lat: -24.8 },
  { name: 'Bahía Blanca', lon: -62.3, lat: -38.7 },
  { name: 'Porto Velho', lon: -63.9, lat: -8.8 },
  { name: 'Palmas', lon: -48.3, lat: -10.2 },
  { name: 'Georgetown', lon: -58.2, lat: 6.8 },
  { name: 'Puerto Montt', lon: -72.9, lat: -41.5 },
  { name: 'Comodoro Rivadavia', lon: -67.5, lat: -45.9 },
  { name: 'Punta Arenas', lon: -70.9, lat: -53.2 },
];

/** Where the cloud regions open, in order (indexes of CITIES): far from the ones before. */
export const REGION_CITIES: readonly number[] = ['São Paulo', 'Fortaleza', 'Buenos Aires', 'Bogotá', 'Santiago', 'Lima', 'Manaus', 'Brasília', 'Caracas', 'Santa Cruz', 'Belém', 'Porto Alegre'].map(
  (name) => CITIES.findIndex((city) => city.name === name),
);

/** The coast, from the Caribbean clockwise (longitude, latitude). */
export const OUTLINE: readonly (readonly [number, number])[] = [
  [-77.4, 8.6], [-75.6, 10.6], [-74.2, 11.3], [-72.2, 12.2], [-71.4, 11.1], [-70, 12.1], [-68.3, 10.8], [-66, 10.6], [-64.4, 10.2], [-62, 10.7],
  [-60.8, 8.6], [-58.6, 7.4], [-57, 6], [-54, 5.8], [-51.7, 4.3], [-50, 1.8], [-50.6, 0], [-48.4, -0.7], [-46, -1.1], [-44.2, -2.4],
  [-41.5, -2.9], [-38.5, -3.6], [-35.4, -5.1], [-34.7, -7.4], [-35.2, -9.2], [-37, -11.2], [-38.4, -13], [-39, -15.6], [-39.2, -17.9], [-40.3, -20.4],
  [-41, -22], [-43.2, -23.1], [-46.4, -24.2], [-48.4, -25.8], [-48.5, -28.3], [-50.1, -30.6], [-52.1, -32.3], [-53.5, -34.1], [-55, -34.9], [-57.8, -34.3],
  [-57.2, -36.2], [-57.6, -38.2], [-62, -39], [-62.4, -40.8], [-65, -41], [-63.8, -42.6], [-65.4, -44.7], [-67.4, -46], [-65.8, -47.6], [-67.6, -49.9],
  [-69, -51.4], [-68.4, -52.5], [-65.4, -54.8], [-68.6, -55.4], [-72, -54], [-74.6, -51.5], [-75.6, -48], [-74.4, -45], [-73, -42], [-73.8, -39.8],
  [-73.4, -37], [-71.6, -33.4], [-71.5, -30], [-70.6, -25.5], [-70.2, -20], [-70.5, -18.3], [-72.6, -17], [-76.2, -14], [-77.3, -12], [-79, -8.2],
  [-81, -6], [-81.3, -4.4], [-80, -3.2], [-80.9, -2.1], [-80.1, 0], [-78.9, 1.6], [-77.5, 3.8], [-77.4, 6], [-77.9, 7.3],
];

const RAD = Math.PI / 180;
/** Great-circle distance in km (haversine). */
export function distanceKm(a: City, b: City): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The city each new city's fiber connects to: the closest one already on the network. */
export const PARENT: readonly number[] = CITIES.map((city, i) => {
  let best = -1;
  for (let j = 0; j < i; j++) if (best < 0 || distanceKm(city, CITIES[j]) < distanceKm(city, CITIES[best])) best = j;
  return best;
});

/** The regions open with `regions` of them, among the first `cities` cities. */
export const openRegions = (cities: number, regions: number): number[] => REGION_CITIES.filter((index) => index < cities).slice(0, regions);

export interface Reach {
  /** For each city on the network, its region (index of CITIES) and the distance to it, km. */
  home: { region: number; km: number }[];
  /** Mean distance from a city to its region, km. */
  meanKm: number;
  /** Mean distance a write waits for beyond its region, km: the farthest replica, or the majority. */
  allKm: number;
  majorityKm: number;
}

const cache = new Map<string, Reach>();
const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;

/** Who answers each city, and how far the replicas are from there. */
export function reach(cities: number, regions: number): Reach {
  const key = `${cities}/${regions}`;
  const known = cache.get(key);
  if (known) return known;
  const open = openRegions(cities, regions);
  const home = CITIES.slice(0, cities).map((city) => {
    const region = open.reduce((best, index) => (distanceKm(city, CITIES[index]) < distanceKm(city, CITIES[best]) ? index : best));
    return { region, km: distanceKm(city, CITIES[region]) };
  });
  /** Distances from each region to the others, closest first. */
  const others = new Map(
    open.map((index) => [
      index,
      open
        .filter((other) => other !== index)
        .map((other) => distanceKm(CITIES[index], CITIES[other]))
        .sort((a, b) => a - b),
    ]),
  );
  // a majority of R copies needs ⌊R ÷ 2⌋ others besides the region itself
  const needed = Math.floor(open.length / 2);
  const result: Reach = {
    home,
    meanKm: mean(home.map((h) => h.km)),
    allKm: mean(home.map((h) => others.get(h.region)!.at(-1) ?? 0)),
    majorityKm: mean(home.map((h) => (needed > 0 ? others.get(h.region)![needed - 1] : 0))),
  };
  cache.set(key, result);
  return result;
}

/** The fiber's way from a city to another, city by city, along the network. */
export function route(from: number, to: number): number[] {
  const up = (index: number) => {
    const path = [index];
    while (PARENT[path.at(-1)!] >= 0) path.push(PARENT[path.at(-1)!]);
    return path;
  };
  const a = up(from);
  const b = up(to);
  const meet = a.find((index) => b.includes(index))!;
  return [...a.slice(0, a.indexOf(meet) + 1), ...b.slice(0, b.indexOf(meet)).reverse()];
}
