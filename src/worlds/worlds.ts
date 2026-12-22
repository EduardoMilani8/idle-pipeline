// The five worlds, as data. After the Earth, each departure leads to another
// one, where the route starts again from the sand (or what passes for it) and
// physics changes some prices.
//
// The Earth has the whole route, up to orbit. On the other worlds the route
// ends with the AI era: once trained, it builds the cities and the network by
// itself, and the player can leave.
import { ERA_IDS } from '../eras/ids';

export type WorldId = 'terra' | 'lua' | 'marte' | 'europa' | 'mercurio';

/** Light and dark taking turns (the Moon's fortnights, the dust storms of Mars). */
export interface WorldCycle {
  /** One whole turn, in seconds of play. */
  seconds: number;
  /** How much of it is dark, at the end of the turn. */
  darkSeconds: number;
  /** Production in the light and in the dark; the average of a turn is ×1. */
  light: number;
  dark: number;
}

export interface World {
  id: WorldId;
  /** The last era of its route. */
  lastEra: string;
  /** Upgrade id → how many times its cost, compared with the Earth. */
  costs: Readonly<Record<string, number>>;
  cycle?: WorldCycle;
  /** Real values, shown on the map. */
  facts: {
    /** Average time light takes from the Earth, in seconds. */
    lightSeconds: number;
    /** Days of travel from the Earth with the rockets of today. */
    travelDays: number;
    /** Average surface temperature, °C. */
    celsius: number;
    /** Surface gravity, compared with the Earth. */
    gravity: number;
    /** Sunlight, compared with the Earth. */
    sunlight: number;
  };
}

export const WORLDS: readonly World[] = [
  {
    id: 'terra',
    lastEra: ERA_IDS.orbita,
    costs: {},
    facts: { lightSeconds: 0, travelDays: 0, celsius: 15, gravity: 1, sunlight: 1 },
  },
  {
    id: 'lua',
    lastEra: ERA_IDS.ia,
    // vacuum: chips love it, hot machines hate it
    costs: { 'transistor.sala': 0.2, 'datacenter.refrigeracao': 4 },
    // two weeks of Sun, two weeks of night
    cycle: { seconds: 120, darkSeconds: 60, light: 1.5, dark: 0.5 },
    facts: { lightSeconds: 1.3, travelDays: 3, celsius: -20, gravity: 0.17, sunlight: 1 },
  },
  {
    id: 'marte',
    lastEra: ERA_IDS.ia,
    // iron in the sand, fine dust everywhere, free cold, far from the Earth's internet
    costs: { 'materia.purificacao': 2, 'materia.pureza': 1.2, 'transistor.sala': 2, 'rede.internet': 3, 'datacenter.refrigeracao': 0.1 },
    // dust storms
    cycle: { seconds: 240, darkSeconds: 40, light: 1.1, dark: 0.5 },
    facts: { lightSeconds: 750, travelDays: 210, celsius: -63, gravity: 0.38, sunlight: 0.43 },
  },
  {
    id: 'europa',
    lastEra: ERA_IDS.ia,
    // kilometres of ice over the rock, Jupiter's radiation, hardly any Sun
    costs: { 'materia.extracao': 2.5, 'computador.ram': 1.5, 'datacenter.refrigeracao': 0.05, 'datacenter.energia': 2.5 },
    facts: { lightSeconds: 2_600, travelDays: 2_000, celsius: -160, gravity: 0.13, sunlight: 0.04 },
  },
  {
    id: 'mercurio',
    lastEra: ERA_IDS.ia,
    // seven Suns: free furnaces and energy, but nowhere to put the heat
    costs: { 'materia.forno': 0.2, 'cpu.clock': 1.3, 'datacenter.energia': 0.2, 'datacenter.refrigeracao': 6 },
    facts: { lightSeconds: 480, travelDays: 2_500, celsius: 167, gravity: 0.38, sunlight: 6.7 },
  },
];

/** An unknown id (a save from a newer version) means the Earth. */
export function worldOf(id: string): World {
  return WORLDS.find((world) => world.id === id) ?? WORLDS[0];
}
