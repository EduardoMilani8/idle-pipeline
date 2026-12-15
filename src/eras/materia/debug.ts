// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- materia). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const MATERIA_DEBUG: EraDebugPresets = {
  middle: {
    'materia.esteira': 1,
    'materia.extracao': 8,
    'materia.forno': 7,
    'materia.purificacao': 8,
    'materia.cristal': 6,
    'materia.fatiamento': 5,
    'materia.diametro': 2,
    'materia.pureza': 3,
  },
  end: {
    'materia.esteira': 1,
    'materia.extracao': 11,
    'materia.forno': 10,
    'materia.purificacao': 11,
    'materia.cristal': 10,
    'materia.fatiamento': 8,
    'materia.diametro': 3,
    'materia.pureza': 7,
  },
};
