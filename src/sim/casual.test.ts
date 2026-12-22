import { describe, expect, it } from 'vitest';
import { WORLDS } from '../worlds/worlds';
import { erasOf } from '../worlds/logic';
import { playCasually } from './casual';

describe('a player who just buys the cheapest piece', () => {
  for (const { id } of WORLDS) {
    it(`finishes every era of ${id}, none too fast or too slow`, { timeout: 60_000 }, () => {
      const eras = erasOf(id);
      const played = playCasually(eras);
      expect(played.map((p) => p.era)).toEqual(eras.map((era) => era.id));
      for (const { era, seconds } of played) {
        expect(seconds, `${era} never ends`).not.toBeNull();
        expect(seconds! / 60, `minutes of ${era}`).toBeGreaterThan(8);
        expect(seconds! / 60, `minutes of ${era}`).toBeLessThan(50);
      }
    });
  }
});
