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

  // The last era's end: the departure opens by itself, and again after "Abrir a Partida de novo".
  await panel.getByRole('button', { name: LAST_ERA.button }).click();
  await panel.getByRole('button', { name: 'Pronto para sair' }).click();
  const departure = page.getByRole('dialog', { name: LAST_ERA.wayOut });
  await expect(departure).toBeVisible();
  await departure.getByRole('button', { name: 'Fechar o mapa' }).click();
  await panel.getByRole('button', { name: 'Abrir a Partida de novo' }).click();
  await expect(departure).toBeVisible();
  await departure.getByRole('button', { name: 'Fechar o mapa' }).click();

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

test('the test panel: worlds, colonies, day and night, Patentes and the Laboratory', async ({ page }) => {
  await page.goto('./?debug');
  const panel = page.getByRole('complementary', { name: 'Painel do modo de teste' });
  const save = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);

  await panel.getByRole('button', { name: 'Lua', exact: true }).click();
  await expect(page.locator('.mundo')).toContainText('Lua: dia lunar');
  await expect(page.locator('.mundo')).toContainText('produção ×1,5');
  await expect(panel.getByRole('button', { name: '8 Cidade' })).toHaveCount(0); // the Moon's route ends with the AI
  await panel.getByRole('button', { name: 'Trocar dia e noite' }).click();
  await expect(page.locator('.mundo')).toContainText('Lua: noite lunar');

  await panel.getByRole('button', { name: 'Colônias nos outros mundos' }).click();
  expect(Object.keys((await save()).colonies).sort()).toEqual(['europa', 'marte', 'mercurio', 'terra']);
  await panel.getByRole('button', { name: '+100 patentes' }).click();
  await panel.getByRole('button', { name: 'No-break: um nível a mais' }).click();
  expect((await save()).lab).toEqual({ nobreak: 1 });
  await page.getByRole('button', { name: /Mapa dos mundos/ }).click();
  await expect(page.getByRole('dialog', { name: 'Mapa dos mundos' })).toContainText(/1\d\d patentes/);
});
