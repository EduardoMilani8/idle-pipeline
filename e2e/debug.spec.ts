import { expect, test } from '@playwright/test';
import { SAVE_KEY } from './helpers';
import { LAST_ERA, OUTER_ERAS } from './route';

// The test panel (?debug): not part of the game, but it is how the game gets
// tested by hand, so its buttons have to keep working.
test('the test panel: jump to an era, put it at its start or end, set pieces, time away', async ({ page }) => {
  await page.goto('./?debug');
  const panel = page.getByRole('complementary', { name: 'Painel do modo de teste' });
  await expect(panel).toContainText('Era 0 · Matéria-prima');
  const market = page.getByRole('button', { name: /Abrir o mercado/ });

  // The processor at its end: the Tape-out is ready, with no reload.
  await panel.getByRole('button', { name: '2 Processador' }).click();
  await panel.getByRole('button', { name: 'Pronto para sair' }).click();
  await expect(market).toHaveAccessibleName(/Tape-out: pronto para seguir/);
  await expect(panel).toContainText('saída pronta ✓');

  // A jump ahead brings the pieces of the earlier eras along.
  await panel.getByRole('button', { name: '4 Computador' }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('computador');
  expect(Object.keys(saved.results).sort()).toEqual(['cpu', 'materia', 'memoria', 'transistor']);

  // The last era's end: "Em breve", and again after "Ver de novo as telas de fim".
  await panel.getByRole('button', { name: LAST_ERA.button }).click();
  await panel.getByRole('button', { name: 'Pronto para sair' }).click();
  const soon = page.getByRole('dialog', { name: LAST_ERA.soon });
  await expect(soon).toBeVisible();
  await soon.getByRole('button', { name: 'Continuar' }).click();
  await panel.getByRole('button', { name: 'Ver de novo as telas de fim' }).click();
  await expect(soon).toBeVisible();
  await soon.getByRole('button', { name: 'Continuar' }).click();

  // The start: by hand again; one level of the first automation and it runs by itself.
  const last = OUTER_ERAS.at(-1)!;
  await panel.getByRole('button', { name: 'Começo (à mão)' }).click();
  await expect(page.getByText(last.hint)).toBeVisible();
  await panel.getByRole('button', { name: `${LAST_ERA.automation}: um nível a mais` }).click();
  await expect(page.getByText(last.rate)).toBeVisible();

  // Time away: the printed report, capped at 2 hours.
  await panel.getByRole('button', { name: 'Fora 3 h' }).click();
  const report = page.getByRole('dialog', { name: /Relatório/i });
  await expect(report).toBeVisible();
  await expect(report).toContainText('3 h 00 min');

  // The panel folds away and stays folded.
  await page.keyboard.press('Escape');
  await panel.getByRole('button', { name: 'Modo de teste' }).click();
  await expect(panel.getByRole('button', { name: 'Pronto para sair' })).toHaveCount(0);
  await page.reload();
  await expect(panel.getByRole('button', { name: 'Modo de teste' })).toHaveAttribute('aria-expanded', 'false');
});
