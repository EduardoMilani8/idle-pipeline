// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- continente). debug.test.ts checks that the end still
// completes the era.
import type { EraDebugPresets } from '../debug-presets';

export const CONTINENTE_DEBUG: EraDebugPresets = {
  middle: {
    'continente.repetidor': 1,
    'continente.cidades': 4,
    'continente.backbone': 8,
    'continente.regioes': 2,
    'continente.cdn': 2,
    'continente.consistencia': 1,
    'continente.aplicacoes': 12,
  },
  end: {
    'continente.repetidor': 1,
    'continente.cidades': 8,
    'continente.backbone': 15,
    'continente.regioes': 4,
    'continente.cdn': 5,
    'continente.consistencia': 2,
    'continente.aplicacoes': 25,
  },
};
