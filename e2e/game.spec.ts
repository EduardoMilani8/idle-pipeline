import { expect, test } from '@playwright/test';
import { LAST_ERA, OUTER_ERAS } from './route';
import { SAVE_KEY, savedLevels, seedEraSave, seedSave } from './helpers';

test('a new game starts in the sand: dig, buy the conveyor, the line runs', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('tu és a pá:')).toBeVisible();
  const sand = page.getByRole('button', { name: /Cavar areia/ });
  for (let i = 0; i < 10; i++) await sand.click();
  await expect(page.locator('.total')).toHaveText(/10 g/);

  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/dá pra comprar 1 peça/);
  await tab.click();
  await page.getByRole('button', { name: /Comprar Esteira por 10 g de silício/ }).click();
  await expect(page.getByText('OK!')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByText(/^silício · .+ por segundo$/)).toBeVisible();
  await expect(page.getByText('tu és a pá:')).toBeHidden();
  await expect(page.getByText('← gargalo')).toBeVisible();
  await sand.click();
});

test('the processor opening: be the clock, buy the oscillator, production starts', async ({ page }) => {
  await seedSave(page, { levels: {} }); // a v0.1 save: migrated into the processor
  await page.goto('./');
  await expect(page.getByText('tu é o clock:')).toBeVisible();
  const crystal = page.getByRole('button', { name: /Bater o clock/ });
  for (let i = 0; i < 10; i++) await crystal.click();

  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/dá pra comprar 1 peça/);
  await tab.click();
  await page.getByRole('button', { name: /Comprar Oscilador/ }).click();
  await expect(page.getByText('OK!')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByText('instruções · 0,2 por segundo')).toBeVisible();
  await expect(page.getByText('tu é o clock:')).toBeHidden();
  // The crystal stays clickable after the oscillator.
  await crystal.click();
});

test('a card shakes when there are not enough instructions', async ({ page }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1 }, instructions: '1' });
  await page.goto('./');
  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  await page.getByRole('button', { name: /Comprar Pipeline/ }).click();
  const shaking = await page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect)?.target?.classList?.contains('carta')));
  expect(shaking).toBe(true);
  expect((await savedLevels(page))['cpu.pipeline']).toBeUndefined();
});

test('holding a buy button keeps buying until the money runs out', async ({ page }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1 }, instructions: '5000' });
  await page.goto('./');
  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  const button = page.getByRole('button', { name: /Comprar Clock/ });
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await page.keyboard.press('Escape');
  // 1,5 × (2⁰ + … + 2¹⁰) ≈ 3 070 ≤ 5 000 < 1,5 × (2¹¹ − 1): exactly 11 levels.
  await expect.poll(async () => (await savedLevels(page))['cpu.clock'] ?? 0, { timeout: 12_000 }).toBe(11);
});

test('progress survives a reload, and a v0.1 save is migrated to eras', async ({ page }) => {
  // seedSave writes the v0.1 format (version 1).
  await seedSave(page, { levels: { 'cpu.oscillator': 1, 'cpu.clock': 5 } });
  await page.goto('./');
  await page.reload();
  await expect(page.getByText('tu é o clock:')).toBeHidden();
  expect((await savedLevels(page))['cpu.clock']).toBe(5);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved).toMatchObject({ v: 3, era: 'cpu', results: { materia: { nines: 9, waferMm: 300 } } });
});

test('coming back after 3 hours prints the report, capped at 2 hours', async ({ page }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1, 'cpu.clock': 18 }, ageMs: 3 * 3600 * 1000 });
  await page.goto('./');
  const report = page.getByRole('dialog', { name: 'Relatório de execução' });
  await expect(report).toContainText('tempo fora');
  await expect(report).toContainText('3 h 00 min');
  await expect(report).toContainText('vai até 2 h 00 min');
  await report.getByRole('button', { name: 'Continuar' }).click();
  await expect(report).toBeHidden();
});

test('the processor at the memory wall: the Tape-out is ready', async ({ page }) => {
  const all = { 'cpu.oscillator': 1, 'cpu.pipeline': 4, 'cpu.width': 4, 'cpu.registers': 5, 'cpu.predictor': 2, 'cpu.superscalar': 2 };
  await seedSave(page, {
    levels: { ...all, 'cpu.clock': 33 },
    instructions: '1e12',
    flags: { 'cpu.registersRevealed': true },
  });
  await page.goto('./');
  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/Tape-out: pronto para seguir/);

  await tab.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: /Ver o Tape-out/ }).click();
  const screen = page.getByRole('dialog', { name: 'Tape-out' });
  await expect(screen).toContainText('processador de 5,44 MHz');
  await expect(screen).toContainText('64 bits');
  await expect(screen).toContainText('no limite do memory wall');
  await expect(screen).toContainText('na Era 3: palavra de 8 bytes, produção ×1');
  await page.getByRole('button', { name: 'Seguir para a Memória' }).click();

  await expect(page.getByText('tu és o barramento:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('memoria');
  expect(saved.results.cpu).toMatchObject({ widthBits: 64, extraClockLevels: 0 });
});

test('the first boot: from the light table to the circuit board, taking the memory along', async ({ page }) => {
  await seedEraSave(page, {
    era: 'memoria',
    levels: {
      'memoria.controlador': 1,
      'memoria.clock': 20,
      'memoria.l1': 7,
      'memoria.l2': 7,
      'memoria.l3': 6,
      'memoria.vias': 3,
      'memoria.prefetcher': 3,
    },
    results: { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 } },
  });
  await page.goto('./');
  // The hierarchy hides the RAM: the first boot is ready.
  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/Primeiro boot: pronto para seguir/);

  await tab.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: /Ver o Primeiro boot/ }).click();
  const screen = page.getByRole('dialog', { name: 'Primeiro boot' });
  await expect(screen).toContainText('Era 3 completa');
  await expect(screen).toContainText('tempo médio de acesso de 1,27 ciclos');
  await expect(screen).toContainText('L1 de 64 KB, L2 de 4 MB, L3 de 32 MB');
  await expect(screen).toContainText('no Computador: velocidade ×1,39');
  await page.getByRole('button', { name: 'Seguir para o Computador' }).click();

  await expect(page.getByText('tu és o usuário:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('computador');
  expect(saved.results.memoria.averageCycles).toBeCloseTo(1.27, 2);
});

test('settings: datasheet, export, import and reset', async ({ page }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1, 'cpu.clock': 3 } });
  await page.goto('./');
  await page.getByRole('button', { name: 'Ajustes' }).click();

  // The focus follows the view switch, so Escape still closes from the datasheet.
  await page.getByRole('button', { name: /Ver o datasheet/ }).click();
  await expect(page.getByRole('button', { name: /Voltar/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Ajustes' }).click();

  await page.getByRole('button', { name: /Ver o datasheet/ }).click();
  await expect(page.getByRole('rowheader', { name: 'eficiência da memória' })).toBeVisible();
  await page.getByRole('button', { name: /Voltar/ }).click();

  await page.getByRole('button', { name: 'Exportar save' }).click();
  const exported = await page.getByLabel('Exportar').inputValue();
  expect(exported.length).toBeGreaterThan(50);

  await page.getByRole('button', { name: 'Importar save' }).click();
  await page.getByLabel('Importar').fill('não é um save');
  await page.getByRole('button', { name: 'Carregar' }).click();
  await expect(page.getByRole('status')).toHaveText('Esse texto não é um save válido.');

  await page.getByRole('button', { name: 'Apagar o progresso' }).click();
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(page.getByText('tu és a pá:')).toBeVisible(); // a new game starts in the sand
  expect(await savedLevels(page)).toEqual({});
});

test('the mini window opens as a floating window that shares the game', async ({ page, context }) => {
  await seedSave(page, { levels: { 'cpu.oscillator': 1, 'cpu.clock': 10 }, instructions: '500' });
  await page.goto('./');
  test.skip(!(await page.evaluate(() => 'documentPictureInPicture' in window)), 'No Document Picture-in-Picture');
  const [pip] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Modo janelinha' }).click()]);
  await expect(pip.getByText('Próxima peça:')).toBeVisible();
  // Same Game object: a click in the floating window adds to the main counter.
  const total = page.locator('.total');
  const before = await total.innerText();
  for (let i = 0; i < 5; i++) await pip.getByRole('button', { name: /Bater o clock/ }).click();
  await expect(total).not.toHaveText(before);
  await expect(pip.getByRole('button', { name: 'Abrir o jogo' })).toBeVisible();
});

test('layout: tab on the right edge, crystal over the CLOCK block, backdrop closes the market', async ({ page }) => {
  await seedSave(page, { levels: {} });
  await page.goto('./');
  const tab = (await page.getByRole('button', { name: /Abrir o mercado/ }).boundingBox())!;
  expect(tab.x + tab.width).toBeGreaterThan(1240); // design: right edge at 1250
  const crystal = (await page.getByRole('button', { name: /Bater o clock/ }).boundingBox())!;
  expect(crystal).toMatchObject({ x: 334, y: 240, width: 150, height: 92 }); // CLOCK block

  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  const market = page.getByRole('dialog', { name: 'Mercado' });
  await expect(market).toBeVisible();
  await page.mouse.click(200, 400); // the dimmed background, left of the drawer
  await expect(market).toBeHidden();
});

test('the first wafer: from the sand to the yellow room, taking the wafer along', async ({ page }) => {
  // Era 0 with 10 nines and a 300 mm wafer: ready to go on
  await seedEraSave(page, {
    era: 'materia',
    levels: { 'materia.esteira': 1, 'materia.pureza': 8, 'materia.diametro': 3, 'materia.cristal': 11 },
    balance: '5000',
  });
  await page.goto('./');
  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/Primeiro wafer: pronto para seguir/);
  await tab.click();
  await page.getByRole('button', { name: /Ver o Primeiro wafer/ }).click();

  const screen = page.getByRole('dialog', { name: 'Primeiro wafer' });
  await expect(screen).toContainText('wafer de 300 mm');
  await expect(screen).toContainText('(10 noves)');
  await expect(screen).toContainText('na sala amarela: defeitos ×0,8, cópias ×1');
  // going on is one way: the focus is on "not yet", and Escape means not yet
  await expect(page.getByRole('button', { name: 'Ainda não' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(screen).toBeHidden();

  await tab.click();
  await page.getByRole('button', { name: /Ver o Primeiro wafer/ }).click();
  await page.getByRole('button', { name: 'Seguir para o Transistor' }).click();
  await expect(page.getByText('← tu és o interruptor:')).toBeVisible();
  await expect(page.getByText(/^transistores · 0 por segundo$/)).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('transistor');
  expect(saved.results.materia).toEqual({ nines: 10, waferMm: 300 });
});

test('the yellow room: switch the light by hand, buy the shutter, the stepper prints by itself', async ({ page }) => {
  await seedEraSave(page, { era: 'transistor', levels: {} });
  await page.goto('./');
  await expect(page.getByText('← tu és o interruptor:')).toBeVisible();
  const lamp = page.getByRole('button', { name: /Acender a luz UV/ });
  for (let i = 0; i < 10; i++) await lamp.click();
  await expect(page.locator('.total')).toHaveText(/^10/);

  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  await page.getByRole('button', { name: /Comprar Obturador automático por 10 transistores/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^transistores · .+ por segundo$/)).toBeVisible();
  await expect(page.getByText('← tu és o interruptor:')).toBeHidden();

});

test('a mask too big for the clean room says so on its card', async ({ page }) => {
  // the full adder in use, a dirty room: the 4-bit adder (144) would yield less
  await seedEraSave(page, { era: 'transistor', levels: { 'transistor.obturador': 1, 'transistor.mascara': 6 }, balance: '1e12' });
  await page.goto('./');
  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  await expect(page.getByText('→ Somador de 4 bits: limpa a sala antes')).toBeVisible();
  await expect(page.getByText('1 defeito a cada 20 transistores')).toBeVisible();
});

test('the integrated circuit: from the yellow room to the processor, taking the process along', async ({ page }) => {
  // the 4-bit ALU in a class 1 room, on a 1,5 µm process: ready, with one lens to spare
  await seedEraSave(page, {
    era: 'transistor',
    levels: { 'transistor.obturador': 1, 'transistor.mascara': 8, 'transistor.sala': 5, 'transistor.lente': 4 },
    results: { materia: { nines: 9, waferMm: 300 } },
  });
  await page.goto('./');
  const tab = page.getByRole('button', { name: /Abrir o mercado/ });
  await expect(tab).toHaveAccessibleName(/Circuito integrado: pronto para seguir/);
  await tab.click();
  await page.getByRole('button', { name: /Ver o Circuito integrado/ }).click();

  const screen = page.getByRole('dialog', { name: 'Circuito integrado' });
  await expect(screen).toContainText('processo de 1,5 µm (1982)');
  await expect(screen).toContainText('ULA de 4 bits: 64% dos chips funcionam');
  await expect(screen).toContainText('bônus no Processador: produção ×1,25');
  await page.getByRole('button', { name: 'Seguir para o Processador' }).click();

  await expect(page.getByText('tu é o clock:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('cpu');
  expect(saved.results.transistor).toEqual({ featureUm: 1.5 });
});

test('the whole route so far: sand → yellow room → processor → memory → computer → office → datacenter → AI → the outer eras, by hand and through every screen', async ({ page }) => {
  test.setTimeout(180_000); // eight eras by hand and seven transitions
  // ?debug exposes the game, to skip the waiting between the hand-made starts
  await page.goto('./?debug');
  type DebugGame = { state: { levels: Record<string, number> } };
  const setLevels = (levels: Record<string, number>) =>
    page.evaluate((levels) => Object.assign((window as unknown as { __game: DebugGame }).__game.state.levels, levels), levels);
  const market = page.getByRole('button', { name: /Abrir o mercado/ });

  // Era 0, by hand, then the first wafer
  const sand = page.getByRole('button', { name: /Cavar areia/ });
  for (let i = 0; i < 10; i++) await sand.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Esteira/ }).click();
  await page.keyboard.press('Escape');
  await setLevels({ 'materia.pureza': 7, 'materia.diametro': 3, 'materia.cristal': 11 });
  await market.click();
  await page.getByRole('button', { name: /Ver o Primeiro wafer/ }).click();
  await page.getByRole('button', { name: 'Seguir para o Transistor' }).click();

  // Era 1, by hand, then the integrated circuit
  await expect(page.getByText('← tu és o interruptor:')).toBeVisible();
  const lamp = page.getByRole('button', { name: /Acender a luz UV/ });
  for (let i = 0; i < 10; i++) await lamp.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Obturador automático/ }).click();
  await page.keyboard.press('Escape');
  await setLevels({ 'transistor.mascara': 8, 'transistor.sala': 5, 'transistor.lente': 3 });
  await market.click();
  await page.getByRole('button', { name: /Ver o Circuito integrado/ }).click();
  await expect(page.getByRole('dialog', { name: 'Circuito integrado' })).toContainText('bônus no Processador: produção ×1');
  await page.getByRole('button', { name: 'Seguir para o Processador' }).click();

  // Era 2, by hand, then the Tape-out at the memory wall
  await expect(page.getByText('tu é o clock:')).toBeVisible();
  const crystal = page.getByRole('button', { name: /Bater o clock/ });
  for (let i = 0; i < 10; i++) await crystal.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Oscilador/ }).click();
  await page.keyboard.press('Escape');
  await setLevels({ 'cpu.clock': 33, 'cpu.width': 4, 'cpu.registers': 5, 'cpu.pipeline': 4, 'cpu.predictor': 2, 'cpu.superscalar': 2 });
  // The memory wall is recorded on loading and on purchases (levels only change there in a real game).
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver o Tape-out/ }).click();
  await page.getByRole('button', { name: 'Seguir para a Memória' }).click();

  // Era 3, by hand, then the first boot once the hierarchy hides the RAM
  await expect(page.getByText('tu és o barramento:')).toBeVisible();
  const ram = page.getByRole('button', { name: /Levar uma palavra/ });
  for (let i = 0; i < 10; i++) await ram.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Controlador de memória/ }).click();
  await page.keyboard.press('Escape');
  await setLevels({ 'memoria.clock': 20, 'memoria.l1': 7, 'memoria.l2': 7, 'memoria.l3': 6, 'memoria.vias': 3, 'memoria.prefetcher': 3 });
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver o Primeiro boot/ }).click();
  await page.getByRole('button', { name: 'Seguir para o Computador' }).click();

  // Era 4, by hand
  await expect(page.getByText('tu és o usuário:')).toBeVisible();
  const keyboard = page.getByRole('button', { name: /Digitar um comando/ });
  for (let i = 0; i < 10; i++) await keyboard.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Monitor de lote/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^comandos · .+ por segundo$/)).toBeVisible();
  await setLevels({ 'computador.so': 1, 'computador.disco': 3, 'computador.ram': 1, 'computador.programas': 5 });
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver a Conexão/ }).click();
  await page.getByRole('button', { name: 'Seguir para a Rede local' }).click();

  // Era 5, by hand
  await expect(page.getByText('tu és o pacote:')).toBeVisible();
  const server = page.getByRole('button', { name: /Levar um pedido até o servidor/ });
  for (let i = 0; i < 10; i++) await server.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Cabo coaxial/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^pacotes · .+ por segundo$/)).toBeVisible();
  await setLevels({ 'rede.computadores': 30, 'rede.servidor': 26, 'rede.servicos': 34, 'rede.concentrador': 3, 'rede.cabeamento': 2, 'rede.internet': 4 });
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver o Online/ }).click();
  await page.getByRole('button', { name: 'Seguir para o Datacenter' }).click();

  // Era 6, by hand
  await expect(page.getByText('tu ligas os cabos:')).toBeVisible();
  const rack = page.getByRole('button', { name: /Ligar um cabo/ });
  for (let i = 0; i < 10; i++) await rack.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Primeiro rack/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^tarefas · .+ por segundo$/)).toBeVisible();
  await setLevels({ 'datacenter.servidores': 13, 'datacenter.paralelizacao': 10, 'datacenter.energia': 10, 'datacenter.rede': 3 });
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver o Deploy/ }).click();
  await page.getByRole('button', { name: 'Seguir para a IA' }).click();

  // Era 7, by hand
  await expect(page.getByText('tu ajustas os pesos:')).toBeVisible();
  const weights = page.getByRole('button', { name: /Ajustar os pesos/ });
  for (let i = 0; i < 10; i++) await weights.click();
  await market.click();
  await page.getByRole('button', { name: /Comprar Script de treino/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^respostas · .+ por segundo$/)).toBeVisible();
  await setLevels({ 'ia.gpus': 14, 'ia.precisao': 3, 'ia.interconexao': 2, 'ia.parametros': 16, 'ia.dados': 16, 'ia.arquitetura': 3 });
  await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
  await page.reload();
  await market.click();
  await page.getByRole('button', { name: /Ver o Treino concluído/ }).click();
  await page.getByRole('button', { name: 'Seguir para a Cidade' }).click();

  // Eras 8 on, by hand, each one through its own screen (route.ts)
  for (const era of OUTER_ERAS) {
    await expect(page.getByText(era.hint)).toBeVisible();
    const target = page.getByRole('button', { name: era.click });
    for (let i = 0; i < 10; i++) await target.click();
    await market.click();
    await page.getByRole('button', { name: era.buy }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText(era.rate)).toBeVisible();
    if (!era.wayOut) break;
    await setLevels(era.end);
    await page.evaluate(() => (window as unknown as { __game: { save(): void } }).__game.save());
    await page.reload();
    await market.click();
    await page.getByRole('button', { name: new RegExp(`Ver [ao] ${era.wayOut.name}`) }).click();
    await page.getByRole('button', { name: era.wayOut.confirm }).click();
  }

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe(LAST_ERA.id);
  expect(saved.results.ia.loss).toBeLessThanOrEqual(1.95);
  expect(saved.results.datacenter.speedup).toBeGreaterThanOrEqual(2048);
  expect(saved.results.computador).toEqual({ waitShare: 0.15 });
  expect(saved.results.rede.satisfaction).toBeGreaterThanOrEqual(0.9);
  expect(saved.results.materia).toEqual({ nines: 9, waferMm: 300 });
  expect(saved.results.transistor).toEqual({ featureUm: 3 });
  expect(saved.results.cpu).toMatchObject({ widthBits: 64, extraClockLevels: 0 });
  expect(saved.results.memoria.averageCycles).toBeLessThanOrEqual(1.5);
});

test('the light table: carry words by hand, buy the controller, see where the time goes', async ({ page }) => {
  await seedEraSave(page, {
    era: 'memoria',
    levels: {},
    results: { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 } },
  });
  await page.goto('./');
  await expect(page.getByText('tu és o barramento:')).toBeVisible();
  const ram = page.getByRole('button', { name: /Levar uma palavra da RAM até a CPU/ });
  for (let i = 0; i < 10; i++) await ram.click();
  await expect(page.locator('.total')).toHaveText(/^80 B/); // a 64-bit word is 8 bytes

  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await page.getByRole('button', { name: /Comprar Controlador de memória por 80 B de dados/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^dados · .+ por segundo$/)).toBeVisible();
  await expect(page.getByText('tempo médio de acesso: 4 ciclos')).toBeVisible();
  await expect(page.getByText('↑ onde vai o tempo')).toBeVisible();

  // the L1's card tells what the average would become: 1 + 39% × 4 cycles
  await market.click();
  await expect(page.getByText('novo, 1 KB: médio 2,56')).toBeVisible();
});

test('the circuit board: type commands by hand, buy the batch monitor, see the CPU wait for the disk', async ({ page }) => {
  await seedEraSave(page, {
    era: 'computador',
    levels: {},
    results: { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 }, memoria: { averageCycles: 1.5 } },
  });
  await page.goto('./');
  await expect(page.getByText('tu és o usuário:')).toBeVisible();
  const keyboard = page.getByRole('button', { name: /Digitar um comando/ });
  for (let i = 0; i < 10; i++) await keyboard.click();
  await expect(page.locator('.total')).toHaveText(/^10/);

  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await page.getByRole('button', { name: /Comprar Monitor de lote por 10 comandos/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^comandos · .+ por segundo$/)).toBeVisible();
  // one program on tape: the CPU is busy 20% of the time
  await expect(page.getByText('utilização da CPU = 1 − 0,8^1 = 20%')).toBeVisible();

  // the operating system card says how many programs it allows
  await market.click();
  await expect(page.getByText('multiprogramação: até 2')).toBeVisible();
});

test('the connection: from the circuit board to the office, taking the disk along', async ({ page }) => {
  // The compiler, but on floppies: the CPU waits too much (64%), so only the "?" shows.
  await seedEraSave(page, {
    era: 'computador',
    levels: { 'computador.monitor': 1, 'computador.so': 1, 'computador.disco': 1, 'computador.ram': 1, 'computador.programas': 5 },
    results: { cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 }, memoria: { averageCycles: 1.27 } },
  });
  await page.goto('./?debug');
  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toBeVisible();
  await page.keyboard.press('Escape');

  // With an SSD the CPU is busy 98% of the time: the connection is ready.
  // (The end is recorded on loading and on purchases, so: save and reload.)
  await page.evaluate(() => {
    const game = (window as unknown as { __game: { state: { levels: Record<string, number> }; save(): void } }).__game;
    game.state.levels['computador.disco'] = 3;
    game.save();
  });
  await page.reload();
  await expect(market).toHaveAccessibleName(/Conexão: pronta para seguir/);
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: 'pronta! Ver a Conexão' }).click();
  const screen = page.getByRole('dialog', { name: 'Conexão' });
  await expect(screen).toContainText('Era 4 completa');
  await expect(screen).toContainText('disco: SSD, esperando 15% do tempo');
  await expect(screen).toContainText('na Rede local: servidor ×1,42');
  await page.getByRole('button', { name: 'Seguir para a Rede local' }).click();

  await expect(page.getByText('tu és o pacote:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('rede');
  expect(saved.results.computador).toEqual({ waitShare: 0.15 });
});

test('the office floor plan: carry requests by hand, buy the cable, watch the server queue', async ({ page }) => {
  await seedEraSave(page, {
    era: 'rede',
    levels: {},
    results: {
      cpu: { clockHz: 5.44e6, ipc: 3.3, widthBits: 64, extraClockLevels: 0 },
      memoria: { averageCycles: 1.27 },
      computador: { waitShare: 0.4 },
    },
  });
  await page.goto('./');
  await expect(page.getByText('tu és o pacote:')).toBeVisible();
  await expect(page.getByText('sem cabo: cada pedido vai a pé')).toBeVisible();
  const server = page.getByRole('button', { name: /Levar um pedido até o servidor/ });
  for (let i = 0; i < 10; i++) await server.click();
  await expect(page.locator('.total')).toHaveText(/^10/);

  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await page.getByRole('button', { name: /Comprar Cabo coaxial por 10 pacotes/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^pacotes · .+ por segundo$/)).toBeVisible();
  // two computers on a server for four requests a second: busy half the time
  await expect(page.getByText('ocupado 50% · resposta em 0,7 s')).toBeVisible();
  await expect(page.getByText('BARRAMENTO · 10 Mb/s')).toBeVisible();

  // the computers card says what one more does to the server and to the users
  await market.click();
  await expect(page.getByText('servidor 50% → 75%, satisf. 74% → 62%')).toBeVisible();
});

test('the office does not sell what the server could never keep up with, and says what to improve', async ({ page }) => {
  // 3 computers on a server for 4: one more would fill it for good
  await seedEraSave(page, { era: 'rede', levels: { 'rede.cabo': 1, 'rede.computadores': 1 }, balance: '1000' });
  await page.goto('./');
  await page.getByRole('button', { name: /Abrir o mercado/ }).click();
  const locked = page.getByRole('button', { name: 'bloq.: Computadores, o servidor não aguenta: melhora ele antes' });
  await expect(locked).toBeDisabled();
  await page.getByRole('button', { name: /^Comprar Servidor/ }).click();
  await expect(locked).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Comprar Computadores/ })).toBeEnabled();
});

test('going online: from the office to the datacenter, taking the satisfaction along as the SLA', async ({ page }) => {
  // Online by dial-up: the "?" shows, the era is not over.
  await seedEraSave(page, {
    era: 'rede',
    levels: { 'rede.cabo': 1, 'rede.computadores': 30, 'rede.servidor': 18, 'rede.servicos': 22, 'rede.concentrador': 3, 'rede.cabeamento': 1, 'rede.internet': 1 },
    results: { computador: { waitShare: 0.4 } },
  });
  await page.goto('./?debug');
  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Fiber, and the users satisfied: going online is ready.
  await page.evaluate(() => {
    const game = (window as unknown as { __game: { state: { levels: Record<string, number> }; save(): void } }).__game;
    Object.assign(game.state.levels, { 'rede.internet': 4, 'rede.servidor': 26, 'rede.servicos': 34, 'rede.cabeamento': 2 });
    game.save();
  });
  await page.reload();
  await expect(market).toHaveAccessibleName(/Online: pronto para seguir/);
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: /Ver o Online/ }).click();
  const screen = page.getByRole('dialog', { name: 'Online' });
  await expect(screen).toContainText('Era 5 completa');
  await expect(screen).toContainText('satisfação dos usuários: 96%');
  await expect(screen).toContainText('no Datacenter: cada tarefa ×1,6 (o SLA)');
  await page.getByRole('button', { name: 'Seguir para o Datacenter' }).click();

  await expect(page.getByText('tu ligas os cabos:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('datacenter');
  expect(saved.results.rede.satisfaction).toBeCloseTo(0.961, 2);
});

test('the server room: plug cables by hand, buy the first rack, watch the speedup against its ceiling', async ({ page }) => {
  await seedEraSave(page, {
    era: 'datacenter',
    levels: {},
    results: { computador: { waitShare: 0.4 }, rede: { satisfaction: 0.9 } },
  });
  await page.goto('./');
  await expect(page.getByText('tu ligas os cabos:')).toBeVisible();
  const rack = page.getByRole('button', { name: /Ligar um cabo/ });
  for (let i = 0; i < 10; i++) await rack.click();
  await expect(page.locator('.total')).toHaveText(/^10/);

  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await page.getByRole('button', { name: /Comprar Primeiro rack por 10 tarefas/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^tarefas · .+ por segundo$/)).toBeVisible();
  // one server, half of the work sequential: the ceiling is 2×
  await expect(page.getByText('1 servidor · aceleração 1×')).toBeVisible();
  await expect(page.getByText('teto: 1 ÷ s = 2×')).toBeVisible();

  // the servers card says what a second one would do: 1 ÷ (0,5 + 0,5 ÷ 2) = 1,3×
  await market.click();
  await expect(page.getByText('2 servidores: acel. 1× → 1,3×')).toBeVisible();
});

test('the lab graph paper: adjust the weights by hand, buy the training script, read the loss and the cards', async ({ page }) => {
  await seedEraSave(page, {
    era: 'ia',
    levels: {},
    results: { rede: { satisfaction: 0.9 }, datacenter: { speedup: 2048 } },
  });
  await page.goto('./');
  await expect(page.getByText('tu ajustas os pesos:')).toBeVisible();
  const weights = page.getByRole('button', { name: /Ajustar os pesos/ });
  for (let i = 0; i < 10; i++) await weights.click();
  await expect(page.locator('.total')).toHaveText(/^10/);

  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await page.getByRole('button', { name: /Comprar Script de treino por 10 respostas/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^respostas · .+ por segundo$/)).toBeVisible();
  // the first model: a perceptron with 1 million parameters and 20 million tokens
  await expect(page.getByText('treino de agora: erro 16,52')).toBeVisible();
  await expect(page.getByText(/^1.mi de parâmetros$/)).toBeVisible();
  await expect(page.getByText('20 tokens por parâmetro', { exact: true })).toBeVisible();

  // the cards say what each piece does to the loss before buying
  await market.click();
  await expect(page.getByText(/^1.mi → 2.mi: erro 16,52 → 14,96$/)).toBeVisible();
  await expect(page.getByText(/^20.mi → 40.mi tokens: erro 16,52 → 15,21$/)).toBeVisible();
  await expect(page.getByText('MLP: erro 16,52 → 12,81')).toBeVisible();
});

test('the deploy: from the datacenter to the AI era, taking the speedup along', async ({ page }) => {
  // 1.024 servers together, the speedup still far from 2.048: the "?" shows, the era is not over.
  await seedEraSave(page, {
    era: 'datacenter',
    levels: { 'datacenter.rack': 1, 'datacenter.servidores': 10, 'datacenter.paralelizacao': 6, 'datacenter.energia': 8, 'datacenter.rede': 3 },
    results: { rede: { satisfaction: 0.9 } },
  });
  await page.goto('./?debug');
  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toBeVisible();
  await page.keyboard.press('Escape');

  // 8.192 servers on the smallest sequential part: the deploy is ready.
  await page.evaluate(() => {
    const game = (window as unknown as { __game: { state: { levels: Record<string, number> }; save(): void } }).__game;
    Object.assign(game.state.levels, { 'datacenter.servidores': 13, 'datacenter.paralelizacao': 10, 'datacenter.energia': 10 });
    game.save();
  });
  await page.reload();
  await expect(market).toHaveAccessibleName(/Deploy: pronto para seguir/);
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: /Ver o Deploy/ }).click();
  const screen = page.getByRole('dialog', { name: 'Deploy' });
  await expect(screen).toContainText('Era 6 completa');
  await expect(screen).toContainText('aceleração: 3.105×');
  await expect(screen).toContainText('8.192 servidores trabalhando juntos');
  await expect(screen).toContainText('na IA: computação do campus ×1,52');
  await page.getByRole('button', { name: 'Seguir para a IA' }).click();

  await expect(page.getByText('tu ajustas os pesos:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('ia');
  expect(saved.results.datacenter.speedup).toBeCloseTo(3105, 0);
});

test('the finished training: from the AI era to the city, taking the model along', async ({ page }) => {
  // 1 billion parameters on an LSTM: the "?" shows, the loss (2,75) is still far from the Chinchilla model's.
  await seedEraSave(page, {
    era: 'ia',
    levels: { 'ia.script': 1, 'ia.gpus': 9, 'ia.precisao': 2, 'ia.interconexao': 1, 'ia.parametros': 10, 'ia.dados': 10, 'ia.arquitetura': 2 },
    results: { datacenter: { speedup: 2048 } },
  });
  await page.goto('./?debug');
  const market = page.getByRole('button', { name: /Abrir o mercado/ });
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toBeVisible();
  await page.keyboard.press('Escape');

  // A Transformer with 65 billion parameters: the training is finished.
  await page.evaluate(() => {
    const game = (window as unknown as { __game: { state: { levels: Record<string, number> }; save(): void } }).__game;
    Object.assign(game.state.levels, { 'ia.gpus': 14, 'ia.precisao': 3, 'ia.interconexao': 2, 'ia.parametros': 16, 'ia.dados': 16, 'ia.arquitetura': 3 });
    game.save();
  });
  await page.reload();
  await expect(market).toHaveAccessibleName(/Treino concluído: pronto para seguir/);
  await market.click();
  await expect(page.getByRole('button', { name: 'Peça desconhecida: em breve' })).toHaveCount(0); // the "?" gave way
  await page.getByRole('button', { name: /Ver o Treino concluído/ }).click();
  const screen = page.getByRole('dialog', { name: 'Treino concluído' });
  await expect(screen).toContainText('Era 7 completa');
  await expect(screen).toContainText('erro do modelo: 1,94');
  await expect(screen).toContainText('na Cidade: cada conexão vale ×1,03');
  await page.getByRole('button', { name: 'Seguir para a Cidade' }).click();

  await expect(page.getByText('tu acendes os postes:')).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
  expect(saved.era).toBe('cidade');
  expect(saved.results.ia.loss).toBeCloseTo(1.94, 2);
});
