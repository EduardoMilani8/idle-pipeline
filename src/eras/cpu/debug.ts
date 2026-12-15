// Levels for the test panel (?debug, "Momento da era"): this era in the
// middle and at the end of a playthrough, taken from the simulator
// (npm run sim -- cpu). debug.test.ts checks that the end still completes
// the era, so a change in balance.ts that breaks them fails the tests.
import type { EraDebugPresets } from '../debug-presets';

export const CPU_DEBUG: EraDebugPresets = {
  middle: {
    'cpu.oscillator': 1,
    'cpu.clock': 22,
    'cpu.pipeline': 4,
    'cpu.width': 3,
    'cpu.predictor': 2,
  },
  end: {
    'cpu.oscillator': 1,
    'cpu.clock': 33,
    'cpu.pipeline': 4,
    'cpu.width': 4,
    'cpu.predictor': 2,
    'cpu.superscalar': 2,
    'cpu.registers': 5,
  },
};
