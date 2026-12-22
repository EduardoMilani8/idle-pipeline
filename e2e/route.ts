// The eras from the city on, as data: how each one opens by hand, what its
// first cards say, and how it ends. outer-eras.spec.ts plays each one, and the
// whole-route test in game.spec.ts goes through all of them in order.

export interface EraScript {
  id: string;
  /** Results of the eras before it, for a save that starts here. */
  results: Record<string, Record<string, number>>;
  hint: string;
  /** The manual action. */
  click: RegExp;
  /** The first automation's card, with its price. */
  buy: RegExp;
  rate: RegExp;
  /** What the drawing says right after the first automation. */
  shows: (string | RegExp)[];
  /** What the first cards say. */
  cards: (string | RegExp)[];
  /** Levels at which the "?" card shows and the era is not over. */
  teased: Record<string, number>;
  /** Levels that finish the era. */
  end: Record<string, number>;
  /** The way out: the screen's name, its texts, the button and the piece saved. */
  wayOut?: { name: string; ready: string; title: string; shows: string[]; confirm: string; piece: string };
}

export const OUTER_ERAS: EraScript[] = [
  {
    id: 'cidade',
    results: { datacenter: { speedup: 3105 }, ia: { loss: 1.94 } },
    hint: 'tu acendes os postes:',
    click: /Acender um poste/,
    buy: /Comprar Relé fotoelétrico por 10 conexões/,
    rate: /^conexões · .+ por segundo$/,
    shows: ['500 casas', 'última milha: cobre, 30 ms', 'até a conta: datacenter longe, 50 ms', /^no escuro: 4\d.min por dia$/],
    cards: [/^1\.000 casas, apagão: 4\d.min → 6,4.h$/, /^1.MW, apagão: 4\d.min → nenhum$/, /^cabo coaxial: 80.ms → 65.ms$/],
    teased: { 'cidade.rele': 1, 'cidade.bairros': 9, 'cidade.usinas': 15, 'cidade.milha': 2, 'cidade.borda': 2 },
    end: { 'cidade.rele': 1, 'cidade.bairros': 11, 'cidade.usinas': 20, 'cidade.baterias': 3, 'cidade.rede': 3, 'cidade.milha': 3, 'cidade.borda': 3 },
  },
];

/** The last era so far: it ends in "Em breve". */
export const LAST_ERA = { id: 'cidade', button: '8 Cidade', automation: 'Relé fotoelétrico', soon: 'Em breve: Continente', completed: 'Era 8 completa' };
