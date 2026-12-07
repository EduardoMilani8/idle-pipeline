import { devices, expect, test } from '@playwright/test';
import { seedSave } from './helpers';

test.use({ ...devices['iPhone 13'], defaultBrowserType: 'chromium' });

test('phones get the mini layout with a full-screen market', async ({ page }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1, 'cpu.clock': 4 }, instructions: '200' });
  await page.goto('./');
  await expect(page.getByText('Próxima peça:')).toBeVisible();
  await page.getByRole('button', { name: /^Mercado/ }).click();
  const market = page.getByRole('dialog', { name: 'Mercado' });
  await expect(market).toBeVisible();
  await market.getByRole('button', { name: /Comprar Clock/ }).click();
  await market.getByRole('button', { name: 'Fechar o mercado' }).click();
  await expect(market).toBeHidden();
});
