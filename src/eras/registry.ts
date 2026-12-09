// Every era with its UI (theme, drawing, texts), in route order. The UI uses
// this; the core, the simulator and the tests use logic-registry.ts instead.
import type { GameState } from '../core/state';
import { cpuEra } from './cpu';
import { materiaEra } from './materia';
import type { AnyEraModule } from './types';

/** Era 1 (transistor) is not built yet: the first wafer leads straight to the processor. */
export const ERA_MODULES: readonly AnyEraModule[] = [materiaEra, cpuEra];

/** The era being played. An unknown or empty id means the first era of the route. */
export function currentEraModule(state: GameState): AnyEraModule {
  return ERA_MODULES.find((era) => era.id === state.era) ?? ERA_MODULES[0];
}
