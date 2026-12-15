// Small helpers shared by the eras' animations. Pure functions, no DOM.

/** A small, fixed pseudo-random number in [0, 1) for a pair of integers (a hash, not Math.random). */
export function noise(a: number, b: number): number {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Shows something (opacity 1) in the slots where `on` holds, jumping from slot to slot. */
export function slotKeyframes(on: boolean[]): Keyframe[] {
  const frames = on.map((value, i) => ({ offset: i / on.length, opacity: value ? 1 : 0, easing: 'steps(1, end)' }));
  return [...frames, { offset: 1, opacity: on[0] ? 1 : 0 }];
}
