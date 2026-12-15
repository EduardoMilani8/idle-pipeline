// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- rede). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const REDE_DEBUG: EraDebugPresets = {
  middle: {
    'rede.cabo': 1,
    'rede.computadores': 19,
    'rede.servidor': 10,
    'rede.servicos': 11,
    'rede.concentrador': 2,
  },
  end: {
    'rede.cabo': 1,
    'rede.computadores': 30,
    'rede.servidor': 26,
    'rede.servicos': 34,
    'rede.concentrador': 3,
    'rede.cabeamento': 2,
    'rede.internet': 4,
  },
};
