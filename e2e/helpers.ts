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

/** A save in the current format, in any era (the one above is a v0.1 save: always the processor). */
export async function seedEraSave(
  page: Page,
  save: { era: string; levels: Record<string, number>; balance?: string; results?: Record<string, Record<string, number>> },
) {
  await page.addInitScript(
    ({ key, save }) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 2,
          era: save.era,
          balance: save.balance ?? '0',
          eraTotal: '0',
          levels: save.levels,
          flags: {},
          results: save.results ?? {},
          settings: { reduceMotion: false },
          playTimeSeconds: 0,
          createdAt: Date.now(),
          savedAt: Date.now(),
        }),
      );
    },
    { key: SAVE_KEY, save },
  );
}

export const savedLevels = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').levels ?? {}, SAVE_KEY);
