import type { Page } from '@playwright/test';

export const SAVE_KEY = 'idle-pipeline:save';

/** A save to start from, written before the game loads (only on the first load). */
export async function seedSave(
  page: Page,
  save: { levels: Record<string, number>; instructions?: string; flags?: Record<string, boolean>; ageMs?: number },
) {
  await page.addInitScript(
    ({ key, save }) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          instructions: save.instructions ?? '0',
          runTotal: '0',
          levels: save.levels,
          flags: save.flags ?? {},
          settings: { reduceMotion: false },
          playTimeSeconds: 0,
          createdAt: Date.now(),
          savedAt: Date.now() - (save.ageMs ?? 0),
        }),
      );
    },
    { key: SAVE_KEY, save },
  );
}

/** The part of a save about the worlds. By default: the Earth, no colonies. */
interface WorldFields {
  planet: string;
  planetSeconds: number;
  colonies: Record<string, { levels: Record<string, number>; results: Record<string, Record<string, number>>; seconds: number }>;
  patents: number;
  lab: Record<string, number>;
  reduceMotion: boolean;
}

/** A save in the current format, in any era (the one above is a v0.1 save: always the processor). */
export async function seedEraSave(
  page: Page,
  save: { era: string; levels: Record<string, number>; balance?: string; results?: Record<string, Record<string, number>>; ageMs?: number } & Partial<WorldFields>,
) {
  await page.addInitScript(
    ({ key, save }) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 3,
          planet: save.planet ?? 'terra',
          planetSeconds: save.planetSeconds ?? 0,
          colonies: save.colonies ?? {},
          patents: save.patents ?? 0,
          lab: save.lab ?? {},
          era: save.era,
          balance: save.balance ?? '0',
          eraTotal: '0',
          levels: save.levels,
          flags: {},
          results: save.results ?? {},
          settings: { reduceMotion: save.reduceMotion ?? false, autoBuy: true },
          playTimeSeconds: 0,
          createdAt: Date.now(),
          savedAt: Date.now() - (save.ageMs ?? 0),
        }),
      );
    },
    { key: SAVE_KEY, save },
  );
}

export const savedLevels = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').levels ?? {}, SAVE_KEY);
