// A player who does not calculate anything: buys the cheapest piece as soon as
// it fits the balance, era after era, carrying the pieces they really made.
//
// The pacing simulator (pacing.ts) plays each era well and alone. This one
// checks the other end: nobody can get stuck, and an era does not collapse
// (or take an hour) because of a piece brought from the one before.
import { advanceEra, buyUpgrade, click, currentEra, isManual, listUpgrades, nextEra, tick } from '../core/engine';
import type { AnyEraLogic } from '../core/era';
import { createInitialState } from '../core/state';

const CLICKS_PER_SECOND = 4;

export interface CasualEra {
  era: string;
  /** Seconds until the way out was ready, or null if `maxSeconds` came first. */
  seconds: number | null;
}

export function playCasually(eras: readonly AnyEraLogic[], maxSeconds = 2 * 3600): CasualEra[] {
  const state = createInitialState(0, eras[0].id);
  const played: CasualEra[] = [];
  for (;;) {
    const era = currentEra(state, eras);
    let seconds = 0;
    while (!era.isComplete(state) && seconds < maxSeconds) {
      if (isManual(state, eras)) for (let i = 0; i < CLICKS_PER_SECOND; i++) click(state, eras);
      tick(state, eras, 1);
      seconds++;
      const affordable = listUpgrades(state, eras).filter((status) => status.canBuy);
      if (affordable.length > 0) buyUpgrade(state, eras, affordable.reduce((a, b) => (b.cost.lt(a.cost) ? b : a)).def.id);
    }
    const done = era.isComplete(state);
    played.push({ era: era.id, seconds: done ? seconds : null });
    if (!done || !nextEra(eras, era.id)) return played;
    advanceEra(state, eras);
  }
}
