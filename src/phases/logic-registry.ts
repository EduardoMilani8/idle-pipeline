// The game rules of every phase, in order. Core-safe (no UI imports), so the
// simulator and the tests can use it. To add a phase: implement PhaseLogic in
// its own folder and append it here.
import type { PhaseLogic } from '../core/phase';
import { phase1Logic } from './phase1-cpu/logic';

export const PHASE_LOGICS: readonly PhaseLogic[] = [phase1Logic];
