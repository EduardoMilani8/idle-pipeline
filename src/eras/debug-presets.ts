// The test panel's "Momento da era" (?debug): for each era, its levels in the
// middle of a playthrough and at the end (ready to go on). The start needs
// no preset: it is every level at 0. Each era keeps its presets in its own
// folder (debug.ts); a new era adds its line here, and debug.test.ts fails
// until it does.
import { CIDADE_DEBUG } from './cidade/debug';
import { CONTINENTE_DEBUG } from './continente/debug';
import { COMPUTADOR_DEBUG } from './computador/debug';
import { CPU_DEBUG } from './cpu/debug';
import { DATACENTER_DEBUG } from './datacenter/debug';
import { IA_DEBUG } from './ia/debug';
import { ERA_IDS } from './ids';
import { MATERIA_DEBUG } from './materia/debug';
import { MEMORIA_DEBUG } from './memoria/debug';
import { ORBITA_DEBUG } from './orbita/debug';
import { PLANETA_DEBUG } from './planeta/debug';
import { REDE_DEBUG } from './rede/debug';
import { TRANSISTOR_DEBUG } from './transistor/debug';

export interface EraDebugPresets {
  /** Halfway through the era. */
  middle: Record<string, number>;
  /** The era's end: the way out is ready (or "Em breve" for the last era). */
  end: Record<string, number>;
}

export const ERA_DEBUG_PRESETS: Record<string, EraDebugPresets> = {
  [ERA_IDS.materia]: MATERIA_DEBUG,
  [ERA_IDS.transistor]: TRANSISTOR_DEBUG,
  [ERA_IDS.cpu]: CPU_DEBUG,
  [ERA_IDS.memoria]: MEMORIA_DEBUG,
  [ERA_IDS.computador]: COMPUTADOR_DEBUG,
  [ERA_IDS.rede]: REDE_DEBUG,
  [ERA_IDS.datacenter]: DATACENTER_DEBUG,
  [ERA_IDS.ia]: IA_DEBUG,
  [ERA_IDS.cidade]: CIDADE_DEBUG,
  [ERA_IDS.continente]: CONTINENTE_DEBUG,
  [ERA_IDS.planeta]: PLANETA_DEBUG,
  [ERA_IDS.orbita]: ORBITA_DEBUG,
};
