// Every phase with its UI (theme + drawing), in order. The UI uses this; the
// core, the simulator and the tests use logic-registry.ts instead.
import type { GameState } from '../core/state';
import { phase1 } from './phase1-cpu';
import type { PhaseModule } from './types';

export const PHASE_MODULES: readonly PhaseModule[] = [phase1];

/** 1-based position of a phase ("Fase 1"). */
export function phaseNumber(phase: PhaseModule): number {
  return PHASE_MODULES.indexOf(phase) + 1;
}

/** The phase on screen: the last one unlocked. */
export function currentPhase(state: GameState): PhaseModule {
  const unlocked = PHASE_MODULES.filter((phase) => phase.isUnlocked(state));
  return unlocked[unlocked.length - 1] ?? PHASE_MODULES[0];
}
