// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- cidade). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const CIDADE_DEBUG: EraDebugPresets = {
  middle: {
    'cidade.rele': 1,
    'cidade.bairros': 6,
    'cidade.usinas': 10,
    'cidade.baterias': 1,
    'cidade.rede': 1,
    'cidade.milha': 2,
    'cidade.borda': 2,
    'cidade.servicos': 9,
  },
  end: {
    'cidade.rele': 1,
    'cidade.bairros': 11,
    'cidade.usinas': 19,
    'cidade.baterias': 3,
    'cidade.rede': 3,
    'cidade.milha': 3,
    'cidade.borda': 3,
    'cidade.servicos': 18,
  },
};
