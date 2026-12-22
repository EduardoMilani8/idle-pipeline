// Every era with its UI (theme, drawing, texts), in route order. The UI uses
// this; the core, the simulator and the tests use logic-registry.ts instead.
import type { GameState } from '../core/state';
import { cidadeEra } from './cidade';
import { continenteEra } from './continente';
import { computadorEra } from './computador';
import { cpuEra } from './cpu';
import { datacenterEra } from './datacenter';
import { iaEra } from './ia';
import { materiaEra } from './materia';
import { memoriaEra } from './memoria';
import { orbitaEra } from './orbita';
import { planetaEra } from './planeta';
import { redeEra } from './rede';
import { transistorEra } from './transistor';
import type { AnyEraModule } from './types';

export const ERA_MODULES: readonly AnyEraModule[] = [
  materiaEra,
  transistorEra,
  cpuEra,
  memoriaEra,
  computadorEra,
  redeEra,
  datacenterEra,
  iaEra,
  cidadeEra,
  continenteEra,
  planetaEra,
  orbitaEra,
];

/** The era being played. An unknown or empty id means the first era of the route. */
export function currentEraModule(state: GameState): AnyEraModule {
  return ERA_MODULES.find((era) => era.id === state.era) ?? ERA_MODULES[0];
}
