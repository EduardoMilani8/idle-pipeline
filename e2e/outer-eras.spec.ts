// The eras from the city on, one by one: the opening by hand, the first
// cards, the "?" and the way out (the last one's, the departure, is in worlds.spec.ts).
import { expect, test, type Page } from '@playwright/test';
import { OUTER_ERAS } from './route';
import { SAVE_KEY, seedEraSave } from './helpers';

const market = (page: Page) => page.getByRole('button', { name: /Abrir o mercado/ });
const setLevels = (page: Page, levels: Record<string, number>) =>
  page.evaluate((next) => {
    const game = (window as unknown as { __game: { state: { levels: Record<string, number> }; save(): void } }).__game;
    Object.assign(game.state.levels, next);
    game.save();
  }, levels);

for (const era of OUTER_ERAS) {
  test(`${era.id}: the opening by hand, the first automation and what the cards say`, async ({ page }) => {
    await seedEraSave(page, { era: era.id, levels: {}, results: era.results });
    await page.goto('./');
    await expect(page.getByText(era.hint)).toBeVisible();
    const target = page.getByRole('button', { name: era.click });
    for (let i = 0; i < 10; i++) await target.click();
    await expect(page.locator('.total')).toHaveText(/^10/);
    await market(page).click();
    await page.getByRole('button', { name: era.buy }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText(era.rate)).toBeVisible();
    await expect(page.getByText(era.hint)).toBeHidden();
    for (const text of era.shows) await expect(page.getByText(text, typeof text === 'string' ? { exact: true } : undefined).first()).toBeVisible();
    await market(page).click();
    for (const text of era.cards) await expect(page.getByText(text)).toBeVisible();
  });

  if (!era.wayOut) continue;
  const { name, ready, title, shows, confirm, piece } = era.wayOut;
  test(`${era.id}: the "?" first, then the end of the era`, async ({ page }) => {
    await seedEraSave(page, { era: era.id, levels: era.teased, results: era.results });
    await page.goto('./?debug');
    await market(page).click();
    await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toBeVisible();
    await page.keyboard.press('Escape');

    await setLevels(page, era.end);
    await page.reload();
    await expect(market(page)).toHaveAccessibleName(new RegExp(`${name}: ${ready} para seguir`));
    await market(page).click();
    await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
    await page.getByRole('button', { name: new RegExp(`Ver [ao] ${name}`) }).click();
    const screen = page.getByRole('dialog', { name });
    await expect(screen).toContainText(title);
    for (const text of shows) await expect(screen).toContainText(text);
    await page.getByRole('button', { name: confirm }).click();
    const next = OUTER_ERAS[OUTER_ERAS.indexOf(era) + 1];
    await expect(page.getByText(next.hint)).toBeVisible();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
    expect(saved.era).toBe(next.id);
    expect(saved.results[era.id][piece]).toBeGreaterThan(0);
  });
}
