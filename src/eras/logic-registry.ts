// The game rules of every era built so far, in route order. Core-safe (no UI
// imports), so the simulator and the tests can use it. To add an era:
// implement EraLogic in its own folder and insert it here at its place in the
// route (docs/design/ROTA.md).
import type { AnyEraLogic } from '../core/era';
import { cpuLogic } from './cpu/logic';
import { materiaLogic } from './materia/logic';

/** Era 1 (transistor) is not built yet: the first wafer leads straight to the processor. */
export const ERA_LOGICS: readonly AnyEraLogic[] = [materiaLogic, cpuLogic];
