# Idle Pipeline

Jogo idle sobre arquitetura de computadores: **do papel ao silício**.

**[▶ Jogar agora](https://eduardomilani8.github.io/idle-pipeline/)** · roda no navegador, no computador ou no celular.

![O processador se desenha a lápis, as instruções atravessam o pipeline e as peças compradas no mercado se desenham no chip](docs/media/idle-pipeline.gif)

## O que é

Tu projetas um processador começando de um desenho a lápis. Cada peça comprada se desenha no chip e aumenta a produção de **instruções por segundo**. O jogo continua produzindo quando tu sais (até 2 h) e cabe numa janelinha flutuante no canto da tela, sem exigir atenção.

O visual conta como um chip nasce de verdade: **desenho → máscara → litografia → silício**. Cada fase destrava a seguinte do mesmo jeito que no hardware real: tu melhoras a máquina até ela começar a **esperar por alguma coisa**, e esse gargalo aponta a próxima peça.

## Como se joga (v0.1: Fase 1, a CPU)

- **Tu és o clock:** no começo, cada clique no cristal executa uma instrução. Compra o **Oscilador de cristal** e o clock passa a bater sozinho. O clique continua valendo o jogo todo, e cada clique dá 0,1 s de produção.
- **Mercado:** Clock, Registradores, Largura de dados, Pipeline (até 5 etapas), Previsor de desvio e Superescalar. Segura o botão de compra para comprar em sequência.
- **O memory wall:** quanto mais rápido o clock, mais a CPU espera a memória lenta (núcleo magnético, 1 µs). Dá para ver no desenho: as instruções se acumulam no IF enquanto o pacote vai até a memória e volta. Quando a espera domina, aparece a peça **"?"**, e depois a tela **"Em breve: Cache"**.
- **Ajustes:** o *datasheet* com a fórmula e os valores atuais, reduzir animações, exportar e importar o save, apagar o progresso.
- **Janelinha:** no Chrome e no Edge, abre uma janela flutuante que fica por cima das outras. Em telas pequenas, o jogo usa esse layout automaticamente.

A fórmula, inspirada na real:

```
IPS = frequência × IPC × eficiência da memória × largura
eficiência da memória = 1 / (1 + acessos por instrução × latência × frequência)
```

## Rodar localmente

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre em http://localhost:5173/idle-pipeline/. Para testar sem esperar, adiciona `?debug` ao endereço: aparece um painel para comprar peças e ganhar instruções.

## Testes e ferramentas

| Comando | O que faz |
|---|---|
| `npm test` | testes do núcleo (Vitest): fórmula, gargalo, custos, offline, save e migrações |
| `npm run e2e` | testes de ponta a ponta no navegador (Playwright): mercado, save, relatório, Ajustes, janelinha e celular |
| `npm run sim` | **simulador de ritmo**: joga a Fase 1 sem interface e mostra o tempo de cada compra |
| `npm run check` | checagem de tipos (TypeScript e Svelte) |
| `npm run build` | gera o site em `dist/` |

Na primeira vez, o `npm run e2e` precisa do navegador do Playwright:

```bash
npx playwright install chromium
```

O simulador compra sempre a peça que dá mais IPS por instrução gasta e confere três metas: primeira compra em menos de 10 s, nenhuma espera maior que 90 s e a Fase 1 em ~20 min (hoje: 2,5 s, 72 s e 19,2 min).

A cada push na `main`, o GitHub Actions roda tudo isso e publica o jogo no GitHub Pages.

## Como o código é organizado

```
src/
  core/      regras do jogo em TypeScript puro (sem tela): fórmula, compras, offline, save
  phases/    cada fase é um módulo (regras, números, tema, desenho)
  ui/        componentes Svelte: tela, mercado, Ajustes, relatório, janelinha
  i18n/      todos os textos do jogo (pt-BR)
  sim/       o simulador de ritmo
e2e/         testes no navegador
docs/        ARQUITETURA.md e o design original
```

As decisões estão explicadas em [docs/ARQUITETURA.md](docs/ARQUITETURA.md), e o design completo em [docs/design/PROMPT.md](docs/design/PROMPT.md).

## Roadmap

- [x] **v0.1: Fase 1, CPU.** Lápis no papel: clock, registradores, largura, pipeline, previsor, superescalar e o memory wall.
- [ ] **v0.2: Fase 2, Cache.** Filme *rubylith* na mesa de luz: L1, tamanho, associatividade, LRU, L2/L3, prefetcher.
- [ ] **v0.3: Fase 3, RAM, programas e eventos.** A sala amarela de litografia: DRAM, pentes, canais, ECC; programas da Calculadora até a IA.
- [ ] **v0.4: Fase 4, Datacenter e prestígio.** Silício no microscópio: núcleos (Lei de Amdahl), wafers, racks. O **Tape-out** dá Patentes para bônus permanentes, como o **No-break**, que aumenta o limite offline.
- [ ] Depois: app desktop de janelinha (Tauri), inglês, som e fases extras.

### Ideias em aberto

- **[Rota nova: da areia às estrelas](docs/design/ROTA.md)** (aprovada em geral, lista de eras em revisão): 12 eras em 4 atos (o chip, a máquina, a rede e o espaço) que se sucedem com zoom out, a transição obrigatória para avançar e os planetas como prestígio.
- **Fase 0, matéria-prima:** da areia ao silício. Uma fase *clicker* para juntar e refinar os materiais do chip. Ainda não está decidido se ela entra no começo do jogo ou como "fábrica própria" depois do Tape-out. [Rascunho com as opções](docs/design/ideias/fase-0-materia-prima.md).

## Feito com

[Svelte 5](https://svelte.dev), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev), [break_infinity.js](https://github.com/Patashu/break_infinity.js) (números enormes), [Vitest](https://vitest.dev) e [Playwright](https://playwright.dev). Fontes [Fraunces](https://fonts.google.com/specimen/Fraunces), [Martian Mono](https://fonts.google.com/specimen/Martian+Mono) e [Caveat](https://fonts.google.com/specimen/Caveat) (SIL Open Font License), servidas pelo próprio site via [Fontsource](https://fontsource.org).

## Licença

[MIT](LICENSE)
