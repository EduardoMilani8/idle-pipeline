// The game rules of every era built so far, in route order. Core-safe (no UI
// imports), so the simulator and the tests can use it. To add an era:
// implement EraLogic in its own folder and insert it here at its place in the
// route (docs/design/ROTA.md).
import type { AnyEraLogic } from '../core/era';
import { cidadeLogic } from './cidade/logic';
import { continenteLogic } from './continente/logic';
import { computadorLogic } from './computador/logic';
import { cpuLogic } from './cpu/logic';
import { datacenterLogic } from './datacenter/logic';
import { iaLogic } from './ia/logic';
import { memoriaLogic } from './memoria/logic';
import { orbitaLogic } from './orbita/logic';
import { planetaLogic } from './planeta/logic';
import { redeLogic } from './rede/logic';
import { materiaLogic } from './materia/logic';
import { transistorLogic } from './transistor/logic';

export const ERA_LOGICS: readonly AnyEraLogic[] = [
  materiaLogic,
  transistorLogic,
  cpuLogic,
  memoriaLogic,
  computadorLogic,
  redeLogic,
  datacenterLogic,
  iaLogic,
  cidadeLogic,
  continenteLogic,
  planetaLogic,
  orbitaLogic,
];
