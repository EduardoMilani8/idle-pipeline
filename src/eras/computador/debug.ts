// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- computador). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const COMPUTADOR_DEBUG: EraDebugPresets = {
  middle: {
    'computador.monitor': 1,
    'computador.programas': 15,
    'computador.ram': 5,
    'computador.so': 2,
  },
  end: {
    'computador.monitor': 1,
    'computador.programas': 29,
    'computador.ram': 9,
    'computador.so': 3,
    'computador.disco': 3,
    'computador.video': 4,
  },
};
