// Every number of the colonies, their Patentes and the Laboratory in one
// place. The worlds' own rules are in worlds.ts.

export const PATENTS = {
  /** Received when a colony is founded. */
  founding: 60,
  /** What a colony makes per minute, before the quality of its pieces. */
  perMinute: 1,
  /** Time away counts for the colonies up to this: 30 days. */
  awayCapSeconds: 30 * 24 * 3600,
} as const;

export const LAB_IDS = ['nobreak', 'projetos', 'ferramentas', 'comprador', 'antenas'] as const;
export type LabId = (typeof LAB_IDS)[number];

export interface LabItem {
  /** Patentes for each level; the length is the maximum level. */
  costs: readonly number[];
}

export const LAB: Record<LabId, LabItem & { values: readonly number[] }> = {
  /** Hours of offline production, by level. */
  nobreak: { costs: [20, 60, 180, 500], values: [2, 4, 8, 12, 24] },
  /** Eras start with their first automation. */
  projetos: { costs: [40], values: [0, 1] },
  /** Production in every era and every world. */
  ferramentas: { costs: [30, 75, 180, 450, 1100, 2700], values: [1, 1.5, 2.25, 3.4, 5, 7.5, 11] },
  /** Seconds between automatic purchases (0: off). */
  comprador: { costs: [80, 240, 700], values: [0, 10, 5, 2] },
  /** What each other colony adds to a colony's Patentes. */
  antenas: { costs: [100, 250, 600, 1500], values: [0, 0.1, 0.2, 0.35, 0.5] },
};
