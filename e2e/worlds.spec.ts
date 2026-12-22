// The end of the game and what comes after it: the departure, the worlds, the
// colonies, the Patentes and the Laboratory.
import { devices, expect, test, type Page } from '@playwright/test';
import { SAVE_KEY, seedEraSave } from './helpers';
import { OUTER_ERAS } from './route';

const orbit = OUTER_ERAS.at(-1)!;
const market = (page: Page) => page.getByRole('button', { name: /Abrir o mercado/ });
const save = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
const world = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${name}`) });

const colony = {
  levels: { 'materia.esteira': 1, 'cpu.oscillator': 1, 'cpu.clock': 20, 'cpu.pipeline': 4, 'ia.script': 1, 'ia.gpus': 5 },
  results: { cpu: { clockHz: 5e6, ipc: 3, widthBits: 64, extraClockLevels: 2 } },
  seconds: 8000,
};
/** An AI era ready to end (the last one, away from the Earth). */
const trained = {
  'ia.script': 1, 'ia.gpus': 13, 'ia.precisao': 5, 'ia.interconexao': 3, 'ia.parametros': 16, 'ia.dados': 16, 'ia.arquitetura': 5,
};

test('the departure: the screen opens by itself, the ship leaves, and Mars starts from the sand', async ({ page }) => {
  await seedEraSave(page, { era: 'orbita', levels: orbit.end, results: orbit.results });
  await page.goto('./');
  const departure = page.getByRole('dialog', { name: 'Partida' });
  await expect(departure).toContainText(/A nave está pronta.*vira uma colônia, que faz 1(,\d)? patentes? por minuto.*mais 60 patentes/);
  await expect(departure.getByRole('button', { name: 'Laboratório' })).toHaveCount(0); // nothing to spend yet

  await world(page, 'Marte').click();
  await expect(departure).toContainText('Refrigeração: custa ×0,1 (lá fora faz −63 °C)');
  await departure.getByRole('button', { name: 'Partir para Marte' }).click();
  const voyage = page.getByRole('status').filter({ hasText: 'da Terra para Marte' });
  await expect(voyage).toContainText('7 meses de viagem');
  await expect(voyage).toBeHidden({ timeout: 8000 });

  await expect(page.getByText('tu és a pá:')).toBeVisible();
  await expect(page.locator('.mundo')).toContainText('Marte: céu limpo');
  const saved = await save(page);
  expect(saved).toMatchObject({ planet: 'marte', era: 'materia', levels: {}, results: {} });
  expect(saved.colonies.terra.levels).toEqual(orbit.end);
  expect(saved.patents).toBeGreaterThanOrEqual(60);

  await page.reload();
  await expect(page.locator('.mundo')).toContainText('Marte');
  await expect(page.getByRole('dialog', { name: /Partida|Mapa/ })).toHaveCount(0);
});

test('staying a little longer: the departure waits in the market', async ({ page }) => {
  await seedEraSave(page, { era: 'orbita', levels: orbit.end, results: orbit.results });
  await page.goto('./');
  const departure = page.getByRole('dialog', { name: 'Partida' });
  await expect(departure).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(departure).toBeHidden();
  await page.reload();
  await expect(market(page)).toHaveAccessibleName(/Partida: pronta para seguir/);
  await expect(departure).toHaveCount(0); // by itself only once
  await market(page).click();
  await page.getByRole('button', { name: /Ver a Partida/ }).click();
  await expect(departure).toBeVisible();
});

test('another world: other prices with the reason, and the route ends with the AI', async ({ page }) => {
  await seedEraSave(page, { era: 'materia', planet: 'marte', levels: { 'materia.esteira': 1 }, balance: '1e6', colonies: { terra: colony } });
  await page.goto('./?debug');
  await market(page).click();
  await expect(page.getByText('Marte: ×2, a areia tem 18% de ferro')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.evaluate((levels) => {
    const game = (window as unknown as { __game: { state: { levels: object }; jumpToEra(id: string): void } }).__game;
    game.jumpToEra('ia');
    game.state.levels = levels;
  }, trained);
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  const departure = page.getByRole('dialog', { name: 'Partida' });
  await expect(departure).toContainText('A IA daqui já sabe construir as cidades e a rede sozinha.');
  await world(page, 'Terra').click();
  await expect(departure.getByRole('button', { name: /^Partir/ })).toHaveCount(0); // already a colony
  await world(page, 'Europa').click();
  await expect(departure.getByRole('button', { name: 'Partir para Europa' })).toBeVisible();
});

test('day and night on the Moon: the counter really slows down', async ({ page }) => {
  const levels = { 'cpu.oscillator': 1, 'cpu.clock': 12, 'cpu.pipeline': 2 };
  await seedEraSave(page, { era: 'cpu', planet: 'lua', planetSeconds: 10, levels });
  await page.goto('./?debug');
  const tag = page.locator('.mundo');
  await expect(tag).toContainText('dia lunar');
  const rate = () => page.evaluate(() => (window as unknown as { __game: { production: { toNumber(): number } } }).__game.production.toNumber());
  const day = await rate();
  await page.evaluate(() => ((window as unknown as { __game: { state: { planetSeconds: number } } }).__game.state.planetSeconds = 61));
  await expect(tag).toContainText('noite lunar');
  await expect(tag).toContainText('produção ×0,5');
  expect((await rate()) / day).toBeCloseTo(0.5 / 1.5);
  await expect(page.locator('.clima circle').first()).toBeAttached(); // the stars came out
});

test('the Laboratory: Patentes buy bonuses that stay', async ({ page }) => {
  await seedEraSave(page, {
    era: 'cpu', planet: 'lua', levels: { 'cpu.oscillator': 1, 'cpu.clock': 4 }, colonies: { terra: colony }, patents: 1000,
  });
  await page.goto('./?debug');
  await page.getByRole('button', { name: /Mapa dos mundos \(4 itens do Laboratório podem ser comprados\)/ }).click();
  const map = page.getByRole('dialog', { name: 'Mapa dos mundos' });
  await map.getByRole('button', { name: 'Laboratório', exact: true }).click();
  await expect(map.getByText('Rede interplanetária')).toHaveCount(0); // needs two colonies
  await expect(map).toContainText('com o jogo fechado, a produção dura 2 h → 4 h');
  await map.getByRole('button', { name: 'Comprar No-break por 20 patentes' }).click();
  await expect(map).toContainText('com o jogo fechado, a produção dura 4 h → 8 h');
  await map.getByRole('button', { name: 'Comprar Ferramentas melhores por 30 patentes' }).click();
  await map.getByRole('button', { name: 'Comprar Projetos prontos por 40 patentes' }).click();
  await expect(map.getByRole('button', { name: 'Projetos prontos: completo' })).toBeDisabled();
  await map.getByRole('button', { name: 'Comprar Comprador automático por 80 patentes' }).click();
  await expect(map).toContainText('uma compra a cada 10 s → 5 s');
  const switchButton = map.getByRole('switch', { name: 'Comprador automático ligado' });
  await expect(switchButton).toHaveAttribute('aria-checked', 'true');
  await expect(map).toContainText(/83\d patentes/);

  // it buys by itself, and stops when it is off
  const clock = () => page.evaluate(() => Object.values((window as unknown as { __game: { state: { levels: Record<string, number> } } }).__game.state.levels).reduce((a, b) => a + b, 0));
  await page.evaluate(() => {
    const game = (window as unknown as { __game: { timeScale: number; state: { balance: { add(n: number): never } } } }).__game;
    game.state.balance = game.state.balance.add(1e6);
    game.timeScale = 10;
  });
  await expect.poll(clock).toBeGreaterThanOrEqual(7);
  await switchButton.click();
  const stopped = await clock();
  await page.waitForTimeout(1500);
  expect(await clock()).toBe(stopped);
  expect((await save(page)).lab).toEqual({ nobreak: 1, ferramentas: 1, projetos: 1, comprador: 1 });

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: /Ver o datasheet/ }).click();
  await expect(page.getByText('O total já conta as Ferramentas do Laboratório: ×1,5.')).toBeVisible();
});

test('the report after ten hours: 4 h of production with the No-break, and ten hours of Patentes', async ({ page }) => {
  await seedEraSave(page, {
    era: 'cpu', planet: 'lua', levels: { 'cpu.oscillator': 1, 'cpu.clock': 4 }, colonies: { terra: colony }, lab: { nobreak: 1 }, ageMs: 10 * 3600 * 1000,
  });
  await page.goto('./');
  const report = page.getByRole('dialog', { name: /Relatório/i });
  await expect(report).toContainText('10 h 00 min');
  await expect(report).toContainText(/patentes das colônias \.+ 6\d\d/);
  await expect(report).toContainText('4 h 00 min');
});

test('visiting a colony: its eras as they were left, then back', async ({ page }) => {
  await seedEraSave(page, { era: 'materia', planet: 'marte', levels: {}, colonies: { terra: colony } });
  await page.goto('./');
  await page.getByRole('button', { name: 'Mapa dos mundos' }).click();
  await world(page, 'Terra').click();
  await page.getByRole('button', { name: 'Visitar a colônia da Terra' }).click();
  await expect(page.getByRole('heading', { name: 'Colônia: Terra' })).toBeVisible();
  await expect(page.getByText('Era 7 · IA')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Próxima era' })).toBeDisabled();
  await page.getByRole('button', { name: 'Era anterior' }).click();
  await expect(page.getByText('Era 2 · Processador')).toBeVisible();
  await expect(page.getByText('CONTROLE')).toBeVisible();
  await page.getByRole('button', { name: 'Era anterior' }).click();
  await expect(page.getByText('Era 0 · Matéria-prima')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('tu és a pá:')).toBeVisible();
  await expect(page.locator('.mundo')).toContainText('Marte');
});

test('the end of the route: five worlds done, and any of them can be played again', async ({ page }) => {
  await seedEraSave(page, {
    era: 'ia', planet: 'mercurio', levels: trained, colonies: { terra: colony, lua: colony, marte: colony, europa: colony }, reduceMotion: true,
  });
  await page.goto('./');
  const departure = page.getByRole('dialog', { name: 'Partida' });
  await expect(departure).toContainText('Chegaste ao fim da rota!');
  await world(page, 'Terra').click();
  await departure.getByRole('button', { name: 'Partir para a Terra' }).click();
  // with reduced motion there is no voyage: straight to the sand
  await expect(page.getByRole('status').filter({ hasText: 'para a Terra' })).toHaveCount(0);
  await expect(page.getByText('tu és a pá:')).toBeVisible();
  await expect(page.locator('.mundo')).toHaveCount(0); // the Earth has no tag
  expect(Object.keys((await save(page)).colonies)).toHaveLength(5);
});

test('the map moves, and stands still with reduced motion', async ({ page }) => {
  await seedEraSave(page, { era: 'materia', planet: 'marte', levels: {}, colonies: { terra: colony } });
  await page.goto('./?debug');
  await page.getByRole('button', { name: 'Mapa dos mundos' }).click();
  const loops = () =>
    page.locator('.mapa').evaluate((map) => map.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length);
  const where = () => page.locator('.mapa .orbita').first().boundingBox();
  await expect.poll(loops).toBe(7); // 4 planets, 2 moons and the Earth's radio waves
  const before = await where();
  await page.waitForTimeout(700);
  expect(await where()).not.toEqual(before);
  await page.evaluate(() => (window as unknown as { __game: { setReduceMotion(on: boolean): void } }).__game.setReduceMotion(true));
  await expect.poll(loops).toBe(0);
  const still = await where();
  await page.waitForTimeout(400);
  expect(await where()).toEqual(still);
});

test.describe('on a phone', () => {
  const { defaultBrowserType: _, ...iphone } = devices['iPhone 13']; // the project already picks Chromium
  test.use(iphone);
  test('the map, the Laboratory and a visit fit the screen', async ({ page }) => {
    await seedEraSave(page, { era: 'materia', planet: 'marte', levels: {}, colonies: { terra: colony }, patents: 25 });
    await page.goto('./');
    await expect(page.locator('.mundo')).toContainText('Marte');
    await page.getByRole('button', { name: /Mapa dos mundos/ }).click();
    const map = page.getByRole('dialog', { name: 'Mapa dos mundos' });
    const fits = () => page.evaluate(() => [...document.querySelectorAll('.carta, .celular')].every((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth));
    expect(await fits()).toBe(true);
    await map.getByRole('button', { name: 'Laboratório', exact: true }).click();
    await map.getByRole('button', { name: 'Comprar No-break por 20 patentes' }).click();
    expect(await fits()).toBe(true);
    await map.getByRole('button', { name: 'Mundos', exact: true }).click();
    await world(page, 'Terra').click();
    await page.getByRole('button', { name: 'Visitar a colônia da Terra' }).click();
    await expect(page.getByRole('heading', { name: 'Colônia: Terra' })).toBeVisible();
    expect(await fits()).toBe(true);
    await page.getByRole('button', { name: 'Voltar para Marte' }).click();
    await expect(page.getByText('Próxima peça:')).toBeVisible();
  });
});
