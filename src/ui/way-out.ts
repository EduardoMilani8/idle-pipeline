// What waits for the player at the end of the current era, as the market,
// the mini window and the test panel announce it: the era's own way out
// ("Tape-out"), or the departure when the last era of a world is complete.
import type { AnyEraModule } from '../eras/types';
import { t } from '../i18n';
import type { Game } from './game.svelte';

export interface WayOut {
  kind: 'era' | 'departure';
  name: string;
  effect: string;
  /** The name is feminine ("Conexão"): "pronta!". */
  feminine?: boolean;
}

export function wayOutOf(game: Game, era: AnyEraModule): WayOut | null {
  if (game.departReady) return { kind: 'departure', feminine: true, ...t.worlds.departure };
  if (!game.advanceReady || !era.transitionView) return null;
  const { name, effect, feminine } = era.transitionView;
  return { kind: 'era', name, effect, feminine };
}
