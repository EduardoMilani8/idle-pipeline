// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- datacenter). debug.test.ts checks that the end still
// completes the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const DATACENTER_DEBUG: EraDebugPresets = {
  middle: {
    'datacenter.rack': 1,
    'datacenter.servidores': 8,
    'datacenter.geracao': 10,
    'datacenter.paralelizacao': 4,
    'datacenter.energia': 5,
    'datacenter.rede': 2,
    'datacenter.refrigeracao': 1,
  },
  end: {
    'datacenter.rack': 1,
    'datacenter.servidores': 13,
    'datacenter.geracao': 25,
    'datacenter.paralelizacao': 10,
    'datacenter.energia': 10,
    'datacenter.rede': 3,
    'datacenter.refrigeracao': 2,
  },
};
