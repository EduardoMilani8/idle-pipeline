// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- ia). debug.test.ts checks that the end still completes the
// era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const IA_DEBUG: EraDebugPresets = {
  middle: {
    'ia.script': 1,
    'ia.gpus': 5,
    'ia.precisao': 1,
    'ia.interconexao': 0,
    'ia.parametros': 7,
    'ia.dados': 7,
    'ia.arquitetura': 1,
  },
  end: {
    'ia.script': 1,
    'ia.gpus': 14,
    'ia.precisao': 3,
    'ia.interconexao': 2,
    'ia.parametros': 16,
    'ia.dados': 16,
    'ia.arquitetura': 3,
  },
};
