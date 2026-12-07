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

export const savedLevels = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').levels ?? {}, SAVE_KEY);
