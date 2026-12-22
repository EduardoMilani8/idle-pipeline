// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- planeta). debug.test.ts checks that the end still
// completes the era.
import type { EraDebugPresets } from '../debug-presets';

export const PLANETA_DEBUG: EraDebugPresets = {
  middle: {
    'planeta.rede': 1,
    'planeta.energia': 6,
    'planeta.matriz': 3,
    'planeta.radiadores': 1,
    'planeta.eficiencia': 15,
    'planeta.cabos': 3,
    'planeta.satelites': 2,
  },
  end: {
    'planeta.rede': 1,
    'planeta.energia': 14,
    'planeta.matriz': 4,
    'planeta.radiadores': 4,
    'planeta.eficiencia': 36,
    'planeta.cabos': 5,
    'planeta.satelites': 4,
  },
};
