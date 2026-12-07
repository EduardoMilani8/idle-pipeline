// Current language. Only pt-BR exists in v0.1; English will be another file
// typed as `Messages`, so the compiler points out any missing text.
import { ptBR, type Messages } from './pt-BR';

export type { Messages };

export const t: Messages = ptBR;
