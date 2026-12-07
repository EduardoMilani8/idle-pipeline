import { TICK_SECONDS } from './constants';

/**
 * Fixed-step accumulator: real time goes in, whole logic steps of `stepSeconds`
 * come out. This keeps the game logic at a constant 10 ticks/s no matter how
 * fast the screen renders.
 *
 * At most `maxSteps` steps run per call; any time beyond that is returned as
 * `overflowSeconds` so the caller can treat it as offline time.
 */
export class FixedStepLoop {
  private accumulator = 0;

  constructor(
    private readonly onStep: (dtSeconds: number) => void,
    readonly stepSeconds: number = TICK_SECONDS,
    readonly maxSteps: number = 600,
  ) {}

  advance(elapsedSeconds: number): { steps: number; overflowSeconds: number } {
    if (!(elapsedSeconds > 0)) return { steps: 0, overflowSeconds: 0 };
    this.accumulator += elapsedSeconds;

    // The small epsilon absorbs float noise (0.1 + 0.2 = 0.30000000000000004).
    let steps = Math.floor(this.accumulator / this.stepSeconds + 1e-9);
    let overflowSeconds = 0;
    if (steps > this.maxSteps) {
      overflowSeconds = (steps - this.maxSteps) * this.stepSeconds;
      steps = this.maxSteps;
    }
    this.accumulator = Math.max(0, this.accumulator - (steps * this.stepSeconds + overflowSeconds));

    for (let i = 0; i < steps; i++) this.onStep(this.stepSeconds);
    return { steps, overflowSeconds };
  }

  reset(): void {
    this.accumulator = 0;
  }
}
