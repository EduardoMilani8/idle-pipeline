// Every era that a world changes still has to be playable there, with an empty
// Laboratory (the worst case). `npm run sim -- marte` prints the whole route.
import { describe, expect, it } from 'vitest';
import { worldSetups } from '../sim/eras';
import { checkGoals, simulateEra } from '../sim/pacing';
import { WORLDS } from './worlds';

for (const world of WORLDS.filter(({ id }) => id !== 'terra')) {
  describe(world.id, () => {
    for (const setup of worldSetups(world)) {
      if (!Object.keys(world.costs).some((id) => id.startsWith(`${setup.id}.`))) continue; // same as on the Earth
      it(`${setup.id} keeps its pace`, () => {
        for (const check of checkGoals(simulateEra(setup), setup.goals)) expect(check.ok, `${check.label}: ${check.detail}`).toBe(true);
      });
    }
  });
}
