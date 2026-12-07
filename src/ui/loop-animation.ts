// Svelte attachment that runs an infinite Web Animations API loop on an
// element. Used where the keyframes depend on game values (CSS @keyframes
// cannot take variables in their percentages).
//
//   <circle {@attach loopAnimation(frames, { duration: 2, delay: -0.5 })} />
//
// When the arguments change, Svelte cancels the old animation and starts the
// new one. Animations created in the same update share the same start, so
// related elements (instructions and memory packets) stay in sync.
import type { Attachment } from 'svelte/attachments';

export interface LoopOptions {
  /** Seconds per loop. */
  duration: number;
  /** Seconds; negative starts the loop partway through. */
  delay?: number;
  /** When false, nothing runs (reduced motion, stopped clock). */
  enabled?: boolean;
}

/** One-shot version, for effects triggered by a click. */
export function playOnce(keyframes: Keyframe[], options: LoopOptions): Attachment<Element> {
  return (element) => {
    if (options.enabled === false || typeof element.animate !== 'function') return;
    const animation = element.animate(keyframes, {
      duration: options.duration * 1000,
      delay: (options.delay ?? 0) * 1000,
      fill: 'both',
    });
    return () => animation.cancel();
  };
}

export function loopAnimation(keyframes: Keyframe[], options: LoopOptions): Attachment<Element> {
  return (element) => {
    if (options.enabled === false || typeof element.animate !== 'function') return;
    const animation = element.animate(keyframes, {
      duration: options.duration * 1000,
      delay: (options.delay ?? 0) * 1000,
      iterations: Infinity,
      fill: 'both',
    });
    return () => animation.cancel();
  };
}
