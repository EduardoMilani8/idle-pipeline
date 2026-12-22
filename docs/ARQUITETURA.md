# Arquitetura do Idle Pipeline

Este documento explica **por que** o código é organizado do jeito que é. Ele cresce a cada etapa. Onde ajuda, comparo com Go, Python ou SQL.

> **Nomes:** na v0.1 o jogo tinha "fases". Desde a v0.2 ele é uma sequência de **eras** ([rota](design/ROTA.md)), e a "Fase 1" da v0.1 é a **Era 2, Processador**. As seções escritas na v0.1 (8 a 15) contam a história daquela época; os caminhos de arquivo já estão atualizados.

## 1. Visão geral

```
src/
  core/            núcleo puro em TypeScript: sem DOM, sem Svelte
    decimal.ts     números grandes (break_infinity.js)
    format.ts      "96,4 k", "1,25 MHz", "1 h 05 min"
    state.ts       GameState: tudo que é salvo
    era.ts         as interfaces que cada era implementa (EraLogic, EraStats, UpgradeDef)
    engine.ts      regras gerais: era atual, tick, clique, compra, offline, transição de era
    loop.ts        loop de passo fixo (10 ticks/s)
    save.ts        save versionado + migrações + exportar/importar
  eras/
    logic-registry.ts   as eras na ordem da rota (só a lógica)
    registry.ts         as mesmas eras com a parte visual
    types.ts            EraModule = lógica + tema + desenho + textos
    ids.ts              o id de cada era, como o save guarda (nunca mudar)
    pieces.ts           as peças congeladas: o que uma era entrega e quanto vale nas seguintes
    materia/            Era 0, Matéria-prima (mesma estrutura da cpu/, mais layout.ts e motion.ts)
    transistor/         Era 1, Transistor (MaskSchematic.svelte desenha os circuitos)
    memoria/            Era 3, Memória (v0.4)
    computador/         Era 4, Computador (v0.5, em construção)
    cpu/                Era 2, Processador
      balance.ts   TODOS os números da era
      stats.ts     a fórmula de produção (IPS) e os números da CPU (CpuStats)
      logic.ts     regras da era (peças, gargalo)
      describe.ts  textos de cada card do mercado
      theme.ts     paleta e fontes
      index.ts     o EraModule da era (junta tudo)
  sim/pacing.ts    simulador de ritmo (usa o mesmo núcleo)
  ui/              ponte com o Svelte e componentes da tela
  i18n/pt-BR.ts    TODOS os textos do jogo
scripts/sim.ts     `npm run sim`: imprime a tabela do simulador
e2e/               testes de ponta a ponta no navegador (Playwright)
```

As dependências só andam num sentido:

```
ui  ──▶  eras  ──▶  core
sim ──▶  eras  ──▶  core
```

O `core` não importa nada de `eras` nem de `ui`. É como um pacote Go que não conhece quem o chama: quem usa passa o que ele precisa por parâmetro. Por exemplo, `tick(state, eras, dt)` recebe a lista de eras em vez de importá-la.

## 2. Núcleo puro (`core/`)

Tudo que é regra do jogo fica em funções TypeScript comuns, sem tela. Isso dá três vantagens:

1. **Testável:** os testes do Vitest chamam as funções direto, sem abrir navegador. Lembra o `go test` testando um pacote.
2. **Determinístico:** a mesma entrada dá sempre a mesma saída. Nada de `Math.random()` nem `Date.now()` escondidos: quando o tempo importa, ele vem por parâmetro (`now`, `dt`).
3. **Reaproveitável:** o simulador (`npm run sim`) roda no Node com exatamente as mesmas regras do jogo. Se o simulador diz que a Fase 1 dura 19 min, é porque o jogo dura 19 min.

## 3. Cada era é um módulo

Uma era tem duas metades:

| Metade | Onde | O que tem | Quem usa |
|---|---|---|---|
| `EraLogic` | `core/era.ts` (interface) | peças, `computeStats`, `updateProgress`, `isComplete`, `transition` | núcleo, simulador, testes, UI |
| `EraModule` | `eras/types.ts` | `EraLogic` + número na rota, tema, moeda, alvo do clique, desenhos (`View`, `MiniView`), `Datasheet`, textos | só a UI |

Separei em duas porque o simulador roda no Node puro, que não sabe importar arquivos `.svelte`. Assim a lógica de cada era pode ser usada sem a parte visual.

Isso é o padrão **portas e adaptadores** (arquitetura hexagonal): o núcleo define a porta (`EraLogic`) e cada era é um adaptador. Para adicionar uma era:

1. criar `eras/<id>/` com `balance.ts`, `logic.ts`, `theme.ts`, os desenhos e o `index.ts`;
2. pôr a lógica em `eras/logic-registry.ts` e o módulo em `eras/registry.ts`, **na posição dela na rota**;
3. pôr os textos em `i18n/pt-BR.ts`;
4. criar `eras/<id>/debug.ts` com o meio e o fim da era para o modo de teste (tirados do simulador) e registrar em `eras/debug-presets.ts`. O `ui/debug.test.ts` falha enquanto uma era não tiver isso (seção 10, "Modo de teste").

O núcleo não muda. O funcionamento das eras (estado, transição, migração) está na seção 16.

### Peças (`UpgradeDef`)

Cada peça diz seu custo (`baseCost × costGrowth^nível`), seu máximo e duas regras:

- `isRevealed`: se o card aparece no mercado;
- `isAvailable`: se os requisitos foram cumpridos. Um card revelado mas indisponível aparece **bloqueado** (botão tracejado).

Os ids têm o prefixo da era (`cpu.clock`), para duas eras nunca terem peças com o mesmo id.

### Marcadores de progresso (`flags`)

Algumas coisas acontecem uma vez e não voltam atrás. Exemplo: o card "?" aparece quando a eficiência cai abaixo de 60%. Se o jogador depois compra registradores e a eficiência sobe, o card continua lá. Esses marcadores ficam em `state.flags` e só são ligados, nunca desligados (`setFlag`).

## 4. A fórmula e os tipos numéricos

```
IPS = frequência × IPC × eficiência_memória × multiplicador
eficiência_memória = 1 / (1 + acessos_por_instrução × taxa_de_miss × ciclos_de_espera)
ciclos_de_espera   = latência (s) × frequência (Hz)
```

Ela é a fórmula da Era 2 e fica em `eras/cpu/stats.ts` (`deriveCpuStats`). O núcleo não a conhece: de cada era ele só lê o que é comum a todas (`EraStats`): a produção por segundo, o limite offline e se a era ainda está no modo manual. Cada era tem a sua fórmula.

**`number` ou `Decimal`?** O `number` do JavaScript é um `float64` e estoura em ~1,8 × 10³⁰⁸, o que jogos idle alcançam. Por isso a **moeda** (`balance`), a produção e o `multiplier` usam `Decimal` (break_infinity.js), que guarda mantissa e expoente separados. Já as grandezas físicas (frequência em Hz, IPC, latência) nunca passam de alguns GHz e continuam `number`, que é mais rápido e mais simples de ler.

Um detalhe do `Decimal`: ele é **imutável**. `a.add(b)` devolve um número novo e não altera `a`, como as `string` em Go ou Python. Por isso o código faz `state.balance = state.balance.add(x)`.

## 5. Loop de passo fixo

A lógica roda a **10 ticks por segundo**, separada da renderização:

- `core/loop.ts` (`FixedStepLoop`) recebe o tempo real que passou e executa quantos passos de 0,1 s couberem, guardando a sobra para a próxima vez. Isso deixa a lógica igual em telas de 60 Hz ou 144 Hz.
- As animações são CSS e SVG, desenhadas pelo navegador no ritmo da tela. Elas não dependem do loop.
- Se passar tempo demais de uma vez (aba congelada), o loop executa no máximo 600 passos e devolve o resto como `overflowSeconds`. Esse resto é tratado como tempo offline, com o limite de 2 h (etapa 6).

## 6. Svelte 5: estado reativo (`ui/game.svelte.ts`)

O Svelte 5 usa **runes**, funções especiais que o compilador entende:

- `$state(valor)` cria um valor reativo. Quando ele muda, a tela que o usa se atualiza sozinha.
- `$derived(expressão)` cria um valor calculado a partir de outros. O Svelte só recalcula quando algo que a expressão leu mudou. É como uma *view* em SQL que se atualiza sozinha.

A classe `Game` guarda o `GameState` num `$state` e expõe `stats = $derived(computeStats(...))`. Como o `computeStats` só lê os níveis das peças, o valor que a tela usa só é recalculado quando o jogador compra algo, e não a cada tick. O núcleo não sabe que está dentro do Svelte: ele recebe um objeto comum e o altera, e o Svelte percebe a mudança.

## 7. Save versionado

O save é um JSON com um campo `v` (versão). Quando o formato mudar (por exemplo, a v0.2 com o cache), funciona como uma **migração de banco de dados**:

1. aumentar `SAVE_VERSION`;
2. escrever `MIGRATIONS[versão_antiga]`, uma função que transforma o save antigo no novo.

Ao carregar, `migrateSave` aplica as migrações em sequência (1 → 2 → 3…). Um save de versão **mais nova** que o jogo é recusado com erro claro, em vez de corromper o progresso.

A leitura também é tolerante: um campo estragado (texto onde devia ter número, nível negativo…) volta ao valor padrão em vez de derrubar o jogo. Exportar/importar é o mesmo JSON em base64.

## 8. Formatação dos números

- Padrão pt-BR com vírgula, prefixos `k M G T P E Z Y R Q` e, depois do Q, notação científica (`1,23e33`).
- O **saldo é truncado** (cortado), nunca arredondado para cima: se a tela mostra "10,0 k", o jogador tem pelo menos 10 000.
- **Taxas e efeitos são arredondados** (`{ round: true }`): 0,1999998 por segundo aparece como "0,2", e não como "0,1".

## 9. Balanceamento da Fase 1

### Método

`npm run sim` joga a Fase 1 sem interface com a estratégia "comprar o que der mais IPS por custo". Antes do oscilador, ele simula 4 cliques por segundo. A simulação é por eventos: como a produção não muda entre compras, ela pula direto para o momento em que a próxima peça fica acessível.

Para achar os custos, rodei uma busca aleatória com refinamento local (~18 000 combinações). A nota de cada combinação considerava as metas, esperas curtas demais (compras em rajada), esperas longas, peças que sobravam sem comprar e um começo ágil. Depois arredondei os valores e conferi no simulador. **Os efeitos das peças são exatamente os do design.** Só os custos mudaram.

### Valores

| Peça | Custo inicial (design) | Crescimento (design) | **Custo final** | **Crescimento final** |
|---|---|---|---|---|
| Oscilador de cristal | 10 | — | 10 | — |
| Clock | 15 | ×1,55 | **1,5** | **×2** |
| Registradores | 60 | ×3,2 | **75 M** | **×1,6** |
| Largura de dados | 500 | ×9 | **2,5 k** | **×18** |
| Pipeline | 250 | ×5 | **30** | **×15** |
| Previsor de desvio | 20 k | ×8 | **70 k** | **×5** |
| Superescalar | 150 k | ×12 | **200 M** | **×9** |

Por que mudou:

- **Com os valores do design, a fase durava 12 min e tinha formato ruim.** Os primeiros 7 minutos eram esperas de ~70 s por nível de clock. Depois, os multiplicadores (pipeline, largura, superescalar) deixavam o clock tão barato que as últimas 30 compras aconteciam em 2 minutos.
- **Clock mais barato no começo, crescimento ×2:** a primeira compra depois do oscilador sai em ~8 s. Com ×2 por nível contra ×1,6 de frequência, o custo do clock acompanha os multiplicadores das outras peças.
- **Registradores caros:** pela fórmula, eles só fazem diferença quando a CPU começa a esperar a memória (decisão **1a**: só aparecem com a eficiência abaixo de 95%). O preço de 75 M faz com que sejam comprados nos últimos minutos, justamente quando ajudam.

### Resultado (`npm run sim`)

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o oscilador, com 10 cliques) |
| nenhuma espera > 90 s | **72 s** no máximo |
| Fase 1 em ~20 min | **19,2 min**, 51 compras |

O ritmo fica assim: a maioria das esperas fica entre 10 e 30 s no começo e no meio, e os últimos níveis de clock levam de 45 a 72 s, quando a memória vira o gargalo. O card "?" aparece aos 17 min e a fase termina aos 19 min, quando a eficiência cai abaixo de 40% com o clock em ~5 MHz.

O teste `src/sim/pacing.test.ts` roda o mesmo simulador. Se alguém mudar um número e quebrar as metas, o teste falha (e o deploy também, porque o CI roda `npm run sim`).

## 10. A tela (etapa 2)

### Uma folha de 1280×800 que se ajusta à janela

`ui/Stage.svelte` desenha tudo em **coordenadas do protótipo** (1280×800) e aplica um `transform: scale()` para caber na janela, centralizando o resultado. Por isso dá para copiar as posições do protótipo sem conversão (o HUD em `left: 56px; top: 46px`, o processador em `left: 150px; top: 140px` etc.). A grade do papel fica fora da folha escalada e cobre a janela inteira. Ela usa o mesmo desenho SVG do protótipo e acompanha a escala e o deslocamento, então continua alinhada com o desenho em qualquer tamanho de tela.

### O processador (`eras/cpu/CpuDrawing.svelte`)

- **Traço de lápis:** um filtro SVG (`feTurbulence` gera um ruído e `feDisplacementMap` entorta as linhas com ele) aplicado **só no grupo das linhas estáticas**. Elementos animados ficam fora do filtro, porque recalcular o filtro a cada quadro pesaria e faria as bolinhas "tremerem".
- **Se desenha sozinho:** cada linha tem `pathLength="1"`, o que faz o navegador tratar o comprimento dela como 1. Com `stroke-dasharray: 1`, a linha vira um único traço do tamanho dela, e animar `stroke-dashoffset` de 1 para 0 faz esse traço "entrar". Funciona igual para retângulos, linhas e polígonos de qualquer tamanho.
- **Peça não comprada:** tracejada (`stroke-dasharray: 4 4`) na cor `#8C877A`. Ao comprar, ela troca para a classe `desenha` e se desenha. Essas peças **não** usam `pathLength="1"`, senão o tracejado "4 4" seria relativo ao comprimento 1 e viraria uma linha cheia.
- As classes são aplicadas com `class:desenha={condição}`. Assim o Svelte sabe quais classes existem e o CSS do componente continua isolado.

### Modo de teste (`?debug`)

Abrindo o jogo com `?debug` no endereço (por exemplo `http://localhost:5173/idle-pipeline/?debug`), aparece o painel "Modo de teste" (`ui/DebugPanel.svelte`), e o jogo fica acessível como `window.__game` para os testes de navegador. Não faz parte do jogo: tem visual próprio, neutro, igual em todas as eras.

| Seção | O que faz |
|---|---|
| Agora | a era, a produção, o saldo, se a saída está pronta e o tempo jogado |
| Ir para a era | pula para qualquer era, nos dois sentidos. As peças das eras anteriores que faltarem são calculadas a partir do fim de cada uma, então os bônus parecem os de uma partida de verdade |
| Momento desta era | **Começo** (tudo no 0, à mão, saldo zerado), **Meio** e **Pronto para sair**. Antes, zera as peças e os marcadores da era (todo marcador começa com o id dela, como `cpu.complete`), então as telas de fim aparecem de novo |
| Saldo | +1 min ou +1 h de produção (à mão: 1 min de cliques a 4 por segundo), ×10 +1 k, zerar |
| Tempo | velocidade ×1, ×10 ou ×100, e "fora 10 min" ou "fora 3 h", que credita o tempo fora e mostra o relatório (3 h passa do limite de 2 h) |
| Telas | abrir a Partida de novo; reduzir animações |
| Mundos | ir para qualquer mundo, pôr colônias nos outros, +100 patentes, trocar o dia pela noite e mudar os níveis do Laboratório (seção 30) |
| Peças desta era | cada peça, com o nível, −, + e máx, sem pagar. As ocultas aparecem marcadas |
| Jogo | salvar agora; novo jogo do zero (pede confirmação) |

**De onde vêm o meio e o fim.** Cada era tem um `debug.ts` com os níveis no meio e no fim de uma partida do simulador (`npm run sim`), registrado em `eras/debug-presets.ts`. É como um *fixture* de teste em Go ou Python: dados fixos, guardados junto do código. O `ui/debug.test.ts` confere, para **toda** era registrada, que esses níveis existem, que o começo é à mão, que o meio já produz e não terminou, e que o fim completa a era (e deixa a saída pronta, quando ela existe). Assim, uma era nova sem os presets, ou um rebalanceamento que quebre o fim, falha nos testes.

**As ações** ficam em `ui/debug.ts`, como funções puras sobre o estado (`applyEraMoment`, `setUpgradeLevel`, `fillEarlierPieces`…), testáveis sem navegador. Diferente de uma compra, mudar um nível no painel chama `updateProgress` na hora, então marcadores como o do memory wall aparecem sem recarregar a página.

**A velocidade** é um multiplicador no laço do jogo (`Game.timeScale`): cada segundo real vale 10 ou 100 segundos de jogo. Enquanto ela passa de ×1, o tempo que sobra no laço não vira "tempo fora", senão a própria aceleração geraria relatórios.

**Onde ele fica.** Numa tela grande, o painel aberto ganha uma coluna própria à esquerda, e o `Stage` encaixa o desenho no espaço que sobra (`reserveLeft`). Assim ele nunca cobre uma área de clique. A primeira versão ficava por cima do desenho e escondia a pá da Era 0; o teste da rota inteira acusou. Recolhido, vira uma aba pequena embaixo à esquerda. No celular, flutua no topo e sai da frente enquanto uma tela do jogo (ou o mercado em tela cheia) está aberta, senão cobriria o botão "Continuar". Aberto ou recolhido, ele lembra como estava.

## 11. As animações (etapa 3)

### Elas mostram a fórmula

O tempo de cada animação vem das estatísticas reais (`eras/cpu/motion.ts`, com testes):

| O que anima | De onde vem o ritmo |
|---|---|
| Cristal pulsando e onda quadrada | período = 1 / frequência real, limitado entre 0,12 s e 1,2 s. Nos primeiros níveis (1 Hz, 1,6 Hz, 2,6 Hz…) é a frequência de verdade. |
| Instruções atravessando o pipeline | de 4 s por instrução a 1 Hz até 0,9 s a partir de 1 MHz (escala logarítmica) |
| **Espera no IF** | parte do ciclo = 20% + 60% × (1 − eficiência da memória). Com a memória rápida, a espera é curta. No "memory wall", as instruções se acumulam no IF enquanto os pacotes vão e voltam da memória. |
| Instruções ao mesmo tempo | uma por etapa do pipeline. Com 1 etapa, uma instrução de cada vez, como num processador sem pipeline. |
| Superescalar | 2 por ciclo: duas linhas de instruções. 4 por ciclo: duas linhas, com as instruções andando em pares. |
| ULA acendendo | um brilho por instrução, sincronizado com o momento em que ela passa pela etapa EX |
| "+n" ao lado do contador | uma vez por segundo, com a produção daquele segundo |

### CSS ou Web Animations API?

- **CSS** (`@keyframes`) para o que só muda a duração: o cristal, a onda, as células do controle e os registradores. A duração entra por `style:animation-duration`.
- **Web Animations API** (`element.animate(...)`) para as instruções, os pacotes e a ULA. Os keyframes delas dependem da eficiência: a porcentagem em que a instrução sai do IF muda. No CSS, as porcentagens dos `@keyframes` não aceitam variáveis. Pela API, os keyframes são objetos comuns gerados em TypeScript e testados.
- `ui/loop-animation.ts` liga as duas coisas: é um **attachment** do Svelte (`{@attach ...}`), uma função que recebe o elemento quando ele entra na tela e devolve uma função de limpeza. Quando os parâmetros mudam (o jogador comprou algo), o Svelte cancela a animação antiga e cria a nova. Como todas são recriadas no mesmo momento, instruções, pacotes e ULA continuam sincronizados.

### Reduzir animações

A opção do jogo e o `prefers-reduced-motion` do sistema desligam as animações CSS (regra global no `Stage`) e impedem que as da Web Animations API sejam criadas. Os elementos que só existem em movimento (instruções, pacotes, "+n", piscadas) têm `opacity: 0` como padrão, então somem em vez de ficarem congelados no meio da tela.

## 12. O mercado (etapa 4)

- `ui/Market.svelte` é a aba vertical, a bolinha com o número de peças compráveis, o fundo escurecido e a gaveta de 420 px. `ui/MarketCard.svelte` é cada peça.
- O mercado é **genérico**: ele não sabe nada da CPU. Os textos de cada card vêm de `describeUpgrade`, e a moeda ("15 instruções", "2,5 kg de silício") vem de `currency`, os dois fornecidos por cada era no seu `EraModule`. Uma era nova traz os seus textos sem mexer no mercado.
- Os cards só são montados quando a gaveta abre e desmontados 600 ms depois de fechar. Assim eles entram um de cada vez (o "stagger") toda vez que o mercado abre.
- **Segurar para comprar:** ao segurar o botão, a primeira compra sai na hora e, depois de 350 ms, uma compra a cada 90 ms enquanto houver saldo. Mouse e toque compram no `pointerdown`; o `click` só é usado pelo teclado (`event.detail === 0`), senão cada clique compraria duas vezes.
- A tremida usa a Web Animations API (`card.animate(...)`), que pode ser repetida a cada clique sem truque de classe CSS. O carimbo "OK!" é montado por 1,1 s.
- Peças com muitos níveis (o Clock tem 45) mostram "nível 24 de 45" em vez de bolinhas.
- Acessibilidade: a gaveta é um `role="dialog"`. Ao abrir, o foco vai para o botão de fechar. `Esc` fecha e devolve o foco para a aba. Fechada, ela fica `inert`, então o teclado não entra nela.

## 13. Começo manual e fim da Fase 1 (etapa 5)

### O clique no cristal

- **"Tu é o clock":** enquanto não existe clock automático (`clockHz === 0`, antes do Oscilador), uma dica à mão aponta o cristal. Isso só acontece na 1ª partida: quando o prestígio (Tape-out) chegar, a nova partida já começa com o oscilador.
- **O clique continua valendo o jogo todo** (pedido do Eduardo, para o jogo ficar mais interativo). Cada clique dá `max(1, produção por segundo × 0,1)` instruções (`clickGain` em `core/engine.ts`; o 0,1 fica em `CLICK_PRODUCTION_SECONDS`). Clicando ~5 vezes por segundo, a produção sobe ~50%. Deixar o jogo sozinho continua sendo o ritmo base: o simulador não clica depois do oscilador, então as metas de tempo continuam valendo para quem só deixa rodar.
- Cada clique é um "pulso de clock" no desenho: o cristal brilha, um pacote vai até a memória e uma instrução atravessa o pipeline, e um "+n" à mão sobe do cristal.

### O gargalo que aponta a próxima fase

Cada `EraModule` pode ter um `teaser` da próxima era, usado enquanto ela ainda não foi construída:

- `isTeased(state)`: quando o card **"?"** aparece no mercado. Na Fase 1, é quando a eficiência da memória cai abaixo de 60% (marcador `cpu.cacheTeaser`).
- A tela **"Em breve: Cache"** aparece quando `isComplete(state)` vira verdade (eficiência abaixo de 40%, marcador `cpu.complete`). Ela mostra uma prévia da Fase 2 (os blocos de *rubylith* e a régua "1 cm → 1 mm"), que a própria fase fornece em `Preview`.
- A mesma tela aparece **de novo quando todas as peças são compradas** (pedido do Eduardo), com o rótulo "Todas as peças compradas". O núcleo liga o marcador `cpu.allBought` quando toda peça que não é `endless` chega ao máximo. O Clock é `endless`: os últimos dos 45 níveis custariam dias de produção. Se os dois momentos coincidem, a tela aparece uma vez só.
- Ao fechar, o jogo liga `cpu.comingSoonSeen` (ou `cpu.allBoughtSeen`) e aquela tela não volta. O jogo continua rodando normalmente.

Quando a próxima era existir, o `teaser` dá lugar à transição de verdade (seção 16).

> **Na v1.0,** toda era tem uma saída (a da última é a Partida, seção 30), então a tela "Em breve", o `allBought` e o `endless` saíram do código. O card "?" continua como aviso.

## 14. Save, tempo fora, Ajustes e janelinha (etapa 6)

### Quando o jogo salva

- A cada 10 s, quando a aba fica escondida (`visibilitychange`), quando a página fecha (`pagehide`) e logo depois de ações importantes (importar, apagar, mudar um ajuste, fechar uma tela de fim de fase).
- O save fica no `localStorage`, na chave `idle-pipeline:save`. Se ele estiver estragado ou for de uma versão mais nova, **não é sobrescrito**: o jogo copia o texto para `idle-pipeline:save:backup-<data>` e começa do zero.

### Tempo fora

Tempo fora é qualquer período em que o jogo não estava rodando:

| Situação | O que acontece |
|---|---|
| Jogo fechado | Ao abrir, `agora − savedAt` é creditado. |
| Aba escondida | O jogo **pausa** e, ao voltar, credita o tempo escondido. Assim o limite de 2 h vale do mesmo jeito para aba fechada e escondida. |
| Janelinha flutuante aberta | **Não pausa**: tu continuas vendo o jogo, então ele roda de verdade. |
| Computador dormiu com a aba aberta | O loop recebe um salto de tempo enorme; o que passa de 600 passos vira tempo fora (`overflowSeconds`). |

Sempre com produção cheia e com o limite de `stats.offlineCapSeconds`: 2 h por padrão. O limite é um valor da fórmula como a frequência e o IPC, e não uma constante, porque o **No-break** do Laboratório (seção 30) aumenta esse valor, e o relatório já mostra o limite que valia. Se passou de 1 minuto e rendeu alguma coisa, sai o **relatório impresso** (`ui/OfflineReport.svelte`): papel contínuo com os furinhos, saindo da impressora em passos (`steps()` no CSS) e linha por linha. Várias ausências antes de fechar o relatório se somam.

A lógica fica na classe `Game` (`ui/game.svelte.ts`), que recebe o armazenamento e o relógio por parâmetro. Assim os testes (`ui/game.test.ts`) usam um armazenamento falso em memória e datas fixas, sem navegador.

### Telas por cima do jogo

O relatório, os Ajustes e o mapa dos mundos usam `ui/Overlay.svelte`: fundo escurecido, conteúdo centralizado **no tamanho real** (não escala com o desenho, então funciona igual num celular), `Esc` para fechar e foco no primeiro botão. Enquanto uma delas está aberta, o resto do jogo fica `inert` (o teclado não sai do diálogo).

### Ajustes

`ui/Settings.svelte`: reduzir animações (salvo no save), o **datasheet** (`ui/Datasheet.svelte`, a fórmula com os valores de agora), exportar/importar (texto base64) e apagar o progresso com confirmação.

### Janelinha

`ui/MiniWindow.svelte` é o layout do `janelinha.dc.html`, **fluido** (se ajusta à largura), usado de três jeitos:

| Modo | Quando | Botão de baixo |
|---|---|---|
| `pip` | botão Janelinha num navegador com **Document Picture-in-Picture** (Chrome, Edge) | "Abrir o jogo" fecha a janelinha |
| `inline` | botão Janelinha sem essa API (Firefox, Safari) | "Abrir o jogo" volta ao desenho grande |
| `compact` | tela com menos de 700 px (celular) | "Mercado" abre o mercado em tela cheia; Ajustes no topo |

O desenho pequeno é de cada era (`MiniView` no `EraModule`; no Processador, `MiniCpu.svelte`). Clicar nele é clicar no cristal do clock.

**Como a janela flutuante funciona** (`ui/pip.ts`): `documentPictureInPicture.requestWindow()` abre uma janela vazia que fica por cima das outras. O jogo copia os estilos (e com eles as fontes) para ela e monta o `MiniWindow` lá dentro com `mount()` do Svelte. Os dois documentos rodam no mesmo JavaScript e compartilham o **mesmo objeto `Game`**, então clicar na janelinha muda o contador da aba principal na hora. Enquanto ela está aberta, o loop roda pelos timers da janelinha, que o navegador não desacelera (os da aba escondida ele desacelera).

## 15. Qualidade (etapa 7)

### Três camadas de teste

| Camada | Ferramenta | O que cobre | Quando roda |
|---|---|---|---|
| Unidade | Vitest (`npm test`) | núcleo puro: fórmula e memory wall, custos, compras, flags, offline e limite, save e migrações, formatação, tempos das animações, e a classe `Game` com armazenamento falso | a cada push (CI) |
| Ritmo | simulador (`npm run sim` e `src/sim/pacing.test.ts`) | as metas de ritmo de cada era continuam batendo | a cada push (CI) |
| Ponta a ponta | Playwright (`npm run e2e`) | o jogo de verdade no Chromium: abertura, mercado (compra, tremida, segurar), save ao recarregar, relatório depois de 3 h, fim da fase, Ajustes, janelinha flutuante e celular | a cada push (CI), antes do deploy |

Os testes de ponta a ponta usam `addInitScript` para escrever um save **antes** do jogo carregar (por exemplo, um save de 3 h atrás). Não dá para alterar o save e recarregar, porque o jogo salva ao fechar a página e sobrescreveria o teste.

### Acessibilidade

- Auditoria com o [axe-core](https://github.com/dequelabs/axe-core) na tela principal, mercado, Ajustes, relatório e celular: **nenhuma violação** (inclui contraste de cores).
- **Área de toque ≥ 44 px mesmo com o desenho encolhido:** quando a folha de 1280×800 é escalada para menos de 1, um `::after` invisível em cada botão aumenta a área clicável exatamente o que foi perdido (`--hit-pad` no `Stage`).
- O texto visível dos botões faz parte do nome lido pelo leitor de tela ("máx.: Clock já está no máximo"), para quem usa comando de voz.
- Regiões (`<main>`), diálogos com `aria-modal`, foco gerenciado, `Esc` em tudo que abre e "reduzir animações" (ou o `prefers-reduced-motion` do sistema).

### Versão

A versão do `package.json` entra no código na hora do build (`define: { __APP_VERSION__ }` no `vite.config.ts`) e aparece no rodapé dos Ajustes.

## 16. Eras (v0.2)

A [rota nova](design/ROTA.md) transformou o jogo numa sequência de eras: cada uma é um jogo idle próprio, e a peça que ela constrói vira entrada da seguinte.

### O estado

| Campo | O que é |
|---|---|
| `era` | o id da era sendo jogada (`"cpu"`). Vazio ou desconhecido = a primeira era da rota |
| `balance` / `eraTotal` | a moeda da era atual (instruções, gramas de silício…) e quanto ela já produziu. Voltam a zero a cada era |
| `levels` / `flags` | como antes, com o prefixo da era nos ids. Os níveis das eras terminadas **ficam** (o desenho delas pode aparecer pequeno nas próximas) |
| `results` | as **peças congeladas** das eras terminadas: `{ materia: { nines: 9, waferMm: 300 } }` |

### Só a era atual joga

`computeStats(state, eras)` chama o `computeStats` **da era atual**, passando `state.results`. A produção, o mercado, o clique e o offline são todos da era atual. As eras terminadas só existem através das suas peças, que a era seguinte lê na própria fórmula. Por exemplo, a fórmula da CPU recebe o wafer da Matéria-prima.

### A transição

`canAdvance` verifica se o gargalo da era foi atingido **e** se a próxima era já foi construída. `advanceEra` faz quatro coisas, nesta ordem:
1. congela a peça da era atual em `results`;
2. muda para a próxima era;
3. zera a moeda;
4. recalcula o progresso.

É só de ida, como uma máquina de estados que nunca volta. A interface só oferece a transição quando `canAdvance` deixa.

### A primeira migração de verdade

O save passou para a **versão 2**. `MIGRATIONS[1]` transforma um save da v0.1 assim:
- `instructions` vira `balance` e `runTotal` vira `eraTotal`;
- `era` passa a ser `"cpu"`;
- a peça da Matéria-prima (que não existia) entra como o wafer mínimo, que vale ×1.

É o equivalente a um `ALTER TABLE` seguido de um `UPDATE` num banco de dados: o formato muda, e os dados antigos são convertidos uma única vez, no carregamento. Os testes cobrem isso com um save v0.1 de verdade (`save.test.ts`), e os testes de ponta a ponta também, porque eles começam de saves no formato da v0.1.

### Uma lição desta etapa

No save, a cópia das peças congeladas usava `structuredClone`. Nos testes de unidade passava, e no navegador **falhava em silêncio**: lá o estado é um *proxy* reativo do Svelte, que o `structuredClone` não sabe copiar. Os testes de unidade não pegam isso porque, no Node, o Svelte compila sem proxies. Quem pegou foram os testes de ponta a ponta, no navegador de verdade. A cópia agora é feita à mão, e falhas de save aparecem no console.

## 17. Era 0: a linha de produção (v0.2, etapa 2)

As regras ficam em `eras/materia/` (`balance.ts`, `stats.ts`, `logic.ts`), com testes em `logic.test.ts`.

### A fórmula

```
produção     = capacidade da estação mais lenta × aproveitamento
aproveitamento = (1 − sucata) × borda aproveitada do wafer
```

- **5 estações em linha:** extração → forno a arco → purificação → cristal → fatiamento. A capacidade de cada uma é medida em gramas de silício por segundo. **A linha anda no ritmo da mais lenta** (o gargalo, `stats.bottleneck`), o mesmo princípio do pipeline do processador, só que numa fábrica. Melhorar uma estação que não é o gargalo não muda nada; melhorar o gargalo faz o gargalo pular para outra estação.
- **Pureza** (de 2 a 11 "noves"; 9 para seguir): cada nove multiplica a sucata por 0,75, aproveitando mais silício. Mas também multiplica a capacidade da purificação por 0,82, porque o silício precisa de mais passagens. Comprar pureza pode transformar a purificação no novo gargalo. É a decisão central da era.
- **Diâmetro do wafer** (100 → 450 mm; 300 para seguir): wafers maiores desperdiçam menos borda e rendem mais silício por corte da serra (capacidade do fatiamento × diâmetro ÷ 100). Cada diâmetro precisa de um nível mínimo do cristal, porque um lingote maior pede um puxador maior.
- **Começo à mão:** antes da **Esteira** (a primeira compra, como o Oscilador), a linha não anda, e cada clique ("tu és a pá") dá 1 g.
- **Transição:** com 9 noves e 300 mm, o "Primeiro wafer" fica liberado, e a peça congelada é `{ nines, waferMm }`.

A massa aparece como no mercado de verdade: `formatMass` mostra g, kg e, daí em diante, toneladas com prefixo (t, kt, Mt…).

### O simulador agora joga qualquer era

`sim/pacing.ts` ficou genérico, e `sim/eras.ts` diz como jogar cada era (`EraSimSetup`): as metas de tempo, quando a era acabou, a coluna de detalhe e mais duas coisas que a Era 0 precisou:

1. **Peças-meta** (`goalUpgrades`). A pureza e o diâmetro são requisitos, mas nem sempre aumentam a produção na hora (a pureza pode até diminuir). Então o simulador persegue essas peças como um jogador faria: se uma delas fica acessível antes do alvo guloso, ele compra a peça-meta primeiro.
2. **Pontuação suave** (`score`). Quando duas estações empatam como gargalo, melhorar só uma não muda a produção, e o simulador guloso travava vendo "ganho zero" em tudo. A pontuação da Era 0 usa um **mínimo suave**: a média potência com expoente −8 das capacidades, `(média de c⁻⁸)^(−1/8)`. Ela fica colada no mínimo de verdade, mas sobe um pouco quando qualquer estação empatada melhora. É o mesmo truque de trocar `min` por uma versão "diferenciável", comum em otimização.

`npm run sim` roda todas as eras; `npm run sim -- materia` roda uma só.

### Balanceamento

Como na v0.1, rodei uma busca aleatória com refinamento (~12 000 combinações) e arredondei os valores. A busca mexeu em 11 parâmetros: o crescimento da capacidade e dos custos das estações, a escala e a razão dos custos entre elas, a razão das capacidades iniciais, o custo e o crescimento da pureza e do diâmetro, a lentidão da purificação por nove e o nível de cristal que cada diâmetro pede.

| | Valor final |
|---|---|
| Capacidade das estações | 1 / 1,3 / 1,6 / 2,1 / 2,6 g/s, cada nível ×2 |
| Custo das estações | 1,2 / 2,4 / 4,8 / 9,6 / 19,2 g, cada nível ×2,4 |
| Pureza | 180 g, ×2,6 por nove; purificação ×0,82 por nove |
| Diâmetro | 50 g, ×10,5 por nível; cristal nível 2 / 3 / 6 / 11 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (a Esteira, com 10 cliques) |
| nenhuma espera > 90 s | **74 s** no máximo |
| era em 15–20 min | **17,6 min**, 61 compras |

O ritmo: esperas de 4 a 30 s na maior parte da era, com o gargalo passando de estação em estação. A pureza sobe aos poucos, e cada nove derruba a produção um pouco (por exemplo, de 149 para 130 g/s), até a próxima melhoria da purificação dar um salto.

## 18. A tela da Era 0 (v0.2, etapas 3 a 5)

O visual segue o [painel do Ato I](design/referencias/estetica-ato-1.png): o **caderno de campo de um geólogo**, papel kraft e carvão.

### Desenho

- `materia/layout.ts` guarda **todas as posições** da página (as molduras das estações, a esteira, a lupa, a área do clique). O desenho e a área de clique usam os mesmos números, então não dá para eles se desencontrarem. É a mesma ideia de uma constante compartilhada entre dois pacotes em Go, em vez de dois números mágicos iguais.
- As cinco estações ficam em fila sobre a esteira, cada uma com a capacidade embaixo. O **gargalo** é circulado à mão, com "← gargalo" ao lado, e a marca muda de lugar quando o gargalo muda. Embaixo da esteira, o que sai de cada estação (areia, silício bruto, polissilício, lingote, wafers) e a nota "a linha anda no ritmo da etapa mais lenta".
- **Carvão** é o mesmo truque do lápis da Era 2 (`feTurbulence` + `feDisplacementMap`), com mais grão e um traço mais tremido.
- O traço que se desenha usa `pathLength="1"` em **cada** linha. Antes, a animação usava um tamanho fixo (600) e as molduras, que têm 760 de perímetro, ficavam com um canto faltando. Com `pathLength="1"`, todo traço mede 1 para o navegador, seja qual for o tamanho real. As linhas tracejadas (peças não compradas) ficam **sem** `pathLength`, porque o tracejado "5 5" seria medido em frações do traço e viraria um traço só.

### Animação (`materia/motion.ts`)

Como na Era 2, a animação conta a verdade da fórmula, e as funções são puras e testadas:

- **A esteira anda no ritmo da linha:** o tempo para atravessá-la cai de 10 s (1 g/s) para 3 s (10 kg/s), em escala logarítmica.
- **O material muda no caminho:** areia até o forno, silício bruto até a purificação, polissilício depois. As cores mudam por keyframes da própria Web Animations API (`fill`).
- **Material empilha na frente do gargalo:** o tamanho do monte depende de quanto as estações antes dele são mais rápidas (3 grãos por dobra de sobra, no máximo 12). Num empate, não há monte.
- O arco do forno tremula, as barras do reator brilham (a ~1100 °C), o lingote é puxado do banho e os fios da serra correm. Cada clique sacode a pá e joga areia na esteira.
- Com "reduzir animações" (ou a preferência do sistema), nada se mexe.

### A moeda de cada era

Mercado, contador, "+n", clique, relatório offline e janelinha pedem os textos à era atual (`CurrencyTexts`): `amount`, `perSecond`, `short` ("550 g", "1,10 k"), `costAria` e `produced` ("silício produzido"). Nenhum componente sabe se está mostrando instruções ou gramas. É uma interface no sentido de Go: o componente depende do comportamento, não do tipo concreto.

### Um defeito antigo que apareceu

Testando a Era 0, o `Esc` parou de fechar os Ajustes depois de abrir o datasheet. O defeito era da v0.1: trocar de tela dentro dos Ajustes **remove o botão que tinha o foco**, o foco cai no `<body>` e o `keydown` do diálogo nunca recebe a tecla. Duas correções: o `Overlay` escuta o `Esc` na janela toda (`<svelte:window>`) e os Ajustes levam o foco para o botão da tela nova. Um teste de ponta a ponta cobre isso agora.

## 19. A transição: o Primeiro wafer (v0.2, etapa 6)

### A peça congelada e o bônus (`eras/pieces.ts`)

O wafer sai da Era 0 como `{ nines, waferMm }` e vale, no Processador:

```
bônus = 1,25 ^ (noves − 9) × (diâmetro ÷ 300)²
```

Cada nove além do mínimo vale ×1,25. O diâmetro entra ao quadrado porque o que conta é a **área**: mais área, mais chips por wafer. Com o mínimo (9 noves, 300 mm) o bônus é ×1, e o ritmo da Era 2 fica exatamente o que o simulador ajustou. Quem fica mais tempo na Era 0 chega mais forte: 11 noves e 450 mm dão ×3,5.

As regras do wafer ficam em `pieces.ts`, fora das duas eras. Assim a CPU não importa as regras da Matéria-prima, só o que um wafer vale. Se a peça não existe (um teste que começa no Processador), ela conta como a mínima. É como uma chave estrangeira com valor padrão num banco de dados. O datasheet do Processador mostra o bônus numa linha própria.

### A interface

- `EraLogic.transition` (regras: quando está pronto e o que congela) e `EraModule.transitionView` (textos, desenho do wafer, nome da era) ficam separados, como as duas metades de toda era. Os nomes são diferentes de propósito: um `EraModule` é um `EraLogic` com mais campos, e o TypeScript não deixa um campo com o mesmo nome ter dois tipos.
- Quando a transição está pronta, a aba do mercado mostra **"!"** e o mercado ganha um card no topo, "Primeiro wafer", com o botão **pronto!**.
- A tela mostra o que tu levas (o wafer, a pureza e o bônus no Processador). O foco começa em **"Ainda não"**, e `Esc` e o fundo também querem dizer "ainda não", porque seguir é só de ida.
- Ao seguir, o **caderno se fecha**: a capa kraft gira por cima da página (`rotateY` com perspectiva), a etiqueta diz "Matéria-prima · Era 0 completa" e a era muda **por baixo da capa** (aos 560 ms), antes de ela sumir. Quando a capa some, o Processador já está se desenhando a lápis. Com "reduzir animações", a era muda na hora.

### Testes

- `pieces.test.ts`: o wafer mínimo vale ×1, os noves e a área multiplicam, e a produção da CPU sobe junto.
- `game.test.ts`: um jogo novo começa na Era 0, à mão; com o wafer pronto, `advance()` leva ao Processador, zera a moeda, guarda o wafer e salva na hora.
- Ponta a ponta: do mercado à tela, "ainda não", e de novo até o Processador, conferindo o save.

## 20. Era 1: fotolitografia (v0.3)

As regras ficam em `eras/transistor/` (`balance.ts`, `stats.ts`, `logic.ts`), com testes em `logic.test.ts`. A tela vem na etapa 2.

### A fórmula

```
produção   = exposições/s × cópias por exposição × transistores do circuito × rendimento
rendimento = e^(−defeitos por transistor × transistores do circuito)
```

- **A máscara** carrega o circuito que cada exposição grava. São 9, cada uma feita das anteriores ("tudo sai da NAND"): transistor (1), NOT (2), NAND (4), XOR (16 = 4 NANDs), meio somador (20), flip-flop (24), somador completo (36 = 9 NANDs), somador de 4 bits (144) e ULA de 4 bits (300, como a 74181 de 1970).
- **O rendimento** vem do modelo de Poisson, o mesmo das fábricas de verdade: um circuito só funciona se **todos** os transistores dele saírem bons. Por isso o que conta é `transistores × e^(−p × transistores)`, que tem um máximo em `1/p` transistores. Com 1 defeito a cada 20 transistores (`p = 0,05`), a melhor máscara é o meio somador, e uma ULA quase nunca sai inteira.
- **O stepper usa sozinho a máscara que mais rende** entre as compradas (`bestMask`). Comprar uma máscara grande cedo demais não estraga nada, só não ajuda até a sala ficar mais limpa. É como um `max()` sobre as opções em vez de "a última comprada".
- **A sala limpa** segue as classes da norma americana FED-STD-209 (de 100 000 a 1 partícula por pé cúbico). Cada classe divide os defeitos por 2, e é ela que libera as máscaras maiores.
- **A lente** é a Lei de Moore: 10 → 8 → 6 → 3 → 1,5 → 1 → 0,8 µm, com os anos reais (1971 a 1989). Transistores menores cabem mais vezes no mesmo campo: cópias × (10 ÷ tamanho)².
- **A lâmpada UV** dá as exposições por segundo. É a peça "sem fim" da era, como o Clock.
- **Começo à mão:** antes do **Obturador automático**, cada clique ("tu és o interruptor") acende a luz e grava 1 transistor.

### O wafer da Era 0 entra aqui

A peça congelada da Era 0 (`eras/pieces.ts`) agora vale onde faz sentido físico. Cada nove de pureza acima de 9 multiplica os defeitos por 0,8, e o diâmetro multiplica as cópias pela área, ×(diâmetro ÷ 300)². Com o wafer mínimo, ou sem wafer, nada muda. Um wafer de 11 noves deixa a ULA passar de 50% de rendimento uma classe de sala limpa antes, e há um teste que confere isso.

### A transição: "Circuito integrado"

Fica pronta com a ULA de 4 bits funcionando em pelo menos 50% dos chips, num processo de 3 µm ou menor (o do 8086, de 1978). A peça congelada é o tamanho do processo, `{ featureUm }`.

**No Processador (etapa 4):** `pieceBonus` em `pieces.ts` decide o que multiplica a produção da CPU:
- com a peça da Era 1, **×1,25 por lente além de 3 µm** (1,5 µm vale ×1,25; 0,8 µm vale ×1,95);
- sem ela, mas com o wafer, o bônus antigo do wafer. É o caso dos saves que chegaram ao Processador antes de a Era 1 existir: ninguém perde o que tinha;
- sem nenhuma das duas, ×1.

O datasheet do Processador mostra de onde vem o bônus ("bônus do processo (Era 1)" ou "bônus do wafer (Era 0)"). Os ids das eras foram para `eras/ids.ts`: assim o `pieces.ts` pode citar a Era 1 sem importar as regras dela, que por sua vez importam o `pieces.ts`. Seria um import circular, como dois pacotes Go que se importam e não compilam.

**A tela:** a mesma da Era 0, com o desenho do chip da ULA (`ChipPreview.svelte`, a fiação mais fina num processo menor), o processo, o rendimento da ULA e o bônus no Processador. A capa que se fecha diz "sala amarela", e cada era tem a sua (`coverLabel`).

### Balanceamento

Busca aleatória com refinamento, como nas outras eras, e depois uma grade de valores redondos em volta do melhor resultado. A grade foi necessária porque arredondar o resultado direto mudava demais o fim da era: de 17,5 para 13,9 min. O simulador persegue o requisito como um jogador: a lente até 3 µm, a próxima máscara quando ela compensa e a sala limpa quando não compensa.

| | Valor final |
|---|---|
| Lâmpada | 1 exposição/s, ×1,75 por nível; custo 20, ×2,2 |
| Máscara | custo 9, ×17,5 por nível |
| Sala limpa | custo 20 k, ×150 por classe; defeitos de 0,05 a 0,0015 por transistor |
| Lente | custo 150 k, ×300 por nível |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Obturador, com 10 cliques) |
| nenhuma espera > 90 s | **70 s** no máximo |
| era em 15–20 min | **17,5 min**, 53 compras |

O ritmo: NOT, NAND e XOR nos primeiros 2,5 min; cada classe de sala limpa libera a próxima máscara; a ULA chega aos 15 min. Cada lente é o salto grande (×4 de 6 para 3 µm), seguido de uma sequência rápida de lâmpadas que ficaram baratas.

### A tela (etapa 2)

A sala amarela tem quatro partes, com as posições em `transistor/layout.ts`:

- **O stepper**, à esquerda: o interruptor e a lâmpada UV (a área do clique), o obturador (tracejado até ser comprado), a máscara com o desenho do circuito, a luz violeta atravessando a lente e o wafer no estágio. Em volta, poeira no ar, que diminui a cada classe de sala limpa.
- **O wafer visto de cima**, no centro, com uma grade de chips que fica mais fina a cada lente (a Lei de Moore à vista). Os chips com defeito ganham um ✕, na proporção exata do rendimento. A escolha de quais chips falham usa um número pseudoaleatório fixo por chip (`noise(i)`), para os ✕ não pularem de lugar a cada tick. Antes do Obturador, cada transistor feito à mão grava um chip.
- **A máscara em uso**, à direita, desenhada como as portas NAND de que ela é feita (`MaskSchematic.svelte`): o símbolo do transistor, NOT, NAND, depois 4, 5, 6 e 9 NANDs, quatro somadores em fila e a ULA.
- **A gaveta de máscaras**, embaixo: cada máscara comprada com o rendimento dela agora e a próxima tracejada. A que está em uso tem a borda grossa. É aqui que dá para ver por que o stepper escolhe a máscara que escolhe.

O card de uma máscara no mercado avisa quando ela ainda não compensa ("→ Somador de 4 bits: limpa a sala antes"), usando a mesma conta do `bestMask`.

### Animação (etapa 3, `transistor/motion.ts`)

- **A luz pisca no ritmo real da lâmpada** enquanto dá para ver (1 exposição/s, 1,75/s…), com o limite de 0,3 s entre flashes. A lâmpada, os dois cones de luz e o campo no wafer piscam juntos, porque as animações criadas no mesmo update começam no mesmo instante.
- **O stepper anda pelo wafer em serpentina**, como os de verdade: uma linha da esquerda para a direita, a seguinte da direita para a esquerda (`stepperPath`). Cada flash expõe um **campo** de chips, e o lado do campo é ~√(cópias por exposição), de 1 a 4. Com a lente de 3 µm (11 cópias), o campo cobre 3 × 3 chips. A animação é uma lista de posições com `easing: steps(1, end)`, que faz o campo **pular** de uma posição para a outra em vez de deslizar.
- A poeira flutua, cada partícula com o seu tempo, e o clique vira a alavanca do interruptor e acende a luz uma vez.
- **Por que as animações não reiniciam a cada tick:** o `game.stats` só é recalculado quando muda algo que o `computeStats` lê (os níveis e as peças), e não a cada tick, porque o saldo não entra na fórmula. Como o Svelte rastreia exatamente o que cada `$derived` lê, os quadros-chave ficam os mesmos objetos entre compras, e as animações seguem sem recomeçar. Lembra um índice num banco de dados: só o que depende da coluna alterada é recalculado.

Com a Era 1 registrada entre a Era 0 e o Processador, o "Primeiro wafer" passou a levar ao Transistor. A tela da transição mostra o efeito do wafer na sala amarela ("defeitos ×0,8, cópias ×1"), calculado por `waferInFab` em `pieces.ts`.

## 21. O Tape-out e a Era 3, Memória (v0.4)

### O Tape-out (`cpu/logic.ts`)

O Processador ganhou uma saída de verdade. Ela fica pronta no **memory wall**, quando a eficiência da memória cai abaixo de 40% (o marcador `cpu.complete`, o mesmo que antes abria "Em breve: Cache"). A peça congelada é o processador como ele está: `{ clockHz, ipc, widthBits, extraClockLevels }`.

`extraClockLevels` conta os níveis de clock comprados **depois** do wall. Para saber onde o wall começa para *este* processador (com os registradores e o pipeline dele), `wallClockLevel` refaz a conta da eficiência para cada nível de clock, do 0 para cima, e para no primeiro abaixo de 40%. É uma busca linear simples, como um `for` em Go sobre os níveis.

### A fórmula da Era 3 (`memoria/`)

```
produção     = canais × bytes por palavra × clock ÷ tempo médio de acesso (ciclos)
tempo médio  = L1 + erros do L1 × (L2 + erros do L2 × (L3 + erros do L3 × RAM))
```

É o **tempo médio de acesso** (AMAT) dos livros de arquitetura. Cada nível soma a latência dele para os acessos que chegam até ele (`share` nas estatísticas). A soma das fatias é o tempo médio, e a maior fatia é onde o tempo vai (`bottleneck`).

- **Os caches** respondem em ciclos (L1: 1, L2: 4, L3: 12), então ficam mais rápidos com o **Clock da memória**, a peça sem fim.
- **A RAM não acompanha:** a latência dela em ciclos cresce com o clock, mas mais devagar (clock^0,25). Na vida real a DRAM melhorou uns 7% por ano, e as CPUs uns 50%. Quanto mais clock, maior a fatia da RAM. É o memory wall de novo, e desta vez o jogador tem as ferramentas para derrubá-lo.
- **Os erros seguem a regra da raiz quadrada:** um cache 4 vezes maior erra a metade. Os erros do L1 se dividem nos **"3 Cs"**: de capacidade (caem com o tamanho), de conflito (caem com a associatividade, pela metade a cada dobra de vias) e frios (caem com o prefetcher).
- **Canais** atendem pedidos ao mesmo tempo (×2, ×4), e a palavra tem a largura do processador do Tape-out (64 bits = 8 bytes). Cada clique à mão ("tu és o barramento") leva uma palavra inteira: o `clickBase` da era, uma novidade do núcleo para eras em que um clique não vale 1.
- **O processador do Tape-out** vale ×1,25 por nível de clock comprado depois do wall (`tapeoutInMemory` em `pieces.ts`), como os noves do wafer e as lentes.

**É diferente das outras eras:** na Era 0 só a estação mais lenta importa (um mínimo); na Era 1 há um tamanho ótimo de circuito; aqui o tempo é uma **soma**, então toda melhoria ajuda, mas a fatia maior ajuda muito mais. E comprar clock piora o tempo médio, mesmo aumentando a produção: a tensão da era.

**Fim (v0.4):** com o L3 construído e o tempo médio até 1,5 ciclo, a hierarquia esconde a RAM. Aparecem o card "?" e "Em breve: Computador". A transição "Primeiro boot" fica para a v0.5.

### A tela (etapa 2)

A mesa de luz com o filme *rubylith*, com as posições em `memoria/layout.ts`:

- **A tua CPU, embaixo:** o processador da Era 2 desenhado em cinza, como se estivesse embaixo do filme, com a frequência e a largura da peça do Tape-out.
- **A hierarquia recortada em vermelho,** da CPU para a direita, cada bloco maior que o anterior: L1, L2, L3 e RAM. Um cache ainda não construído é um contorno tracejado, e o próximo a construir tem a nota "↑ cortar aqui". Cada bloco mostra o tamanho, a latência e quanto erra. O barramento tem uma linha por canal.
- **Onde vai o tempo:** embaixo, a barra do tempo médio dividida por nível (as fatias de `share`), com a maior circulada. Embaixo dela, os "3 Cs" do L1.
- **A lupa:** o L1 de perto, com os conjuntos em linhas e as vias em colunas. Mais vias, mais colunas.
- **O clique** é na RAM ("tu és o barramento: ↑ leva cada palavra até a CPU").

### Animação (etapa 3, `memoria/motion.ts`)

- **As palavras andam no barramento até o nível que as tem e voltam.** Para onde cada uma vai segue as taxas de erro reais (`wordDestinations`): com 10 palavras e um L1 que acerta 70%, 7 voltam no L1. A palavra *i* vai para o nível em que a parte dos acessos atendidos até ali passa de (i + 0,5) ÷ 10. São os quantis da distribuição, como um histograma desenhado com 10 pontos. Com uma hierarquia boa, todas as 10 voltam no L1, e a RAM fica parada.
- Cada viagem espera no nível o tempo da latência dele (mais na RAM), e o barramento fica mais rápido com o clock da memória.
- **Um cache novo é cortado no filme:** a faca contorna o bloco, o vermelho aparece no corte e a ponta se levanta. O bloco é criado quando o cache passa a existir (`{#if built}`), então a animação toca só nessa hora, e também ao abrir o jogo.
- O clique leva uma palavra da RAM até a CPU num arco, como uma coisa carregada à mão.

Os cards dos caches, da associatividade e do prefetcher dizem qual seria o tempo médio depois da compra ("8 → 16 KB, médio 3,74"). O card recalcula a era com um nível a mais da peça, a mesma conta que o simulador usa para escolher.

### As telas de saída (etapa 4)

- **O Tape-out:** quando o Processador chega ao memory wall, a aba do mercado mostra "!" e o card "Tape-out · pronto!" aparece no lugar do "?". A tela mostra o processador congelado ("processador de 5,44 MHz, IPC 3,3, 64 bits"), quantos níveis de clock foram comprados depois do wall e o que isso vale na Era 3 ("palavra de 8 bytes, produção ×1,56"). Para mostrar isso, a tela precisa do estado, e não só dos números: por isso `piece` e `bonus` da `transitionView` passaram a receber `(stats, state)`. A capa que se fecha é o "papel milimetrado".
- **Regras novas no App:** o card "?" some quando a saída da era fica pronta, e a tela "Em breve" só aparece para uma era **sem** saída (sem `transitionView`). Assim o Processador nunca mais mostra "Em breve: Cache", mas mostra o aviso aos 60%.
- **O fim da Era 3 (v0.4):** o "?" aparece quando o L3 é cortado ("a memória é rápida, mas esquece tudo quando desliga…"), e a tela "Em breve: Computador" aparece quando a hierarquia esconde a RAM, com um disco e um botão de ligar desenhados na mesa de luz.
- Os marcadores de progresso (como o memory wall) são gravados ao carregar o jogo e a cada compra, que é quando os níveis mudam de verdade. Um teste que muda os níveis direto pelo `?debug` precisa salvar e recarregar a página para o marcador ser gravado.

### Balanceamento

A física (latências e taxas de erro) foi ajustada à mão para o requisito ser alcançável com uma hierarquia boa num clock de MHz. Com tudo no máximo, o tempo médio fica perto de 1,24 ciclo mais a fatia da RAM. Os custos saíram da busca aleatória com refinamento, com algumas exigências de formato: o L1 no primeiro minuto, a associatividade antes da metade da era, o prefetcher antes de 70%, o L3 na segunda metade, os caches mais longe custando mais. Depois veio uma grade de valores redondos, como na Era 1.

| | Valor final |
|---|---|
| Clock da memória | 1 Hz, ×2,2 por nível; custo 35, ×2,55 |
| L1 / L2 / L3 | custo 40 / 120 k / 4 M; ×12 / ×13 / ×12,5 por nível |
| Associatividade | 200 k, ×130 |
| Prefetcher | 30 M, ×16 |
| Canais | 1,5 k, ×1.500 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Controlador, com 10 palavras à mão) |
| nenhuma espera > 90 s | **52 s** no máximo |
| era em 15–20 min | **17,5 min**, 46 compras |

O ritmo: o gargalo começa na RAM, o L1 chega aos 30 s, o L2 aos 5 min, a associatividade aos 7, o L3 e o prefetcher entre 10 e 12 min. O tempo médio sobe a cada compra de clock e desce a cada cache. No fim, a maior fatia é o próprio L1: a hierarquia escondeu a RAM.

## 22. O Primeiro boot e a Era 4, Computador (v0.5)

### O Primeiro boot (`memoria/logic.ts`)

A Memória ganhou uma saída. Ela fica pronta quando a hierarquia esconde a RAM (o marcador `memoria.complete`: L3 construído e tempo médio até 1,5 ciclo), o mesmo momento em que antes aparecia "Em breve: Computador". A peça congelada é o tempo médio de acesso, `{ averageCycles }`. Na Era 4, ela multiplica a velocidade por (1,5 ÷ tempo médio)², nunca menos que ×1 (`bootBonus` em `pieces.ts`). Com 1,25 ciclo, o bônus é ×1,44.

### A fórmula da Era 4 (`computador/`)

```
produção    = velocidade × valor dos programas × utilização da CPU
utilização  = 1 − pⁿ
```

É a fórmula da multiprogramação dos livros de sistemas operacionais. `p` é a parte do tempo em que um programa espera o disco, e `n` é quantos programas estão na memória. Enquanto um espera o disco, outro usa a CPU.

- **n = mínimo entre o que o sistema operacional permite e o que cabe na RAM** (RAM ÷ tamanho do programa), com pelo menos 1.
- **Sistema operacional:** lote (1 programa), multiprogramação (2), tempo compartilhado (4) e memória virtual (8, e a RAM conta em dobro, porque a memória virtual manda pedaços dos programas para o disco).
- **Armazenamento:** fita (espera 80% do tempo), disquete (60%), HD (40%), SSD (15%).
- **Pentes de RAM:** ×2 de memória por nível, a partir de 64 KB.
- **Programas,** a peça sem fim: cada nível instala o próximo (calculadora, editor, planilha, banco de dados, jogo, **compilador**, depois versões novas). Cada um vale ×1,8, mas é ×1,3 maior. É a **Lei de Wirth** ("o software fica lento mais rápido do que o hardware fica rápido"): instalar um programa novo faz caber menos na RAM, a utilização cai, e a RAM traz de volta.
- **Placa de vídeo:** ×1,5 de velocidade por geração (a CPU para de desenhar a tela).

**É diferente das outras eras:** a utilização é uma curva que **satura**. O segundo programa ajuda muito, e o oitavo quase nada. Um disco melhor muda a curva inteira.

**Fim (v0.5):** com o compilador instalado e a CPU ocupada pelo menos 90% do tempo, "Em breve: Rede local". A transição "Conexão" fica para a v0.6.

### A tela (etapa 2) e o primeiro tema escuro

A placa de circuito, com as posições em `computador/layout.ts`: a CPU da Era 2 no soquete (com o clock dela e o tempo médio da memória da Era 3), quatro slots de RAM (um pente a mais por nível, os vazios tracejados), o disco da geração atual (fita com dois carretéis, disquete, HD com o prato e o braço, SSD com os chips), a placa de vídeo e o **terminal**: os programas na memória, um rodando e os outros esperando o disco, o sistema operacional e a conta da utilização ("1 − 0,6^3 = 78%") com a barra. O clique é no teclado ("tu és o usuário").

Os cards dos programas e da RAM dizem quantos programas caberiam depois da compra ("jogo 2.0, cabem 2"), para a Lei de Wirth aparecer antes de comprar.

**O tema escuro:** é a primeira era com texto claro em fundo escuro. Os tokens do tema já davam conta de quase tudo, porque as telas usam `var(--ink)` e `var(--paper)`. Os pontos que supunham papel claro foram estes:
- o realce do clique e da janelinha era um cinza fixo; agora é a tinta da era misturada com transparência (`color-mix`);
- o vermelho do aviso de apagar o progresso virou o token opcional `danger` (um vermelho claro na Era 4);
- a impressora do relatório offline imprime sempre com tinta escura em papel claro, então ela tem as próprias cores;
- no layout de celular, o contêiner não definia a cor do texto, e os títulos herdavam o cinza escuro da página. Num tema claro isso não aparecia; no escuro, o título do mercado sumia. A auditoria de acessibilidade achou.

As cores de texto passam em 4,5:1 tanto no verde da placa quanto no verde um pouco mais claro dos diálogos.

### Animação (etapa 3, `computador/motion.ts`)

- **O escalonador, passo a passo:** um ciclo de 24 instantes. Em cada um, cada programa na memória está pronto (o dado chegou do disco) com chance 1 − p, ou ainda esperando. A CPU roda o próximo programa pronto, em rodízio (*round robin*), ou fica parada se nenhum está pronto. Na média, a CPU fica ocupada 1 − pⁿ dos instantes: a mesma conta da fórmula, agora acontecendo. Um teste confere isso com 4.000 instantes para vários valores de p e n.
- Os "dados" vêm de um número pseudoaleatório fixo para cada par (programa, instante), feito com multiplicações e deslocamentos de bits (um *hash*), então o desenho é sempre o mesmo para os mesmos números, sem `Math.random()`.
- No terminal, cada programa mostra "● rodando", "· pronto" ou "◌ disco" a cada instante, e a linha do que está rodando se acende. A CPU no soquete acende quando roda alguma coisa, e na janelinha também.
- A fita gira os dois carretéis, o prato do HD gira e o braço procura, os chips do SSD piscam. O clique aperta uma tecla.

### A saída da Memória e o fim da Era 4 (etapa 4)

**A tela do Primeiro boot.** A Memória ganhou uma `transitionView`, como o Processador ganhou o Tape-out na v0.4. As regras do `App.svelte` são as mesmas:
- o "?" do L3 continua no mercado como aviso, até a saída ficar pronta; daí o card "Primeiro boot · pronto!" toma o lugar dele, e a aba mostra "!";
- as telas "Em breve" e "Todas as peças compradas" só aparecem em eras **sem** saída. Por isso "Em breve: Computador" não aparece mais.

A tela mostra o tempo médio de acesso que vai junto, o tamanho dos três caches e o bônus no Computador, `×(1,5 ÷ tempo médio)²`. A prévia (`memoria/BootPreview.svelte`) reaproveita o desenho da antiga tela "Em breve: Computador" (o disco e o botão de ligar na mesa de luz), com o tempo médio embaixo. Ao seguir, a capa "mesa de luz · Memória · Era 3 completa" se fecha e a placa de circuito começa à mão.

Um save da v0.4 que já viu "Em breve: Computador" tem o marcador `memoria.complete` gravado, então o card do Primeiro boot aparece logo ao abrir.

**O fim da Era 4.** A Era 5 ainda não existe, então a Era 4 termina como a Memória terminava na v0.4:
- o "?" aparece quando o **compilador** é instalado ("cada computador é uma ilha…");
- "Em breve: Rede local" aparece quando, além do compilador, a CPU fica ocupada pelo menos 90% do tempo (o marcador `computador.complete`).

A prévia (`computador/NetworkTeaser.svelte`) mostra dois computadores, um disquete levado à mão de um para o outro e, tracejado em cobre, o cabo que ainda falta. O texto lembra a *sneakernet*, a "rede de tênis": o nome que os programadores davam a levar arquivos de uma máquina para outra a pé. É a primeira tela "Em breve" num tema escuro, e passou na auditoria de acessibilidade sem nenhum problema, no computador e no celular.

**Testes:** `game.test.ts` faz a passagem Memória → Computador e confere o bônus. Os testes no navegador fazem o Primeiro boot (no lugar do antigo teste de "Em breve: Computador"), o fim da Era 4 (o "?" com o compilador num disquete, depois a tela com o SSD, uma vez só), e a rota inteira, do zero até o Computador, passando pelas quatro transições.

### O simulador agora olha compras em par

O sistema operacional e a RAM se completam. Um SO que permite 4 programas não ajuda se só cabe 1, e mais RAM não ajuda se o SO só deixa rodar 1. Comprando uma peça de cada vez, o simulador guloso nunca via ganho e ficava preso. A opção `lookaheadPairs` em `EraSimSetup` faz ele pesar também **pares de compras** (o ganho dos dois juntos dividido pela soma dos custos), comprando o mais barato do par primeiro. Ela é ligada só na Era 4: as eras anteriores foram balanceadas sem ela, e mudar a estratégia mudaria os números delas.

### Balanceamento

A primeira proposta tinha o sistema operacional indo a 4, 16 e 64 programas. Mas os programas crescem tão rápido que raramente cabem mais de 4 na RAM, então os níveis de 16 e 64 nunca apertavam e ninguém os comprava. Com degraus de 1 → 2 → 4 → 8, cada nível do SO é comprado ao longo da era. A espera do disco também foi suavizada (da fita ao SSD a produção multiplicava por 10, o que criava rajadas de compras no fim).

| | Valor final |
|---|---|
| Programas | custo 40, ×1,95; valem ×1,8 e crescem ×1,3 por nível |
| Pentes de RAM | custo 45, ×10 por nível (×2 de memória) |
| Sistema operacional | custo 300, ×50 |
| Armazenamento | custo 5 M, ×40 |
| Placa de vídeo | custo 50 M, ×5 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Monitor de lote, com 10 comandos) |
| nenhuma espera > 90 s | **60 s** no máximo |
| era em 15–20 min | **17,3 min**, 49 compras |

O ritmo: o SO chega aos 1,8, 4,1 e 8,7 min; os discos aos 11, 14 e 17 min (na história real, a multiprogramação veio antes dos discos rápidos, justamente porque eles eram lentos); e, ao longo da era, o número de programas na memória sobe e desce entre 1 e 5 conforme programas e RAM se alternam.

## 23. A Conexão e a Era 5, Rede local (v0.6)

### A Conexão (`computador/logic.ts`)

O Computador ganhou uma saída. Ela fica pronta no mesmo momento em que hoje aparece "Em breve: Rede local" (o marcador `computador.complete`: o compilador instalado e a CPU ocupada pelo menos 90% do tempo). A peça congelada é o **disco**, `{ waitShare }`: a parte do tempo em que um programa espera por ele (o `p` da Era 4).

No escritório, o computador vira o servidor de arquivos, e um servidor de arquivos depende do disco. Na Era 5, a capacidade do servidor é multiplicada por (1 − p) ÷ (1 − 0,4), nunca menos que ×1 (`connectionBonus` em `pieces.ts`): com HD, ×1; com SSD, ×1,42.

### A fórmula da Era 5 (`rede/`)

```
pedidos por segundo (λ)   = computadores × pedidos de cada um × (1 + pedidos de fora)
utilização do servidor (ρ) = λ ÷ capacidade do servidor
tempo numa fila           = tempo de serviço ÷ (1 − ρ)
tempo de resposta          = fila do cabo + fila do servidor
satisfação                 = paciência ÷ (paciência + tempo de resposta)
produção                   = pedidos atendidos × valor × satisfação
```

É a **fila M/M/1** dos livros de redes e de sistemas operacionais: os pedidos chegam ao acaso e o servidor atende um de cada vez. O tempo numa fila é o tempo de serviço dividido por (1 − ρ):

| Servidor ocupado | Tempo de resposta |
|---|---|
| 0% | 1 × o tempo de serviço |
| 50% | 2 × |
| 80% | 5 × |
| 90% | 10 × |
| 99% | 100 × |

Esse é o **joelho** da curva. Mais computadores trazem mais pedidos, e a produção cresce, até o servidor passar do joelho. Daí em diante, um computador a mais **diminui** a produção, porque os outros passam a esperar demais e desistem (a satisfação cai). Um teste confere isso. Para comparar com o que tu já conheces: é o mesmo efeito de um pool de conexões de banco de dados ou de um servidor HTTP perto de 100% de CPU, em que a latência explode bem antes de o uso chegar a 100%.

- **A fila desenhada** tem o tamanho médio ρ ÷ (1 − ρ): é a **Lei de Little** (L = λ × W), a mesma relação entre fila, chegada e espera que vale para qualquer sistema estável.
- **Uma fila cheia demais** conta como 99% ocupada (`MAX_UTILIZATION`): o tempo de resposta fica 100 vezes o de serviço, e os pedidos atendidos ficam limitados ao que o servidor dá conta (`served = min(λ, capacidade do servidor, capacidade do cabo)`). Assim a produção cai muito, mas nunca vira negativa ou `NaN`.
- **A rede também é uma fila.** O cabo carrega uma quantidade de pedidos por segundo (10 Mb/s, 100 Mb/s, 1 Gb/s, 10 Gb/s). No barramento coaxial e no hub, todos os computadores dividem o mesmo cabo e os pacotes colidem: só 35% e 45% dessa capacidade é aproveitada. O switch dá uma porta para cada computador, nos dois sentidos ao mesmo tempo (×2). O tempo no cabo entra na mesma conta, como uma segunda fila antes da do servidor. É a "largura de banda × latência" da rota.
- **O que o servidor ou o cabo não aguentam não fica à venda** (`overload`, 1.0.1). Computadores, Serviços e Internet travam quando a compra deixaria a fila acima de 98%, e o card diz o que melhorar antes: "o servidor não aguenta: melhora ele antes" ou "o cabo não aguenta: melhora a rede antes". O joelho continua lá para o jogador achar: entre 80% e 98% a compra é permitida, mesmo quando piora a produção. **Decisão:** antes, quem comprava sempre a peça mais barata enchia a sala, a produção quase parava e a era levava 76 minutos. Agora leva 18, e nada muda para quem joga olhando a satisfação (17,4 min).
- **A satisfação** é a parte dos usuários que espera a resposta. Com 2 s de paciência, uma resposta em 2 s deixa metade satisfeita.

**Peças:**
- **Cabo coaxial:** liga os computadores, e a rede anda sozinha. Antes dele, "tu és o pacote": cada clique leva um pedido até o servidor (a *sneakernet* do fim da Era 4).
- **Computadores:** um a mais na sala por nível, de 2 até 32.
- **Servidor** (sem fim): capacidade ×1,6 por nível.
- **Concentrador:** hub, switch e roteador. O roteador liga a rede local a outras redes e é o pré-requisito da internet.
- **Cabeamento:** 100 Mb/s, 1 Gb/s e 10 Gb/s.
- **Serviços** (sem fim): arquivos, impressora, e-mail, intranet, web… Cada um vale ×1,8, mas pesa ×1,3 no servidor. É uma tensão parecida com a da Lei de Wirth, agora contra o joelho da fila.
- **Internet:** modem discado, ISDN, ADSL e fibra. Cada nível traz pedidos de fora (+25%, +50%, +100%, +200%) que valem mais (×2, ×4, ×8, ×16).

**Fim (v0.6):** com a fibra e a satisfação de pelo menos 90%, "Em breve: Datacenter". A transição "Online" fica para a v0.7.

### A tela (etapa 2): a planta baixa em cianotipia

A segunda era escura: linhas brancas sobre o azul da cianotipia, o processo das cópias de plantas de engenharia (as "blueprints"). As posições estão em `rede/layout.ts`.

- **A sala de trabalho:** as mesas em fileiras de 8, até 32. As compradas têm o computador desenhado; o resto da fileira fica tracejado. Cada fileira tem um cabo até o **concentrador**, que mostra o tipo (barramento, hub, switch ou roteador) e a velocidade do cabo. Num cabo compartilhado (barramento e hub), a linha é mais grossa.
- **A sala do servidor:** o rack, que é a área do clique ("tu és o pacote: clica no servidor"), e a **fila** na frente dele: um pacote por pedido esperando, em média (ρ ÷ (1 − ρ)). Um pedaço de pedido aparece como um pacote apagado. Passando de 90% ocupado, a fila fica coral.
- **O modem** aparece na porta quando há um roteador, tracejado até a internet ser comprada, com a linha "para a rua".
- **A curva:** à direita, o tempo de resposta pela utilização do servidor (1 ÷ (1 − ρ), de 0 a 90%), com um ponto onde o servidor está agora. Embaixo, o servidor ocupado, o tempo de resposta, a satisfação, o cabo ocupado e o serviço mais novo.
- **O carimbo da planta** no canto, como nas plantas de verdade: "PLANTA BAIXA · ESCRITÓRIO", a escala e a folha (5 de 11 eras).
- **Os cards do mercado** dizem o que a compra faz com a fila antes de comprar: "servidor 50% → 75%, satisf. 74% → 62%". Assim dá para ver quando um computador a mais passa do joelho. O Concentrador e o Cabeamento dizem o que fazem com o cabo ("switch: cabo 78% → 18%").

### Animação (etapa 3, `rede/motion.ts`)

- **A fila anda de um em um.** A cada evento chega um pedido (com chance ρ ÷ (1 + ρ)) ou sai um, nunca abaixo de zero. É uma "cadeia de nascimento e morte": no longo prazo, ela passa uma parte do tempo proporcional a ρᵏ com k pedidos esperando, a mesma distribuição da fila M/M/1. Então a média é ρ ÷ (1 − ρ), o número da fórmula, e o servidor fica ocupado ρ do tempo. Dois testes conferem isso numa caminhada de 400 mil eventos.
- **O laço não pula:** um ciclo toca meia caminhada para a frente e depois de trás para a frente, então o último instante encaixa no primeiro. A primeira versão sorteava um tamanho novo a cada instante, também com a média certa, mas a fila pulava de 22 para 0 e de volta, o que não parece uma fila.
- **O rack acende** enquanto atende (com pelo menos um pedido na fila).
- **Os pacotes andam pelos cabos:** mesa → cabo da fileira → concentrador → servidor, mais rápidos com cabeamento melhor. Num cabo compartilhado (barramento e hub), parte deles colide no meio do caminho: o pacote some e um ✕ coral fica no lugar por um instante. A parte que colide cresce com o cabo ocupado, até 60%.
- **O clique** leva um pedido em arco, de uma mesa até o servidor.
- Os sorteios vêm do mesmo número pseudoaleatório fixo da Era 4 (agora em `eras/shared-motion.ts`, junto com os quadros-chave por instante), então o desenho é sempre igual para os mesmos números. Com "reduzir animações", nada se mexe, e a fila aparece parada no tamanho médio.

**Paleta** (`rede/theme.ts`): fundo `#1B4C82`, linhas e texto `#F4F7FB` (8,1:1 no fundo, 6,6:1 nos diálogos), texto secundário `#C3D3E8` (5,7:1 e 4,7:1). O âmbar dos pacotes e o coral da fila cheia são só de desenho. O tema escuro da Era 4 já cobria o mercado, os Ajustes, o datasheet e o relatório, então a Era 5 não precisou de nenhuma mudança nessas telas. A auditoria de acessibilidade deu zero problemas em todas elas, no computador e no celular.

### A saída do Computador e o fim da Era 5 (etapa 4)

**A tela da Conexão.** O Computador ganhou uma `transitionView`, com as mesmas regras das saídas anteriores: o "?" do compilador continua como aviso até a saída ficar pronta, e daí o card **"Conexão · pronta!"** toma o lugar dele. "Em breve: Rede local" não aparece mais. A tela mostra o disco que vai junto e quanto ele faz esperar, a CPU ocupada e o bônus do servidor na Rede local (`×(1 − p) ÷ 0,6`). A prévia (`computador/ConnectionPreview.svelte`) reaproveita o desenho do "Em breve: Rede local" (dois computadores e o disquete levado à mão), com o disco embaixo. Ao seguir, fecha-se a capa da placa de circuito ("Computador · Era 4 completa"), a primeira capa de uma era escura, e a planta baixa começa à mão.

**Gênero do nome.** "Conexão" é feminino, e os textos do card diziam "pronto!" e "Ver o Conexão". A `transitionView` ganhou o campo opcional `feminine`, e os textos viraram funções: `ready(feminine)` dá "pronta!", `open(name, feminine)` dá "Ver a Conexão". É o mesmo problema de i18n que aparece em qualquer sistema com textos montados a partir de pedaços: a concordância depende da palavra, não só da posição dela na frase.

**O fim da Era 5.** A Era 6 ainda não existe, então a Era 5 termina como o Computador terminava na v0.5:
- o "?" aparece com o primeiro modem ("o mundo inteiro quer entrar…");
- "Em breve: Datacenter" aparece com a fibra e pelo menos 90% dos usuários satisfeitos (o marcador `rede.complete`).

A prévia (`rede/DatacenterTeaser.svelte`) é mais uma folha da planta: um salão com três fileiras de racks e o ar frio passando entre elas.

**Testes:** `game.test.ts` faz a passagem Computador → Rede local e confere o bônus do SSD. No navegador, o teste do fim do Computador virou o teste da Conexão. Também entrou um teste para o fim da Era 5, e a rota inteira agora vai do zero até o escritório, passando pelas cinco transições. O teste do modo de teste passou a usar o fim da Era 5 para a tela "Em breve".

### Balanceamento

Os custos saíram de uma busca automática (sorteio e depois ajuste fino), com regras de formato: o modem perto do último terço da era, o switch antes da metade, o hub e os 100 Mb/s cedo, e a sala cheia de computadores no fim.

| | Valor final |
|---|---|
| Computadores | custo 20, ×1,45 |
| Serviços | custo 80, ×2,13; valem ×1,8 e pesam ×1,3 |
| Servidor | custo 300, ×2,3; capacidade ×1,6 |
| Concentrador | custo 600, ×250 |
| Cabeamento | custo 300 k, ×100 |
| Internet | custo 2 G, ×20 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Cabo coaxial, com 10 pacotes levados à mão) |
| nenhuma espera > 90 s | **42 s** no máximo |
| era em 15–20 min | **17,4 min**, 100 compras |

**O ritmo, segundo o simulador:**
- **Os primeiros 7 minutos:** o hub chega em 1,5 min, mas o cabo compartilhado fica 70 a 80% ocupado. Comprar computador piora a fila do cabo, então o simulador fica com 7 computadores e alterna serviços e servidor.
- **O switch, aos 7 min:** a fila do cabo some, e a sala passa de 7 para 21 computadores em um minuto.
- **Até o fim:** o servidor fica sempre entre 50% e 90% ocupado. Cada serviço novo empurra ele para perto do joelho, e um nível de servidor traz de volta.
- **A internet** chega nos últimos 4 minutos, com cada nível enchendo a fila de pedidos de fora.

## 24. O Online e a Era 6, Datacenter (v0.7)

### O Online (`rede/logic.ts`)

A Rede local ganhou uma saída. Ela fica pronta no momento em que hoje aparece "Em breve: Datacenter" (o marcador `rede.complete`: a fibra e pelo menos 90% dos usuários satisfeitos). A peça congelada é a **satisfação**, `{ satisfaction }`, que no datacenter vira o **SLA**, o nível de serviço prometido nos contratos. SLAs se medem em "noves", como a pureza da Era 0.

Na Era 6, cada tarefa vale ×√(0,1 ÷ (1 − satisfação)), de ×1 a ×2 (`onlineBonus` em `pieces.ts`): com 90% dá ×1, com 95% dá ×1,41 e com 97,5% ou mais dá ×2.

**Decisão (1.0.1):** até a 1.0.0 a conta não tinha a raiz, e o bônus ia até ×5. Todo mundo sai do escritório com mais de 97% de satisfação, então o ×5 era certo, e a Era 6 acabava em 5 minutos em vez de 15 a 20. O simulador não via isso, porque jogava cada era sem as peças das anteriores.

### A fórmula da Era 6 (`datacenter/`)

```
servidores trabalhando juntos (N) = o menor entre: os comprados,
                                    os que a energia liga e
                                    os que a rede interna junta
aceleração (Amdahl)  = 1 ÷ (s + (1 − s) ÷ N)      s: a parte sequencial
eficiência paralela  = aceleração ÷ N
produção             = tarefas de um servidor × aceleração × SLA
```

É a **Lei de Amdahl** (1967): se uma parte `s` do trabalho só pode ser feita por uma máquina de cada vez, a aceleração nunca passa de 1 ÷ s, com 100 ou com 100 mil servidores. Com 5% sequencial, o máximo é 20×. É o mesmo efeito de um `for` em Go com uma parte dentro de um `mutex`: as goroutines a mais ficam esperando o lock. Comprar servidores sem dividir melhor o trabalho só baixa a **eficiência** (a aceleração dividida pelo número de servidores). O que sobe o teto é a **Paralelização**.

- **Os três limites:** os servidores comprados (2ⁿ, até 8.192), os que a energia liga (`energia ÷ (PUE × 0,5 kW)`) e os que a rede interna deixa trabalhar juntos (16, 128, 1.024 ou 8.192). O menor manda; o datasheet e os cards dizem qual é.
- **PUE** (*Power Usage Effectiveness*) é a energia total do prédio dividida pela energia que chega aos computadores. O resto vai para a refrigeração. Ar-condicionado 2,0, corredores quente e frio 1,6, ar de fora 1,3, resfriamento líquido 1,1. Um PUE menor liga mais servidores com a mesma energia.
- **Peças:** Primeiro rack (a automação; antes, "tu ligas os cabos"), Servidores (×2 por nível), Paralelização (a parte sequencial cai de 50% a 0,02%, em 10 níveis), Geração dos servidores (a peça sem fim, ×1,6 tarefas por servidor), Energia (×2 por nível, a partir de 10 kW), Refrigeração e Rede interna.
- **A virtualização ficou de fora**, de propósito. Ela enche os servidores ociosos com trabalho de outros clientes, e com isso esconderia a lição da era (um trabalho grande dividido entre milhares de máquinas). Está no banco de ideias.

**Fim (v0.7):** com 4.096 servidores trabalhando juntos e **aceleração de pelo menos 2.048×** (metade do ideal), "Em breve: IA". A primeira versão pedia eficiência de pelo menos 50%, mas com 8.192 servidores a eficiência nunca passa de 38%, mesmo com a menor parte sequencial: a meta castigaria quem comprou servidores demais. O simulador achou isso (a era nunca terminava). Uma meta de aceleração só fica mais perto quando se compra algo.

### A tela (etapa 2): a sala escura com os LEDs

A terceira era escura, com os LEDs nas cores do "silício sob a lente" do design original (dourado, magenta, verde-água e violeta). As posições estão em `datacenter/layout.ts`.

- **A sala:** 32 racks em 4 fileiras, entre corredores frios e quentes, com 8 LEDs cada. Os racks que faltam comprar ficam tracejados. O primeiro rack é a área do clique antes da automação ("tu ligas os cabos").
- **Cada LED é um servidor** até 256 servidores. Daí em diante, cada LED vale um grupo (2, 4, … 32 servidores), e a sala avisa ("cada LED: 16 servidores"). A conta está em `datacenter/leds.ts`, com testes. As cores mostram os três limites: **verde-água** para os que trabalham juntos, **violeta** para os ligados que a rede interna não junta e **apagado** para os que estão sem energia.
- **A curva de Amdahl,** em escala logarítmica nos dois eixos: a reta ideal (o dobro de servidores, o dobro da velocidade), a curva real dobrando sob o teto 1 ÷ s (tracejado dourado) e um ponto onde o datacenter está. Embaixo aparecem os servidores juntos e a aceleração, a eficiência, a parte sequencial e o que segura os servidores, mais a barra da energia com o PUE.
- **Os cards** dizem o efeito antes da compra e o limite que vai segurar: "512 servidores: acel. 42× → 43× (falta energia)", "sequencial 5% → 2%: teto 50×" e "ar de fora: PUE 1,6 → 1,3".
- **Números do datacenter:** contagens com ponto de milhar ("8.192"), partes pequenas com casas decimais ("0,02%", em vez de arredondar para "0%"), energia em kW ou MW e aceleração com "×" (`datacenter/describe.ts`).

O tema escuro das eras 4 e 5 já cobria o mercado, os Ajustes, o datasheet e o relatório. A auditoria de acessibilidade deu zero problemas em todas as telas, no computador e no celular.

### Animação (etapa 3, `datacenter/motion.ts`)

Cada ciclo de 3 s é uma rodada do trabalho:
- **A parte sequencial** vem primeiro: um servidor trabalha (LED dourado) e todos os outros que trabalham juntos esperam (magenta).
- **A parte paralela** vem depois: todos em verde-água.

A parte sequencial ocupa s ÷ (s + (1 − s) ÷ N) da rodada, que é s × a aceleração. Com 32 servidores e 20% sequencial, a sala fica magenta 89% do tempo; com 1.024 servidores e 5%, 98%. Com muitos servidores, esse número é quase exatamente 1 − a eficiência, e um teste confere isso. É a Lei de Amdahl vista de dentro da sala: o desperdício não é um número no datasheet, é a sala esperando um servidor só.

- Uma fase pequena demais ainda aparece como uma piscada (no mínimo 3% da rodada), senão sumiria.
- Os LEDs violeta (fora da rede) e apagados (sem energia) não mudam: eles não participam do trabalho.
- O clique liga um cabo dourado no primeiro rack. A janelinha mostra as mesmas fases nos pontos dela. Com "reduzir animações", nada se mexe.

### A saída da Rede local e o fim da Era 6 (etapa 4)

**A tela do Online.** A Rede local ganhou uma `transitionView`, com as mesmas regras das outras saídas: o "?" do modem continua como aviso até a saída ficar pronta, e daí o card **"Online · pronto!"** toma o lugar dele. "Em breve: Datacenter" não aparece mais. A tela mostra a satisfação dos usuários, o serviço mais novo e o que a satisfação vale no datacenter ("cada tarefa ×1,6 (o SLA)"). A prévia (`rede/OnlinePreview.svelte`) reaproveita o salão de racks do antigo "Em breve: Datacenter", com o SLA embaixo. Ao seguir, fecha-se a capa da planta baixa ("Rede local · Era 5 completa"), e a sala escura começa à mão.

**O fim da Era 6.** A Era 7 ainda não existe, então a Era 6 termina como a Rede local terminava na v0.6:
- o "?" aparece com 1.024 servidores trabalhando juntos ("milhares de máquinas, um trabalho só…");
- "Em breve: IA" aparece com 4.096 juntos e aceleração de pelo menos 2.048× (o marcador `datacenter.complete`).

A prévia (`datacenter/AiTeaser.svelte`) é a curva de erro de um treino descendo passo a passo, sobre uma grade: o desenho da Era 7, que vai ser o papel milimetrado com essa curva.

**Testes:** `game.test.ts` faz a passagem Rede local → Datacenter e confere o SLA. No navegador, o teste do fim da Rede local virou o teste do Online; entrou um teste para o fim da Era 6; e a rota inteira agora vai do zero até a sala dos servidores, passando pelas seis transições. O teste do modo de teste passou a usar a Era 6 (a última) para a tela "Em breve" e para o começo à mão.

### Balanceamento

Os custos foram refeitos na 1.0.1, junto com o SLA. A busca automática agora joga a era de dois jeitos ao mesmo tempo, sempre com a peça que o jogador traz do escritório (satisfação de 98%): o jogador do simulador, que calcula o melhor ganho por moeda, e um que compra a peça mais barata.

| | Valor final |
|---|---|
| Servidores | custo 20, ×2,8 (2ⁿ servidores) |
| Paralelização | custo 40, ×10 |
| Geração dos servidores | custo 60, ×2,14; ×1,6 tarefas |
| Energia | custo 200, ×4,8; ×2 kW |
| Refrigeração | custo 2.000, ×60 |
| Rede interna | custo 700, ×55 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Primeiro rack, com 10 cabos ligados à mão) |
| nenhuma espera > 90 s | **38 s** no máximo |
| era em 15–20 min | **16,2 min**, 66 compras; **18,1 min** para quem compra sempre a mais barata |

**O ritmo:** os três limites se revezam a era toda. Primeiro faltam servidores; com 10 servidores falta energia; com 16, a rede; e assim por diante, até 8.192. A Paralelização é comprada a cada 1 ou 2 minutos, e cada nível dobra ou mais a aceleração. A eficiência cai a cada leva de servidores (até 5%) e sobe com a Paralelização. O "?" aparece aos 9 minutos (1.024 servidores juntos), e o último nível de Paralelização fecha a era.

## 25. O Deploy e a Era 7, IA (v0.8)

### O Deploy (`datacenter/logic.ts`)

O Datacenter ganhou uma saída. Ela fica pronta no momento em que aparecia "Em breve: IA" (o marcador `datacenter.complete`: 4.096 servidores juntos e aceleração de pelo menos 2.048×). A peça congelada é a **aceleração**, `{ speedup }`: o que o datacenter aprendeu a dividir um trabalho grande entre milhares de máquinas.

No campus de GPUs, ela multiplica a computação por aceleração ÷ 2.048, no mínimo ×1 (`deployBonus` em `pieces.ts`). Quem sai no mínimo leva ×1; quem leva o datacenter perto de 3.000× leva ×1,5.

### A fórmula da Era 7 (`ia/`)

```
erro       = 1,69 + arquitetura × (406,4 ÷ P^0,34 + 410,7 ÷ D^0,28)
qualidade  = parte redutível do primeiro modelo ÷ parte redutível de agora
computação = GPUs × operações por GPU × precisão × interconexão × deploy
produção   = respostas do primeiro campus × (computação ÷ a do primeiro campus) × qualidade
um treino só cabe se 6 × P × D ≤ computação × 30 dias
```

- **A lei de escala** é a do artigo do Chinchilla (Hoffmann et al., DeepMind, 2022), com os números dele. P são os parâmetros do modelo e D os tokens de dados do treino. O erro (a *loss*) cai como uma potência de cada um, até um **piso de 1,69**: a aleatoriedade dos próprios textos, que nenhum modelo aprende. É uma conta parecida com a de uma regressão em Python: dobrar os dados ajuda, mas cada dobra ajuda menos.
- **O equilíbrio:** dobrar só um lado leva o erro para o piso daquele lado (um modelo enorme com poucos dados, ou o contrário). A mesma quantidade de dobras rende mais dividida entre os dois. Um teste confere isso.
- **O limite de computação:** treinar um modelo de P parâmetros com D tokens custa 6 × P × D operações (a ida e a volta pela rede, para cada parâmetro e cada token). O card de Parâmetros ou de Dados só fica disponível se o treino seguinte couber em **30 dias** do campus. É o que acontece de verdade: o tamanho do modelo é limitado pela computação, e mais GPUs liberam modelos maiores. Em Go, seria um `if ops > budget { return errTooBig }` antes de aceitar o trabalho.
- **A Arquitetura** muda quanto se aprende com os mesmos parâmetros e dados: perceptron ×2, MLP ×1,5, LSTM ×1,2 e Transformer ×1 na parte redutível do erro. O Transformer usa os números do artigo; as outras são mais fracas.
- **As peças:** Script de treino (a automação; antes, "tu ajustas os pesos"), Parâmetros (×2, de 1 milhão a 1 trilhão), Dados (×2 tokens, de 20 milhões a 20 trilhões), GPUs (×2, até 65.536), Precisão (FP32, TF32, FP16, FP8 e FP4: cada nível dobra as operações), Interconexão (PCIe 35%, NVLink 60%, InfiniBand 80% e NVLink switch 95% do campus trabalhando junto) e Arquitetura.
- **A energia** do campus (1 kW por GPU, com a parte do prédio) aparece em MW, só para mostrar o tamanho. Não limita nada: o limite de energia já foi a lição da Era 6.

**Fim (v0.8):** o "?" aparece com 1 bilhão de parâmetros (perto do GPT-2, de 2019). Com o **erro até 1,95**, mais ou menos o do Chinchilla (70 bilhões de parâmetros, 1,4 trilhão de tokens), aparece "Em breve: Cidade", o começo do Ato III.

### Balanceamento

O primeiro chute terminava a era em 7 min, e o limite de computação nunca segurava nada: os treinos duravam menos de 3 dias. A operação por GPU caiu para 2 TFLOPS úteis (o que um treino de verdade aproveita de uma GPU, bem abaixo do pico do catálogo) e uma busca aleatória ajustou os custos. Depois, igualei o crescimento do custo de Parâmetros e Dados (×2,4). Com isso, o simulador mantém **20 tokens por parâmetro** a era toda, a proporção que o artigo do Chinchilla achou ótima, e termina com 65,5 bilhões de parâmetros e 1,3 trilhão de tokens: quase o próprio Chinchilla.

| | Valor final |
|---|---|
| Script de treino | custo 10 |
| Parâmetros | custo 10, ×2,4 |
| Dados | custo 10, ×2,4 |
| GPUs | custo 65, ×3,1 |
| Precisão | custo 1.300, ×135 |
| Interconexão | custo 80.000, ×1.300 |
| Arquitetura | custo 3.000, ×50 |

| Meta | Resultado |
|---|---|
| primeira compra < 10 s | **2,5 s** (o Script de treino, com 10 passos à mão) |
| nenhuma espera > 90 s | **82 s** no máximo |
| era em 15–20 min | **16,6 min**, 55 compras |

**O ritmo:** Parâmetros e Dados se alternam a era toda, baratos e rápidos. As GPUs, a Precisão e a Interconexão são as compras caras, com esperas de 20 a 80 s. O MLP chega aos 7,5 min, a LSTM aos 12 e o Transformer aos 14,6. Até os 11 min, os treinos duram horas; daí em diante o limite de computação aparece, e no fim um treino leva 28 dias dos 30. O "?" aparece aos 12,9 min (1 bilhão de parâmetros), e a era termina aos 16,6 min com erro 1,94.

### A tela (etapa 2): o papel milimetrado de laboratório

Clara de novo, depois de três eras escuras, com duas canetas: a vermelha (o treino de agora e o piso) e a azul (a fronteira e o campus). As posições estão em `ia/layout.ts`, e a matemática do gráfico, sem DOM e com testes, em `ia/chart.ts`.

- **O gráfico do erro pela computação do treino,** com os dois eixos em escala logarítmica. O eixo vertical é a parte do erro que ainda dá para aprender (erro − 1,69). Assim cada lei de potência vira uma reta, o piso fica no pé do gráfico e o fim da era, quando o erro anda pouco perto do piso, não fica espremido no rodapé. É a mesma ideia de pôr o eixo em escala log num gráfico do matplotlib.
- **A fronteira** é o melhor erro para cada orçamento de operações, com 20 tokens por parâmetro. A da arquitetura de agora fica em azul, e as das anteriores ficam pontilhadas, com o nome no fim: cada arquitetura nova desce a reta inteira. A linha tracejada vertical é o que o campus treina em 30 dias, e o treino de agora (o ponto vermelho) nunca passa dela.
- **Onde está o erro:** uma barra dividida em piso, "modelo pequeno" (a parte dos parâmetros) e "poucos dados" (a parte dos dados). A maior das duas partes diz o que comprar.
- **À direita:** os pesos (oito controles deslizantes, a área do clique antes do Script de treino: "tu ajustas os pesos"); o modelo, com a proporção de tokens por parâmetro e uma nota à mão ("o ponto ótimo do Chinchilla", ou "poucos dados" e "modelo pequeno" quando ela foge de 14 a 28); e o campus, um quadrado por GPU (ou por grupo, depois de 64), a barra dos dias do treino e a energia.
- **Os cards** dizem o efeito no erro antes da compra ("1 mi → 2 mi: erro 16,52 → 14,96") e, nas GPUs, quanto o treino encurta ("2 GPUs: treino 3 min → 1 min"). Um modelo maior que não cabe em 30 dias aparece travado com "não cabe em 30 dias: mais GPUs".
- **Números da era:** tamanhos como se fala de modelos ("65,5 bi", "1,3 tri"), erro com duas casas, durações em min, h ou dias, e operações em potências de dez ("5,2 × 10²³"). Espaços que não quebram mantêm "8 h" e "128 mi" na mesma linha dos cards.

A auditoria de acessibilidade deu zero problemas na tela, no mercado, no datasheet e no celular.

### Animação (etapa 3, `ia/motion.ts`)

- **A pena desenha a curva do treino de agora:** o mesmo modelo depois de ver uma parte pequena dos tokens, depois mais, até todos (o erro de P e f × D, em 6 × P × f × D operações). A curva vem por cima e só encosta na fronteira no fim. É a figura do artigo do Chinchilla: a fronteira é o envelope dos treinos, porque com menos computação um modelo menor teria se saído melhor.
- **O tempo da curva é a computação gasta:** na metade do tempo, metade dos tokens. Como o eixo é logarítmico, o erro despenca no começo e depois quase para, como num treino de verdade.
- **A velocidade da pena segue a duração do treino,** em escala log: 2 s para um treino de até uma hora, 8 s para um de 30 dias. A pena lenta avisa que faltam GPUs. No fim, a curva fica 1 s inteira, apaga e começa outro treino.
- **As GPUs** trabalham só a parte do tempo que a interconexão deixa (`gpuWaits`): com PCIe, em média 35% dos quadrados estão escuros, e os claros esperam os outros. É o mesmo desperdício visível da sala da Era 6.
- **Os pesos** andam muito no começo do treino e assentam no fim, no mesmo ciclo da pena.
- **O clique** é um passo de treino à mão: um peso muda de lugar (um por clique, em rodízio) e o ponto vermelho dá um pulo para baixo.
- **O gráfico ficou mais largo** (de 10¹² a 10²⁷ operações, e erro até cerca de 40), para a curva dos primeiros treinos caber.
- Com "reduzir animações", a curva aparece inteira e parada. Os quadros-chave só dependem do que muda numa compra, então nada recomeça a cada tick.

### A saída do Datacenter e o fim da Era 7 (etapa 4)

**A tela do Deploy.** O Datacenter ganhou uma `transitionView`, com as mesmas regras das outras saídas: o "?" dos 1.024 servidores continua como aviso até a saída ficar pronta, e daí o card **"Deploy · pronto!"** toma o lugar dele. "Em breve: IA" não aparece mais. A tela mostra a aceleração, quantos servidores trabalham juntos e o que isso vale no campus ("na IA: computação do campus ×1,52"). A prévia (`datacenter/DeployPreview.svelte`) reaproveita a curva de erro do antigo "Em breve: IA", com a aceleração embaixo. Ao seguir, fecha-se a capa da sala escura ("Datacenter · Era 6 completa"), e o papel milimetrado começa à mão.

**O fim da Era 7.** A Era 8 ainda não existe, então a Era 7 termina como o Datacenter terminava na v0.7:
- o "?" aparece com 1 bilhão de parâmetros ("a energia de uma cidade inteira…"), que é o gargalo da rota;
- "Em breve: Cidade" aparece com o erro até 1,95 (o marcador `ia.complete`).

A prévia (`ia/CityTeaser.svelte`) é um mapa desenhado com as duas canetas do laboratório: os quarteirões, o rio em azul e a fibra em vermelho saindo do campus até as antenas. É uma amostra da cartografia do Ato III.

**Testes:** `game.test.ts` faz a passagem Datacenter → IA e confere o bônus do Deploy. No navegador, o teste do fim do Datacenter virou o teste do Deploy, e entrou um para o fim da Era 7. A rota inteira agora vai do zero até o Script de treino, por sete transições. O teste do modo de teste usa a Era 7 (a última) para a tela "Em breve" e para o começo à mão.

## 26. O Treino concluído e a Era 8, Cidade (v0.9)

Primeira era decidida sem parar para perguntar (o Eduardo pediu para seguir até o fim). O que foi decidido está marcado com **decisão**, para revisar.

### O Treino concluído (`ia/logic.ts`)

A saída da IA fica pronta com o marcador `ia.complete` (erro até 1,95). A peça é o **erro do modelo**, `{ loss }`. Na cidade, cada conexão vale mais quanto menos erro sobra acima do piso: ×(0,26 ÷ (erro − 1,69)), no mínimo ×1 (`modelBonus`). Metade do erro que sobra vale ×2. **Decisão:** a peça multiplica o valor das conexões, e não a energia, para não mexer na lição do pico.

### A fórmula da Era 8 (`cidade/`)

```
demanda(h) = casas × 1 kW × forma do dia na hora h
atendida   = energia entregue pelas usinas e baterias ÷ energia pedida
latência   = última milha + caminho até a conta
produção   = casas × atendida² × (80 ms ÷ latência) × 1,5^serviços × IA
```

- **O dia hora a hora (`day.ts`):** a curva é a de uma cidade de verdade, baixa de madrugada e com o pico às 19 h (1,9 vez a média). `runDay` simula dois dias seguidos e guarda o segundo, para a bateria começar com o que sobrou da véspera. É um laço simples de 24 passos: sobra carrega, falta descarrega, e o que ainda falta fica no escuro. Em Python seria um `for h in range(24)` com um acumulador limitado.
- **A lição:** a usina paga pelo pico, não pela média. Baterias não criam energia: com as usinas abaixo da média, nenhuma bateria resolve. Um teste confere isso.
- **O quadrado em "atendida":** faz o apagão custar caro. Dobrar as casas sem aumentar as usinas **diminui** a produção (outro teste). **Decisão:** sem o quadrado, encher de casas no escuro ainda dava lucro.
- **A latência é uma soma**, então o lado maior manda. É a mesma conta do tempo médio de acesso da Era 3 e da Lei de Amdahl: melhorar só um lado deixa de ajudar.
- **As peças:** Relé fotoelétrico (a automação), Bairros (×2 casas, de 500 a 4 milhões), Usinas (×1,5 MW), Baterias (1, 2, 4 e 6 horas das usinas, com 10% de perda), Rede inteligente (15, 30, 45 e 60% do pico muda de hora), Última milha (cobre 30 ms, cabo 15, fibra 5, 5G com fibra 2), Computação de borda (datacenter longe 50 ms, na cidade 20, no bairro 6, no poste 2) e Serviços (×1,5 por casa, sem fim).

**Fim:** 1 milhão de casas, 99,9% da energia atendida e latência até 10 ms. O "?" aparece com 256 mil casas. O gargalo seguinte é a distância: a luz na fibra leva 5 µs por km.

### Balanceamento

| | Valor final |
|---|---|
| Relé fotoelétrico | custo 10 |
| Bairros | custo 14, ×6,1 |
| Usinas | custo 19, ×2,5 |
| Baterias | custo 1.600, ×58 |
| Rede inteligente | custo 7.800, ×10,5 |
| Última milha | custo 120, ×250 |
| Computação de borda | custo 450, ×100 |
| Serviços | custo 27, ×2,8 |

Primeira compra em **2,5 s**, espera máxima de **50 s**, era em **16,9 min** com 59 compras. O ritmo é uma perseguição: um bairro novo traz apagão, as usinas correm atrás, e no fim do dia a bateria cobre o pico.

### A tela e a animação

- **O mapa** (`layout.ts`): 15 × 9 células com o rio, o parque, as usinas e o datacenter da cidade. A cidade cresce do centro para fora. Até 119 quarteirões, cada um tem 125 casas; depois todos adensam juntos, e o mapa diz quantas casas cada um tem.
- **Um dia a cada 16 s** (`motion.ts`), com as mesmas horas que a regra calcula: a noite cai, as casas acendem em 12 grupos, e nas horas em que falta energia os grupos se revezam no escuro, como num rodízio de verdade. O cursor anda pelo gráfico, e a bateria enche de madrugada e esvazia no pico.
- **Os pacotes** vão da conta até a casa e voltam. A viagem fica mais curta a cada nível da borda, porque a conta chega mais perto, e mais rápida com menos latência.
- **O clique** acende um dos cinco postes, em rodízio.
- Com "reduzir animações", o mapa para às 19 h, a hora do pico, com o apagão à mostra.

**Testes:** `outer-eras.spec.ts` é guiado por uma tabela (`e2e/route.ts`): para cada era a partir da Cidade, a abertura à mão, os cards, o "?" e o fim. O teste da rota inteira usa a mesma tabela.

## 27. A Cidade conectada e a Era 9, Continente (v0.10)

### A Cidade conectada (`cidade/logic.ts`)

A saída da Cidade fica pronta com `cidade.complete`. A peça é a **latência da cidade**, `{ latencyMs }`: cada requisição no continente vale ×√(10 ms ÷ latência), no mínimo ×1 (`cityBonus`). **Decisão:** a raiz deixa o bônus pequeno (×1,58 no melhor caso, a 4 ms), porque a latência da cidade é só a primeira parte do caminho.

### A geografia (`continente/geo.ts`)

São 48 cidades da América do Sul com latitude e longitude de verdade, e a distância em círculo máximo (haversine). Cada cidade nova se liga por fibra à mais próxima já na rede (`PARENT`), como numa árvore geradora construída aos poucos (é o passo guloso do algoritmo de Prim, com a ordem das cidades fixa). A rota entre duas cidades sobe até o ancestral comum. As contas pesadas (qual região atende cada cidade, a distância até as cópias) ficam guardadas por "número de cidades / número de regiões", porque a regra roda dez vezes por segundo e só uma compra muda a rede.

**Decisão:** as cidades, e não blocos genéricos. A distância é a mecânica da era, então ela precisa ser de verdade; assim, abrir Manaus deixa mesmo o continente mais lento.

### A fórmula da Era 9

```
latência = 3 ms de servidor
         + 50% (arquivos)  × (1 − acerto da CDN) × ida e volta até a região
         + 30% (leituras)  × ida e volta até a região
         + 20% (escritas)  × (ida e volta até a região + até as cópias que ela espera)
ida e volta = km × 1,5 (a fibra não anda em linha reta) × 10 µs
produção = pares × tráfego que passa × 1 ÷ (1 + latência ÷ 10 ms)² × 1,7^aplicações × cidade
```

- **Consistência:** 0 espera todas as cópias, 1 espera a maioria (⌊R ÷ 2⌋ cópias além da região), 2 não espera nenhuma (eventual). É o teorema CAP em milissegundos: a escrita paga a viagem até a cópia mais longe que ela espera. Em SQL, é a diferença entre `synchronous_commit = remote_apply` com todas as réplicas, com `ANY 1 (...)` e com `local`.
- **A lição:** com todas as cópias, a segunda região deixa a rede **mais lenta** (um teste confere). As regiões só valem a pena depois de enfraquecer a consistência, e por isso o simulador compra os dois juntos.
- **A CDN só guarda arquivos** (metade dos pedidos). Na primeira versão ela acertava tudo, e nenhuma região valia a pena: 95% de acerto já resolvia. **Decisão:** separar arquivos, leituras e escritas.
- **Backbone** (×2 por nível) e **Aplicações** (valem mais, mas pedem 30% mais tráfego cada) fazem a rede perseguir o tráfego.

**Fim:** 38 cidades com latência média até 7,5 ms. O "?" aparece com 23 cidades. O gargalo seguinte são os oceanos.

### Balanceamento

| | Valor final |
|---|---|
| Repetidor óptico | custo 10 |
| Cidades | custo 13, ×20 |
| Backbone | custo 30, ×3,1 |
| Regiões da nuvem | custo 270, ×200 |
| CDN | custo 250, ×48 |
| Consistência | custo 1.250, ×570 |
| Aplicações | custo 29, ×2,1 |

Primeira compra em **2,5 s**, espera máxima de **36 s**, era em **17,9 min** com 63 compras.

### A tela e a animação

- **O mapa** (`layout.ts`): a costa, as cidades e as rotas projetadas em 8 px por grau de longitude e 8,6 por grau de latitude. As cidades com nome escrito são só as que não se atropelam.
- **O gráfico latência × regiões** mostra as três consistências ao mesmo tempo, então dá para ver antes de comprar o que cada uma faria.
- **As animações** (`motion.ts`): um pedido leva 0,1 s por ms de ida e volta (cem vezes mais devagar que a luz), seguindo a fibra cidade por cidade. A CDN responde com um anel na própria cidade, na proporção dos acertos. As escritas vão até as cópias; na consistência eventual, elas chegam depois, mais claras. A fibra leva um pulso por cor de luz, até oito.
- **O clique** manda um pulso pela fibra.

## 28. O Cabo submarino e a Era 10, Planeta (v0.11)

### O Cabo submarino (`continente/logic.ts`)

A saída do Continente fica pronta com `continente.complete`. A peça é a **latência do continente**, `{ latencyMs }`: cada cálculo do planeta vale ×(7,5 ms ÷ latência), no mínimo ×1 (`continentBonus`).

### A fórmula da Era 10 (`planeta/`)

```
K           = (log₁₀ potência − 6) ÷ 10
CO₂         = 1,3 °C para cada 16 TW de fósseis
calor       = 288 K × ((1 + potência que vira calor ÷ 1,22 × 10¹⁷ W)^¼ − 1)
clima       = 1 ÷ (1 + (aquecimento ÷ 1,5 °C)²)
produção    = pessoas on-line × potência × contas por joule × resposta × clima × continente
```

- **Dois limites, um depois do outro.** Hoje o problema é o CO₂. Resolvido ele, sobra a física: toda energia usada vira calor, e a Terra só perde calor como luz infravermelha (Stefan–Boltzmann, por isso a quarta raiz). Com 10¹⁶ W, 30% deles virando calor novo já passam de 1,5 °C.
- **O Sol e o vento não somam calor:** essa energia já ia esquentar a Terra. A fusão, limpa de CO₂, soma. É por isso que a última matriz é solar no deserto, e não só fusão.
- **A tenda:** `potência × clima` cresce, chega ao topo quando o aquecimento bate em 1,5 °C e cai. O gráfico mostra uma tenda por matriz. É a mesma forma do joelho da fila da Era 5: depois de um ponto, mais entrada dá menos saída.
- **Landauer:** apagar um bit custa pelo menos kT ln 2 (2,87 × 10⁻²¹ J a 300 K). A Eficiência multiplica por 1,5 e nunca passa desse teto. O jogo termina ainda em menos de 1% dele.
- **A rede:** cada cabo liga um continente inteiro (as pessoas são as de verdade, em milhões). Os satélites levam a internet a quem não tem (de 65% para 100% das pessoas) e baixam a latência de 135 para 73 ms, porque a luz anda 47% mais rápido no vácuo e em linha reta.
- **Decisão:** o CO₂ é proporcional aos fósseis **de agora**, e não ao acumulado, para a compra da matriz ter efeito na hora. O texto do jogo não diz que na vida real o CO₂ some rápido.

**Fim:** K ≥ 1 com até 1,5 °C. O "?" aparece em K = 0,9.

### Balanceamento

| | Valor final |
|---|---|
| Rede elétrica global | custo 10 |
| Energia (×1,6) | custo 57, ×6,2 |
| Matriz energética | custo 15, ×112 |
| Radiadores | custo 7.000, ×58 |
| Eficiência (×1,5) | custo 17, ×2,03 |
| Cabos submarinos | custo 120, ×19 |
| Satélites | custo 430, ×45 |

Primeira compra em **2,5 s**, espera máxima de **42 s**, era em **17,7 min** com 68 compras.

### A tela e a animação

- **O mapa** (`world.ts`, `layout.ts`) é uma projeção plana (longitude em x, latitude em y), com as costas em poucos pontos e 73 cidades.
- **A noite** é uma forma só (`NIGHT`), com a curva `atan(−cos(H) ÷ tan(δ))` do solstício de dezembro repetida três vezes; ela desliza uma volta a cada 24 s. As luzes de cada cidade usam a altura do Sol na mesma hora (`lightAt`), então nunca acendem de dia. Um teste confere que a linha passa onde o Sol toca o horizonte, e que Estocolmo fica acesa bem mais tempo que Sydney.
- **Os satélites** seguem a senoide que uma órbita inclinada em 53° desenha no chão.
- **A escotilha** é o alvo do clique: cada clique à mão acende mais cinco luzes.
- Com "reduzir animações", é de noite nas Américas e nada se mexe.

## 29. A Era 11, Órbita (v0.12)

### A saída do Planeta (`planeta/logic.ts`)

Fica pronta com `planeta.complete`. A peça é a **potência do planeta**, `{ watts }`: os lançamentos da Órbita valem ×√(potência ÷ 10¹⁶ W), no mínimo ×1 (`planetBonus`).

### A fórmula da Era 11 (`orbita/`)

```
estágio      = (e^(−Δv ÷ (n × ve)) − 0,08) ÷ 0,92       n = estágios, ve = velocidade da exaustão
chega        = estágio ^ n
lançamentos  = 1,5^montagem × reúso × planeta ÷ 250 s
reúso        = 1,1 ÷ (1 ÷ voos + 0,1)
bits         = (1 − radiação do destino × erros que sobram) × 64/72
produção     = lançamentos × foguete × chega × valor do destino × bits
```

- **A equação é exponencial:** ir 40% mais rápido não custa 40% mais foguete, custa 5 vezes mais. Por isso o gráfico tem escala logarítmica, e cada propelente vira quase uma reta.
- **Estágios:** dividir o delta-v em pedaços e jogar fora o tanque vazio. O ganho cai a cada estágio (de 2 para 3 é grande, de 3 para 4 é pequeno).
- **Reúso** é a Lei de Amdahl da Era 6 de volta: 10% do custo é trabalho no chão e não diminui, então 100 voos valem ×10, e não ×100.
- **ECC:** 8 bits de código para cada 64 de dados, como numa memória de servidor. É o mesmo tipo de troca de uma soma de verificação (*checksum*) no banco: um pouco de espaço para saber que o dado está certo, e aqui também para consertar.
- **Decisão:** o **Destino** só fica à venda se chegar pelo menos 0,5% do foguete. Sem isso, dava para comprar a Lua com um foguete que não chega lá, a produção virava zero e o jogo travava. Um teste percorre todas as combinações.
- **Decisão:** a moeda é "carga no espaço", em quilos, com o quilo na geoestacionária valendo 5 e na Lua, 16.

**Fim:** mil toneladas na Lua em um lançamento, a nave da Partida. O "?" aparece com o primeiro pouso na Lua.

### Balanceamento

| | Valor final |
|---|---|
| Plataforma de lançamento | custo 10 |
| Foguete maior (×1,6) | custo 80, ×4 |
| Linha de montagem (×1,5) | custo 31, ×3,4 |
| Propelente | custo 340, ×280 |
| Estágios | custo 1.600, ×2.200 |
| Reúso | custo 66, ×45 |
| Destino | custo 70.000, ×220 |
| Memória com correção | custo 420, ×55 |

Primeira compra em **2,5 s**, espera máxima de **81 s**, era em **16,9 min** com 46 compras.

### A tela e a animação

- **Kepler, três vezes** (`motion.ts`): os períodos seguem T² ∝ r³, com a geoestacionária girando junto com a Terra; cada foguete viaja em meia elipse (a transferência de Hohmann), com a Terra num dos focos; e ele anda rápido perto da Terra e devagar lá em cima.
- **O encontro:** o caminho do foguete é calculado no referencial que gira com o alvo, como um navegador mira onde o outro navio vai estar. Por isso ele sempre chega onde a Lua está, mesmo com os laços começando em horas diferentes.
- **A palavra de memória** inverte bits na proporção da radiação do destino. Verde é o que o código conserta, coral o que se perde.
- As órbitas estão fora de escala, e a tela avisa.
- Com "reduzir animações", tudo fica parado, espalhado pelas órbitas.

## 30. Os mundos, as colônias e o Laboratório (v1.0)

Tudo o que fica em volta das eras mora em `src/worlds/`. O núcleo (`core/`) não sabe que existem mundos: ele joga uma lista de eras, como sempre.

### Um mundo é um decorador das eras (`worlds/logic.ts`)

`erasOf(mundo)` devolve a rota daquele mundo. Cada era é a mesma da Terra, embrulhada pelo `adaptEra`: os preços do mundo multiplicam o custo das peças, e o Laboratório multiplica a produção e o limite do tempo fora. É a mesma ideia de um **middleware em Go** (`func(http.Handler) http.Handler`) ou de um **decorador em Python**: a era de dentro não muda e não sabe que foi embrulhada. Por isso nenhuma das 12 eras precisou mudar para existirem quatro mundos novos.

```ts
tickGame → tick(state, erasOf(state.planet), dt, claro ou escuro)
```

### Os cinco mundos (`worlds/worlds.ts`)

| Mundo | Preços (em relação à Terra) | Claro e escuro |
|---|---|---|
| Terra | todos ×1 | não |
| Lua | sala limpa ×0,2; refrigeração ×4 | 60 s de dia (×1,5) e 60 s de noite (×0,5) |
| Marte | purificação ×2; pureza ×1,2; sala limpa ×2; internet ×3; refrigeração ×0,1 | 200 s de céu limpo (×1,1) e 40 s de tempestade (×0,5) |
| Europa | extração ×2,5; RAM ×1,5; energia ×2,5; refrigeração ×0,05 | não |
| Mercúrio | forno ×0,2; clock ×1,3; energia ×0,2; refrigeração ×6 | não |

- **Decisão: os mundos mudam preços, e não fórmulas.** Assim o que se aprendeu numa era continua valendo, e o que muda é a estratégia. O card mostra o preço diferente e o motivo físico.
- **Decisão: a média do claro com o escuro é sempre ×1.** A noite muda o ritmo, e não a duração da era. No tempo fora, a produção conta pela média.
- **Decisão: fora da Terra, a rota termina na Era 7, IA.** Refazer as 12 eras quatro vezes daria mais de 13 horas repetidas. Com 8 eras, um mundo leva umas 2 h 30 min sem Laboratório, e menos com ele.
- Os dados do mapa (gravidade, Sol, temperatura, luz e viagem) são os reais, arredondados.

O simulador joga a rota de cada mundo com o Laboratório vazio, que é o pior caso (`npm run sim -- marte`). As metas são mais largas que na Terra: nenhuma espera maior que 240 s e eras de 9 a 26 min.

| Mundo | Era mais lenta | Era mais rápida |
|---|---|---|
| Lua | Processador, 19,2 min | Transistor, 15,4 min |
| Marte | Matéria-prima, 26,0 min (a maior espera, 149 s) | IA, 16,6 min |
| Europa | Matéria-prima, 19,5 min | IA, 16,6 min |
| Mercúrio | Processador, 23,2 min | Matéria-prima e IA, 16,6 min |

O `worlds/pacing.test.ts` confere isso no CI, para as eras que cada mundo muda.

### A Partida

- `canDepart` é verdade quando a última era do mundo está completa. A tela **se abre sozinha uma vez** (o marcador `<era>.departSeen`) e, depois, a saída espera no mercado, como nas outras eras.
- `depart` guarda a colônia (os níveis, as peças de cada era e o tempo), dá 60 patentes, zera a rota e muda o mundo. O Laboratório, as patentes e as colônias ficam.
- Os destinos são os mundos **sem** colônia. Com os cinco feitos, qualquer um pode ser refeito.
- **Decisão: uma segunda passagem só troca a colônia se ela sair melhor.** Repetir um mundo nunca piora nada.

### Colônias e patentes (`worlds/balance.ts`)

Uma colônia faz `1 × qualidade × (1 + antenas × outras colônias)` patentes por minuto. A **qualidade** é a **média geométrica** dos bônus que as peças levaram de era em era.

- **Decisão: média geométrica, e não a comum.** É a conta que o SPEC usa para resumir um processador em um número. Numa média comum, uma peça ×5 esconderia nove peças ×1; na geométrica, dobrar qualquer uma das peças vale o mesmo.
- **Decisão: as patentes não têm o limite de 2 h.** As colônias não dependem do computador do jogador estar ligado. O teto é de 30 dias, para um relógio errado não estragar o save.

### O Laboratório

| Item | Níveis (patentes) | Efeito |
|---|---|---|
| **No-break** | 20, 60, 180, 500 | o tempo fora conta até 2 → 4 → 8 → 12 → 24 h |
| **Projetos prontos** | 40 | cada era já começa com a primeira peça |
| **Ferramentas melhores** | 30, 75, 180, 450, 1.100, 2.700 | produção ×1,5 · ×2,25 · ×3,4 · ×5 · ×7,5 · ×11 |
| **Comprador automático** | 80, 240, 700 | uma compra a cada 10 → 5 → 2 s |
| **Rede interplanetária** | 100, 250, 600, 1.500 | cada colônia ganha +10% → +50% por colônia ligada a ela (só aparece com duas) |

- O **No-break** é o upgrade que o Eduardo pediu na v0.1 para o limite de 2 h.
- **Decisão: o comprador automático pula as peças que baixam a produção agora** para melhorar depois (um wafer mais puro, a Lua como destino). Essas são escolhas, e escolhas ficam com o jogador. Ele tem um interruptor na tela do Laboratório.

### As telas e as animações

| Tela | Arquivo | O que se mexe |
|---|---|---|
| Mapa dos mundos, Laboratório e Partida | `ui/WorldMap.svelte` | os planetas giram em volta do Sol, com os anos na proporção certa; as colônias transmitem ondas de rádio |
| Viagem | `ui/Voyage.svelte` | a nave vai de um mundo ao outro (5,2 s, com botão "Pular") |
| Visita | `ui/ColonyVisit.svelte` | o desenho de cada era como ficou, animado e sem compras |
| Etiqueta do mundo | `ui/WorldTag.svelte` | o mostrador do claro e do escuro; poeira na tempestade, estrelas na noite lunar |

- A etiqueta fica ao lado dos botões de cima. A primeira versão ficava embaixo do contador e cruzava o desenho do Processador.
- Com "reduzir animações", o mapa fica parado e não há viagem: o mundo novo aparece direto.
- **Decisão: a lua Europa gira mais devagar no mapa** do que na vida real. Com a volta de verdade, de 3,5 dias, ela seria um borrão.

### O save, versão 3

`MIGRATIONS[2]` acrescenta `planet: 'terra'`, `planetSeconds`, `colonies`, `patents` e `lab`. Quem já jogava continua exatamente onde estava, na Terra. Um mundo ou um item que o jogo não conhece é descartado na leitura (`normalizeGame`), em vez de quebrar o save.

**Testes:** `worlds/logic.test.ts`, `worlds/motion.test.ts` e `worlds/pacing.test.ts` (as regras, o mapa e o ritmo) e `e2e/worlds.spec.ts` (a Partida, a viagem, os preços, o dia e a noite, o Laboratório, o relatório, a visita, o fim da rota, o mapa parado com "reduzir animações" e o celular).

## 31. A revisão final (1.0.1)

Com a rota completa, o jogo inteiro passou por uma revisão de funcionalidades e de animações. O que ela deixou no código:

### Toda compra aparece no desenho (`ui/EraDrawing.svelte`, `ui/purchase-highlight.ts`)

Cada era já tinha as animações dela, mas da Era 4 em diante muitas compras só trocavam um número, sem nenhum sinal. Agora há uma reação única para o jogo todo: **o que a compra mudou no desenho reaparece em 0,7 s,** como se tivesse acabado de ser escrito.

- O `EraDrawing` embrulha o desenho da era (o grande e o da janelinha) e observa o DOM com um `MutationObserver`. Logo depois de uma compra, a fila do observador tem exatamente o que ela mudou. É como ler o log de escrita do banco (o WAL) em vez de cada tabela avisar que mudou: nenhuma era precisou de código novo.
- Peças com entrada própria (o cache cortado no filme, a linha que se desenha) ficam com a delas.
- Segurar o botão de comprar não faz piscar: o mesmo elemento só reage de novo depois de 0,7 s.
- Com "reduzir animações", nada acontece.

### Um jogador que não calcula (`sim/casual.ts`)

O simulador de ritmo joga cada era **bem** e **sozinha**, sem as peças das anteriores. Faltava a outra ponta: alguém que compra a peça mais barata assim que dá, e leva de era em era o que fez de verdade. Ele achou dois problemas que o simulador não via:

- **a Era 5 levava 76 min** para quem enchia o escritório sem melhorar o servidor (seção 23: a trava);
- **a Era 6 acabava em 5 min,** porque o SLA chegava sempre no máximo (seção 24: o SLA e os custos).

Agora é um teste permanente (`casual.test.ts`): nos cinco mundos, nenhuma era pode travar, nem levar menos de 8 ou mais de 50 minutos para esse jogador.

O **Comprador automático** do Laboratório é outra coisa: ele deixa para o jogador as peças que baixam a produção agora em troca de algo depois (um wafer mais puro, a Lua). Por isso ele ajuda, mas não termina a Era 0 sozinho. **Decisão:** ficou assim de propósito.

### Os testes de animação (`e2e/animations.spec.ts`)

Um teste por era, num navegador de verdade:

| O que confere | Como |
|---|---|
| o clique mexe no desenho | uma animação nova começa |
| os laços rodam e movem a imagem | mais de 3 laços, e duas fotos diferentes |
| os laços não recomeçam a cada tick | os mesmos laços depois de 1 s |
| cada peça à venda mostra que foi comprada | um nível a mais de cada uma, uma por uma |
| "reduzir animações" para tudo | zero animações, compras incluídas, e duas fotos iguais |

Mais um teste passa pelas 12 eras no celular.

## 32. Decisões combinadas

| Decisão | Escolha |
|---|---|
| Registradores no começo não têm efeito | **1a:** só aparecem quando a eficiência cai abaixo de 95% |
| Botão Janelinha no navegador | **2a:** janela flutuante (Document Picture-in-Picture), com troca de layout na mesma aba como alternativa |
| Pipeline de 1 a 5 etapas | só o IF desenhado no começo; ID, EX, MEM e WB tracejados |
| Registradores de 1 a 32 | 8 caixas (R0–R7); 16 e 32 viram bancos empilhados atrás, para cima e para a esquerda, com a anotação "×2" ou "×4" |
| Largura de 4 a 64 bits | uma linha a mais no barramento por nível |
| Tela | desenho em 1280×800 escalado para caber; abaixo de 700 px, janelinha |
| Tela "Em breve: Cache" | pode ser fechada; o jogo continua |
| Clique no cristal | liberado o jogo todo, vale `max(1, 0,1 s de produção)` |
| Commits | Conventional Commits em inglês |
| Caminho do site | `/idle-pipeline/` também no `npm run dev` (igual ao GitHub Pages) |
| Rota do jogo | 12 eras em 4 atos ([ROTA.md](design/ROTA.md)), construídas em ordem; transição obrigatória escolhida pelo jogador |
| Moeda da Era 0 | silício em gramas; pureza e diâmetro como aproveitamento |
| Bônus do wafer no Processador | ×1,25 por nove acima de 9 × (diâmetro ÷ 300)² |
| Save da v0.1 | migra e continua no Processador; para jogar a Era 0, "Apagar o progresso" |
| Autoria dos commits | no nome do Eduardo, com o Claude como coautor |
| Era 1 | tamanho do circuito × rendimento; o stepper usa sozinho a máscara que mais rende |
| O wafer da Era 0 | vale na Era 1 (pureza → defeitos, diâmetro → cópias); o Processador recebe a peça da Era 1, e quem já está nele mantém o bônus do wafer |
| A peça da Era 1 | o processo (µm): ×1,25 no Processador por lente além de 3 µm |
| Tape-out | no memory wall (eficiência < 40%); o "?" continua como aviso aos 60% |
| A peça da Era 2 | o processador: a largura dá o tamanho da palavra, e cada nível de clock depois do wall vale ×1,25 na Era 3 |
| Era 3 | tempo médio de acesso (soma por nível), Clock da memória sem fim, caches L1–L3, os "3 Cs"; moeda em bytes |
| Fim da Era 3 na v0.4 | L3 e tempo médio ≤ 1,5 ciclo → "Em breve: Computador" |
| Primeiro boot | no fim da Era 3 (o mesmo momento); a peça é o tempo médio de acesso: ×(1,5 ÷ tempo médio)² de velocidade na Era 4 |
| Era 4 | multiprogramação, 1 − pⁿ; programas sem fim com a Lei de Wirth; SO de 1 → 2 → 4 → 8 programas; visual em placa de circuito escura |
| Fim da Era 4 na v0.5 | compilador e utilização ≥ 90% → "Em breve: Rede local" |
| Fim da rota | a Partida leva a outro mundo; os outros quatro mundos terminam na IA; com os cinco feitos, qualquer um pode ser refeito |
| Os mundos | mudam preços, e não fórmulas; a média do claro com o escuro é ×1 |
| Trava da Era 5 (1.0.1) | o que deixaria o servidor ou o cabo acima de 98% não fica à venda |
| SLA da Era 6 (1.0.1) | ×√(0,1 ÷ (1 − satisfação)), de ×1 a ×2, com os custos da era refeitos |
| Patentes | 1 por minuto × a média geométrica das peças; 60 ao fundar; sem o limite de 2 h |
