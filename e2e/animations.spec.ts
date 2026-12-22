// The drawings in motion, era by era: something moves, the loops do not start
// over at every tick, clicks and purchases show in the drawing, "reduzir
// animações" stops everything, and the small layout moves too.
import { devices, expect, test, type Page } from '@playwright/test';

const ERAS = [
  { button: '0 Matéria-prima', click: /Cavar areia/ },
  { button: '1 Transistor', click: /Acender a luz UV/ },
  { button: '2 Processador', click: /Bater o clock/ },
  { button: '3 Memória', click: /Levar uma palavra/ },
  { button: '4 Computador', click: /Digitar um comando/ },
  { button: '5 Rede local', click: /Levar um pedido/ },
  { button: '6 Datacenter', click: /Ligar um cabo/ },
  { button: '7 IA', click: /Ajustar os pesos/ },
  { button: '8 Cidade', click: /Acender um poste/ },
  { button: '9 Continente', click: /Mandar um sinal/ },
  { button: '10 Planeta', click: /Acender uma cidade/ },
  { button: '11 Órbita', click: /Lançar um foguete/ },
];

interface TestGame {
  state: { era: string; levels: Record<string, number> };
  eras: { id: string; upgrades: { id: string; maxLevel: number }[] }[];
  setReduceMotion(on: boolean): void;
}
type TestWindow = Window & { __game: TestGame; __drawing(): Animation[]; __loops(): Animation[] };

/** Helpers inside the page: the animations running in the era's drawing. */
async function open(page: Page, button: string) {
  await page.addInitScript(() => {
    const w = window as unknown as TestWindow;
    w.__drawing = () => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest('.desenho-da-era'));
    w.__loops = () => w.__drawing().filter((a) => a.effect?.getTiming().iterations === Infinity);
    localStorage.setItem('idle-pipeline:debug-panel', 'open');
  });
  await page.goto('./?debug');
  const panel = page.getByRole('complementary', { name: 'Painel do modo de teste' });
  await panel.getByRole('button', { name: button, exact: true }).click();
  return panel;
}
const loops = (page: Page) => page.evaluate(() => (window as unknown as TestWindow).__loops().length);
const drawing = (page: Page) => page.locator('.desenho-da-era svg').first();

for (const era of ERAS) {
  test(`${era.button}: the drawing moves, and answers clicks and purchases`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    const panel = await open(page, era.button);

    // by hand: nothing runs yet, and a click moves something in the drawing
    await panel.getByRole('button', { name: /^Começo/ }).click();
    expect(await loops(page)).toBe(0);
    await page.waitForTimeout(1500); // the drawing draws itself first
    await page.evaluate(() => ((window as unknown as { __before: Set<Animation> }).__before = new Set(document.getAnimations())));
    await page.getByRole('button', { name: era.click }).click();
    const started = await page.evaluate(() => {
      const w = window as unknown as TestWindow & { __before: Set<Animation> };
      return w.__drawing().filter((a) => !w.__before.has(a)).length;
    });
    expect(started).toBeGreaterThan(0);

    // running: loops that really move the picture and go on through the ticks
    await panel.getByRole('button', { name: /^Meio/ }).click();
    await expect.poll(() => loops(page)).toBeGreaterThan(3);
    await page.waitForTimeout(1500);
    const restarted = await page.evaluate(async () => {
      const w = window as unknown as TestWindow;
      const before = new Set(w.__loops());
      await new Promise((ok) => setTimeout(ok, 1000));
      return w.__loops().filter((a) => !before.has(a)).length;
    });
    expect(restarted, 'loops that started over in one second of ticks').toBe(0);
    const first = await drawing(page).screenshot();
    // (a round of the datacenter takes 3 s, most of it standing still in the sequential part)
    await expect.poll(async () => (await drawing(page).screenshot()).equals(first)).toBe(false);

    // every piece: buying a level shows in the drawing
    const silent = await page.evaluate(async () => {
      const w = window as unknown as TestWindow;
      const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
      const { state, eras } = w.__game;
      const base = { ...state.levels };
      const quiet: string[] = [];
      for (const { id, maxLevel } of eras.find((e) => e.id === state.era)!.upgrades) {
        const from = Math.min(base[id] ?? 0, maxLevel - 1);
        state.levels = { ...base, [id]: from };
        await pause(750); // longer than the highlight, which does not repeat before it ends
        const before = new Set(w.__drawing());
        state.levels = { ...base, [id]: from + 1 };
        await pause(50);
        if (!w.__drawing().some((a) => !before.has(a))) quiet.push(id);
        state.levels = { ...base };
        await pause(50);
      }
      return quiet;
    });
    expect(silent, 'pieces that change nothing in the drawing').toEqual([]);

    // reduced motion: everything stops, purchases included
    await page.evaluate(() => (window as unknown as TestWindow).__game.setReduceMotion(true));
    await expect.poll(() => page.evaluate(() => (window as unknown as TestWindow).__drawing().length)).toBe(0);
    await page.evaluate(() => {
      const { state, eras } = (window as unknown as TestWindow).__game;
      const id = eras.find((e) => e.id === state.era)!.upgrades[1].id;
      state.levels = { ...state.levels, [id]: (state.levels[id] ?? 0) + 1 };
    });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (window as unknown as TestWindow).__drawing().length)).toBe(0);
    const still = await drawing(page).screenshot();
    await page.waitForTimeout(300);
    expect((await drawing(page).screenshot()).equals(still)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test.describe('the small layout', () => {
  const { defaultBrowserType: _, ...iphone } = devices['iPhone 13']; // the project already picks Chromium
  test.use(iphone);
  test('moves in every era', async ({ page }) => {
    test.setTimeout(60_000);
    const panel = await open(page, ERAS[0].button);
    for (const era of ERAS) {
      await panel.getByRole('button', { name: era.button, exact: true }).click();
      await panel.getByRole('button', { name: /^Meio/ }).click();
      await expect.poll(() => loops(page), era.button).toBeGreaterThan(0);
    }
  });
});
