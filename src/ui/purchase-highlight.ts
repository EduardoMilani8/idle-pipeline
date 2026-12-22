// Which elements of a drawing a purchase changed, and the short effect that
// shows it. Used by EraDrawing.svelte.

/** How long the effect lasts, and how faint it starts. */
export const HIGHLIGHT = { ms: 700, from: 0.15 } as const;

/** The texts rewritten and the shapes added, each once, without the ones inside another. */
export function changedElements(records: readonly MutationRecord[]): Element[] {
  const found = new Set<Element>();
  for (const record of records) {
    if (record.type === 'characterData') {
      const parent = record.target.parentElement;
      if (parent) found.add(parent);
    }
    for (const node of record.addedNodes) if (node.nodeType === 1) found.add(node as Element);
  }
  return [...found].filter((element) => element.isConnected && ![...found].some((other) => other !== element && other.contains(element)));
}

/** When each element was last highlighted: holding the buy button must not make it flicker. */
const last = new WeakMap<Element, number>();

/** Fades the element in from almost nothing to whatever opacity it has. */
export function highlight(element: Element, now: number = performance.now()): boolean {
  if (typeof element.animate !== 'function') return false;
  if (now - (last.get(element) ?? -Infinity) < HIGHLIGHT.ms) return false;
  // It already moves by itself, or has its own entrance.
  if (element.getAnimations().length > 0) return false;
  if (element.getAnimations({ subtree: true }).some((animation) => animation.effect?.getTiming().iterations !== Infinity)) return false;
  last.set(element, now);
  element.animate([{ opacity: HIGHLIGHT.from, offset: 0 }], { duration: HIGHLIGHT.ms, easing: 'ease-out' });
  return true;
}
