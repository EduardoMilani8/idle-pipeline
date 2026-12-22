// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- orbita). debug.test.ts checks that the end still
// completes the era.
import type { EraDebugPresets } from '../debug-presets';

export const ORBITA_DEBUG: EraDebugPresets = {
  middle: {
    'orbita.plataforma': 1,
    'orbita.foguete': 7,
    'orbita.montagem': 8,
    'orbita.propelente': 2,
    'orbita.estagios': 1,
    'orbita.reuso': 3,
    'orbita.destino': 1,
    'orbita.ecc': 1,
  },
  end: {
    'orbita.plataforma': 1,
    'orbita.foguete': 14,
    'orbita.montagem': 15,
    'orbita.propelente': 4,
    'orbita.estagios': 2,
    'orbita.reuso': 4,
    'orbita.destino': 2,
    'orbita.ecc': 3,
  },
};
