// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- memoria). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const MEMORIA_DEBUG: EraDebugPresets = {
  middle: {
    'memoria.controlador': 1,
    'memoria.clock': 12,
    'memoria.l1': 4,
    'memoria.canais': 1,
    'memoria.l2': 1,
    'memoria.vias': 1,
  },
  end: {
    'memoria.controlador': 1,
    'memoria.clock': 21,
    'memoria.l1': 7,
    'memoria.canais': 2,
    'memoria.l2': 5,
    'memoria.vias': 3,
    'memoria.l3': 4,
    'memoria.prefetcher': 3,
  },
};
