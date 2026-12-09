# Idle Pipeline

Jogo idle sobre arquitetura de computadores: **da areia às estrelas**.

**[▶ Jogar agora](https://eduardomilani8.github.io/idle-pipeline/)** · roda no navegador, no computador ou no celular.

![A linha de produção da Era 0 desenhada a carvão num caderno de campo: extração, forno a arco, purificação, cristal e fatiamento, com o gargalo circulado à mão](docs/media/era-0.png)

## O que é

Tu começas com uma pá na areia e terminas, um dia, saindo do planeta. O jogo é uma sequência de **eras**, e cada era é um jogo idle próprio: tu constróis alguma coisa até ela começar a **esperar por outra**, e esse gargalo aponta a era seguinte, como acontece no hardware de verdade. A peça que uma era constrói vai junto para a próxima.

Por enquanto existem duas eras: a **Matéria-prima** (da areia ao wafer) e o **Processador** (o chip desenhado a lápis). O jogo continua produzindo quando tu sais (até 2 h) e cabe numa janelinha flutuante no canto da tela, sem exigir atenção. A rota completa, com 12 eras em 4 atos, está em [docs/design/ROTA.md](docs/design/ROTA.md).

## Como se joga (v0.2)

### Era 0: Matéria-prima

- **Tu és a pá:** cada clique na pilha de areia cava 1 g de silício. Compra a **Esteira** e a linha de produção começa a andar sozinha.
- **A linha anda no ritmo da etapa mais lenta:** extração → forno a arco → purificação → cristal → fatiamento. Melhorar uma estação que não é o gargalo não muda nada. O gargalo aparece circulado no desenho, com o material se acumulando na frente dele, e pula de estação em estação conforme tu compras.
- **Pureza e diâmetro:** cada "nove" de pureza aproveita mais silício, mas deixa a purificação mais lenta. Wafers maiores desperdiçam menos borda, mas precisam de um cristal maior.
- **Primeiro wafer:** com 9 noves (99,9999999%) e um wafer de 300 mm, a aba do mercado mostra "!". Tu escolhes quando seguir. Ficar mais um pouco vale a pena: cada nove a mais e um wafer maior viram bônus de produção no Processador.

```
produção = capacidade da estação mais lenta × aproveitamento
aproveitamento = (1 − sucata) × borda aproveitada do wafer
```

### Era 2: Processador

![O processador se desenha a lápis, as instruções atravessam o pipeline e as peças compradas no mercado se desenham no chip](docs/media/idle-pipeline.gif)

- **Tu és o clock:** no começo, cada clique no cristal executa uma instrução. Compra o **Oscilador de cristal** e o clock passa a bater sozinho. O clique continua valendo o jogo todo, e cada clique dá 0,1 s de produção.
- **Mercado:** Clock, Registradores, Largura de dados, Pipeline (até 5 etapas), Previsor de desvio e Superescalar. Segura o botão de compra para comprar em sequência.
- **O memory wall:** quanto mais rápido o clock, mais a CPU espera a memória lenta (núcleo magnético, 1 µs). Dá para ver no desenho: as instruções se acumulam no IF enquanto o pacote vai até a memória e volta. Quando a espera domina, aparece a peça **"?"**, e depois a tela **"Em breve: Cache"**.

```
IPS = frequência × IPC × eficiência da memória × largura × bônus do wafer
eficiência da memória = 1 / (1 + acessos por instrução × latência × frequência)
```

### Em todas as eras

- **Ajustes:** o *datasheet* com a fórmula da era e os valores atuais, reduzir animações, exportar e importar o save, apagar o progresso.
- **Janelinha:** no Chrome e no Edge, abre uma janela flutuante que fica por cima das outras. Em telas pequenas, o jogo usa esse layout automaticamente.
- **Save da v0.1:** quem já jogava continua no Processador, com tudo o que tinha. Para jogar a Era 0 desde o começo, usa **Ajustes → Apagar o progresso** (dá para guardar o save antes com **Exportar save**).

## Rodar localmente

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre em http://localhost:5173/idle-pipeline/. Para testar sem esperar, adiciona `?debug` ao endereço: aparece um painel para pular para qualquer era, comprar peças e aumentar o saldo da era.

## Testes e ferramentas

| Comando | O que faz |
|---|---|
| `npm test` | testes do núcleo (Vitest): fórmulas, gargalos, custos, offline, transição de era, save e migrações |
| `npm run e2e` | testes de ponta a ponta no navegador (Playwright): as duas aberturas, mercado, save, relatório, Primeiro wafer, Ajustes, janelinha e celular |
| `npm run sim` | **simulador de ritmo**: joga cada era sem interface e mostra o tempo de cada compra (`npm run sim -- materia` joga só a Era 0) |
| `npm run check` | checagem de tipos (TypeScript e Svelte) |
| `npm run build` | gera o site em `dist/` |

Na primeira vez, o `npm run e2e` precisa do navegador do Playwright:

```bash
npx playwright install chromium
```

O simulador compra sempre a peça que dá mais produção por moeda gasta e confere três metas por era: primeira compra em menos de 10 s, nenhuma espera maior que 90 s e a duração da era.

| Era | Primeira compra | Maior espera | Duração |
|---|---|---|---|
| 0. Matéria-prima | 2,5 s | 74 s | 17,6 min (meta: 15 a 20) |
| 2. Processador | 2,5 s | 72 s | 19,2 min (meta: 17 a 23) |

A cada push na `main`, o GitHub Actions roda tudo isso e publica o jogo no GitHub Pages.

## Como o código é organizado

```
src/
  core/      regras do jogo em TypeScript puro (sem tela): fórmula, compras, offline, save
  eras/      cada era é um módulo (regras, números, tema, desenho); pieces.ts diz o que uma era entrega à seguinte
  ui/        componentes Svelte: tela, mercado, Ajustes, relatório, janelinha
  i18n/      todos os textos do jogo (pt-BR)
  sim/       o simulador de ritmo
e2e/         testes no navegador
docs/        ARQUITETURA.md e o design original
```

As decisões estão explicadas em [docs/ARQUITETURA.md](docs/ARQUITETURA.md), e o design completo em [docs/design/PROMPT.md](docs/design/PROMPT.md). Para continuar o desenvolvimento (estado atual, testes pendentes e próximos passos), começa por [docs/CONTINUAR.md](docs/CONTINUAR.md).

## Roadmap

A rota completa está em [docs/design/ROTA.md](docs/design/ROTA.md): 12 eras em 4 atos (o chip, a máquina, a rede e o espaço), construídas em ordem. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

- [x] **v0.1: o Processador** (hoje a Era 2). Lápis no papel: clock, registradores, largura, pipeline, previsor, superescalar e o memory wall.
- [x] **v0.2: o núcleo de eras e a Era 0, Matéria-prima.** Caderno de campo a carvão: a linha de produção, a pureza, o wafer e a transição **Primeiro wafer**, que leva ao Processador.
- [ ] **v0.3: Era 1, Transistor.** A sala amarela: transistores, portas lógicas, somador e ULA.
- [ ] **v0.4: Era 3, Memória**, com o **Tape-out** saindo do Processador. Rubylith na mesa de luz: cache, associatividade, RAM. Fecha o Ato I.
- [ ] **v0.5 a v0.12:** Ato II (Computador, Rede local, Datacenter, IA), Ato III (Cidade, Continente, Planeta) e Ato IV (Órbita).
- [ ] **v1.0: planetas** como prestígio, colônias e o Laboratório, com bônus permanentes como o **No-break**, que aumenta o limite offline.
- [ ] Depois: app desktop de janelinha (Tauri), inglês, som e eventos.

## Feito com

[Svelte 5](https://svelte.dev), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev), [break_infinity.js](https://github.com/Patashu/break_infinity.js) (números enormes), [Vitest](https://vitest.dev) e [Playwright](https://playwright.dev). Fontes [Fraunces](https://fonts.google.com/specimen/Fraunces), [Martian Mono](https://fonts.google.com/specimen/Martian+Mono) e [Caveat](https://fonts.google.com/specimen/Caveat) (SIL Open Font License), servidas pelo próprio site via [Fontsource](https://fontsource.org).

## Licença

[MIT](LICENSE)
