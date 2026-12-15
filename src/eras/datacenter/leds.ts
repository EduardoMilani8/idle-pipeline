// What each LED of the server room shows. The room has a fixed number of LED
// slots (8 per rack, 32 racks); with more servers than slots, each LED stands
// for several servers (a power of two, like the servers bought).
import { LED_SLOTS } from './layout';
import type { DatacenterStats } from './stats';

export type LedState = 'working' | 'idle' | 'off';

export interface LedPlan {
  /** Servers per LED. */
  unit: number;
  /** One state per LED lit, in order: working together, on but out of the network, no power. */
  states: LedState[];
}

export function ledPlan(stats: Pick<DatacenterStats, 'serversBought' | 'serversPowered' | 'servers'>): LedPlan {
  const unit = Math.max(1, stats.serversBought / LED_SLOTS);
  const lit = Math.max(1, Math.round(stats.serversBought / unit));
  const states = Array.from({ length: lit }, (_, k): LedState => {
    const first = k * unit;
    if (first < stats.servers) return 'working';
    if (first < stats.serversPowered) return 'idle';
    return 'off';
  });
  return { unit, states };
}
