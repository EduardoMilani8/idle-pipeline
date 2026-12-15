import { describe, expect, it } from 'vitest';
import { LED_SLOTS } from './layout';
import { ledPlan } from './leds';

describe('Era 6: the LEDs of the server room', () => {
  it('shows one LED per server while they fit', () => {
    const plan = ledPlan({ serversBought: 16, serversPowered: 16, servers: 16 });
    expect(plan.unit).toBe(1);
    expect(plan.states).toEqual(Array(16).fill('working'));
  });

  it('marks the servers with no power, and those the network does not join', () => {
    const plan = ledPlan({ serversBought: 64, serversPowered: 40, servers: 16 });
    expect(plan.states.filter((s) => s === 'working')).toHaveLength(16);
    expect(plan.states.filter((s) => s === 'idle')).toHaveLength(24);
    expect(plan.states.filter((s) => s === 'off')).toHaveLength(24);
  });

  it('lets each LED stand for several servers once they do not fit', () => {
    const plan = ledPlan({ serversBought: 8192, serversPowered: 8192, servers: 4096 });
    expect(plan.states).toHaveLength(LED_SLOTS);
    expect(plan.unit).toBe(8192 / LED_SLOTS);
    expect(plan.states.filter((s) => s === 'working')).toHaveLength(LED_SLOTS / 2);
  });
});
