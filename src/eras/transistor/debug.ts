// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- transistor). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const TRANSISTOR_DEBUG: EraDebugPresets = {
  middle: {
    'transistor.obturador': 1,
    'transistor.mascara': 6,
    'transistor.lampada': 18,
    'transistor.sala': 2,
    'transistor.lente': 1,
  },
  end: {
    'transistor.obturador': 1,
    'transistor.mascara': 8,
    'transistor.lampada': 35,
    'transistor.sala': 5,
    'transistor.lente': 4,
  },
};
