# Rota do jogo: da areia às estrelas

> **Status:** proposta em discussão (dez/2026). Quando for aprovada, substitui as partes de fases, prestígio e roadmap do [PROMPT.md](PROMPT.md) original. A Fase 1 (v0.1) continua valendo como está.

## A ideia em uma frase

Cada era é um jogo idle diferente numa escala maior. Tu começas cavando areia e terminas saindo da Terra. **O que tu constróis numa era vira uma peça da era seguinte**, e a câmera se afasta, como no filme *Powers of Ten* (1977) ou no *Universal Paperclips*.

## O que muda em relação ao plano original

| | Plano original (PROMPT.md) | Rota nova |
|---|---|---|
| Fases | 4 fases que se somam: CPU, Cache, RAM, Datacenter | **Eras** que se sucedem: cada uma é um jogo novo, com o mesmo núcleo idle e outro tema |
| Fases anteriores | Continuam no mercado (o Clock continua sendo comprado) | **Ficam prontas e congeladas.** A peça construída vira uma entrada da era seguinte |
| Prestígio | Tape-out no fim de tudo: recomeça no papel com Patentes | **Duas camadas:** a transição de era é obrigatória para avançar, e os **planetas** são o prestígio de verdade |
| Tape-out | Nome do prestígio | Nome da transição **Processador → Memória**: na vida real, é quando o projeto do chip vai para a fábrica |
| Fim | Rodar a IA | Sair da Terra e recomeçar em outro planeta |
| Conceito visual | "Do papel ao silício" | **"Da areia às estrelas"**. O "do papel ao silício" continua sendo a história do chip, dentro dele |

## Pilares

1. **Zoom out a cada era.** O que tu construíste vira uma peça pequena na tela seguinte. O processador da Era 1 aparece como um bloco na placa da Era 2. A régua cresce a cada era.
2. **Cada era começa à mão.** "Tu és a pá", "tu és o clock"… até a primeira automação. É a assinatura do jogo: a cada escala, tu sentes a máquina antes de ela trabalhar sozinha.
3. **Cada era termina num gargalo real**, e esse gargalo aponta a próxima escala, como o memory wall aponta a memória. Cada era ensina um conceito de verdade.
4. **A transição é obrigatória, mas tu escolhes o momento.** Tu podes ir para a próxima era assim que o gargalo aparece, ou ficar mais um pouco para levar uma peça melhor. É a decisão clássica de prestígio ("vale a pena esperar?"), só que com sentido físico.
5. **Planetas são o prestígio.** Ao sair da Terra, tu recomeças na Era 0 de outro planeta, com regras um pouco diferentes. O planeta anterior não some: vira uma colônia.

## A rota na Terra

| Era | Escala (régua) | Começo à mão | O que se constrói | Conceito real | Gargalo que leva à próxima | Transição |
|---|---|---|---|---|---|---|
| **0. Matéria-prima** | 1 mm (grão de areia na lupa) | tu és a pá | areia → silício → lingote → wafer | pureza ("nove noves"), Czochralski | wafers perfeitos e nada para gravar neles | **Primeiro wafer** |
| **1. Processador** ✅ (v0.1) | 1 cm | tu és o clock | clock, pipeline, registradores, largura, previsor, superescalar | frequência × IPC, memory wall | a CPU passa o tempo esperando a memória | **Tape-out** |
| **2. Memória** | 10 cm (o chip e as memórias em volta) | tu és o barramento (levas os dados à mão) | cache L1–L3, associatividade, LRU, prefetcher, RAM, canais | hierarquia de memória, tempo médio de acesso | o computador não guarda nem roda programas grandes | **Primeiro boot** |
| **3. Computador** | 1 m | tu és o usuário (cada clique roda um programa) | placa, armazenamento (HD → SSD), GPU, sistema operacional, programas (Calculadora → IA) | E/S, paralelismo, programas | um programa grande demais para uma máquina | **Deploy** |
| **4. Datacenter** | 100 m | tu ligas os cabos | racks, rede interna, refrigeração, energia | Lei de Amdahl, calor, energia | o prédio não aguenta mais energia e calor | **Conexão** |
| **5. Planeta** | 10 000 km | tu acendes as cidades | rede global, cabos submarinos, satélites, usinas, energia orbital | latência da luz, escala de Kardashev | a Terra chega no limite de energia | **Lançamento** |

São 6 eras, que dão umas 2,5 a 3 h de jogo ativo na Terra (20 a 30 min por era), mais o tempo idle. Fiz menos eras do que as ideias permitem de propósito, porque cada era é um jogo com visual próprio, e isso é muito trabalho. Dá para crescer depois.

## Como funciona a transição de era

1. **Requisito:** o gargalo da era foi atingido. Na Era 1, é a eficiência da memória abaixo de 40%, o ponto em que a v0.1 mostra "Em breve: Cache".
2. **O botão de transição aparece**, com o nome real (Tape-out). Ele mostra o que tu vais levar: "Teu processador: 5,4 MHz, IPC 3,3, 64 bits".
3. **Tu escolhes quando apertar.** Ficar mais tempo melhora a peça, mas o gargalo faz cada melhoria render menos. Por isso, em algum momento, vale seguir.
4. **Cerimônia:** uma tela como o "Em breve" da v0.1, mas de verdade. O desenho encolhe, a câmera se afasta e a era nova começa à mão.
5. **A peça congelada vira entrada da era seguinte.** Exemplo: na Era 2 (Memória), a frequência e o IPC do processador que tu fizeste entram na fórmula. Um processador mais rápido produz mais, mas também sofre mais com a memória lenta. A peça é o bônus, com sentido físico, e não um "+10%" abstrato.

A transição é **só de ida dentro de um planeta**. Para não frustrar quem foi cedo demais, o requisito garante uma peça mínima decente, e o próximo planeta é a chance de fazer melhor.

## Planetas: o prestígio de verdade

Ao sair da Terra, tu chegas a um planeta novo e recomeças na Era 0. A resposta para a tua dúvida ("resetar ou desbloquear?") é **as duas coisas**:

- **Recomeça:** o planeta novo começa da areia (ou do equivalente dele).
- **Desbloqueia:** o planeta anterior vira uma **colônia** no mapa da galáxia. Ela continua produzindo sozinha um pouco de uma meta-moeda (**Patentes**, do design original), e tu podes visitá-la para ver o que construíste. Essa é a "volta para a Terra": ela fica lá, produzindo e guardando a tua história, sem tu precisares jogar dois planetas ao mesmo tempo.
- **Laboratório:** as Patentes compram bônus permanentes que valem em todos os planetas, como o **No-break** (aumenta o limite offline), compra automática, começar as eras com alguma peça pronta, etc.

**Cada planeta muda uma regra, de preferência com física de verdade:**

| Planeta | Diferença | Efeito no jogo |
|---|---|---|
| Lua | sem atmosfera; dia de 14 dias terrestres | refrigeração fácil, energia solar que liga e desliga |
| Marte | areia rica em ferro, frio, tempestades de poeira | a Era 0 é mais difícil, os datacenters esfriam de graça |
| Europa (lua de Júpiter) | gelo e pouca luz do Sol | refrigeração quase infinita, energia escassa |
| Mercúrio | calor extremo, muito Sol | energia sobrando, refrigeração caríssima |

**Um gargalo novo e muito didático entre planetas:** a luz leva de 3 a 22 minutos entre a Terra e Marte, então colônias distantes não conversam em tempo real. Isso pode virar a mecânica do fim de jogo (computação interplanetária).

## Visual por era (proposta)

A régua cresce e o meio do desenho muda com a escala, sempre com "o círculo" (lupa, ocular, janela) e a cruz de alinhamento:

| Era | Direção visual | Paleta |
|---|---|---|
| 0. Matéria-prima | caderno de campo de geologia: papel kraft, carvão, amostras em saquinhos | nova |
| 1. Processador | lápis no papel ✅ | `#F4F0E6` `#3A3936` |
| 2. Memória | filme *rubylith* na mesa de luz (do design original) | `#FBFAF5` `#C42B2B` `#E9958D` `#1E1B18` |
| 3. Computador | sala amarela de litografia, a placa sendo fabricada (do design original) | `#F2C230` `#5B2DD6` `#C9CCD4` `#2B2108` |
| 4. Datacenter | a sala escura com LEDs, com as cores de silício do design original | `#07080A` `#E7C04A` `#D9468F` `#3FC1B0` `#6C7BFF` |
| 5. Planeta | a Terra à noite vista do espaço, com as luzes das cidades | nova |

As quatro direções do `estetica-fases.dc.html` são todas aproveitadas, só mudam de lugar.

## Ordem de construção

| Versão | O que entra | Por quê nessa ordem |
|---|---|---|
| **v0.2** | O **núcleo de eras** (estado por era, transição, peça congelada) + o **Tape-out** + a **Era 2, Memória** | A Era 1 já existe, então dá para testar o conceito novo da transição logo |
| **v0.3** | **Era 0, Matéria-prima** (o novo começo do jogo) | Muda a abertura, então vem depois de a transição estar testada. Os saves antigos ganham migração |
| **v0.4** | **Era 3, Computador** | |
| **v0.5** | **Era 4, Datacenter** | |
| **v0.6** | **Era 5, Planeta** e a saída da Terra | |
| **v1.0** | **Planetas** (prestígio), colônias e Laboratório | Fecha o ciclo |
| Depois | app de janelinha (Tauri), inglês, som, eventos (raio cósmico, ECC…), mais planetas | |

Antes de cada era, uma conversa de design como a da v0.1 (visual, peças e números) e o simulador ajustando o ritmo.

## O que muda no código

A arquitetura de fases como módulos continua. Muda o que fica em volta delas:

- **Estado por era:** hoje há uma moeda (`instructions`) e um mapa de níveis. Passa a haver a era atual, a moeda de cada era e os **resultados congelados** das eras terminadas. Exemplo: `{ cpu: { clockHz, ipc, multiplier } }`.
- **`PhaseModule` → `EraModule`**, com três coisas novas:
  - `requirement`: o gargalo que libera a transição.
  - `result(state)`: a peça que a era entrega.
  - `applyInputs(results)`: como as peças das eras anteriores entram na fórmula.
- **Planeta:** um modificador de regras aplicado como mais uma camada no `applyStats`, igual às fases. As colônias e as Patentes ficam num estado à parte, que sobrevive ao recomeço.
- **Save:** migração da versão 1 para a 2. Quem está na v0.1 continua na Era 1 com tudo o que já tinha.
- **Simulador:** joga cada era e decide quando fazer a transição. As metas passam a ser por era (~20–30 min).
- **v0.1:** o card "?" e a tela "Em breve: Cache" dão lugar ao botão **Tape-out** e à transição de verdade.

## Riscos e como evitar

| Risco | Como evitar |
|---|---|
| Escopo: cada era é um jogo com visual próprio | Começar com 6 eras, uma por versão, e só aumentar se o ritmo pedir |
| Ir cedo demais e ficar com uma peça fraca | O requisito garante uma peça mínima; a tela de transição mostra o que tu vais levar; o próximo planeta é a chance de fazer melhor |
| O tema didático (arquitetura de computadores) se diluir nas eras grandes | Toda era ancorada num conceito real: Amdahl no datacenter, latência da luz no planeta, energia e calor no fim |
| Visual perder a unidade entre eras muito diferentes | Elementos fixos em todas as eras: o círculo, a cruz de alinhamento, a régua que cresce e o "tu és…" no começo |

## Decisões em aberto

1. **Aprovar a rota em geral:** eras sucessivas com zoom out, transição obrigatória e planetas como prestígio.
2. **Planetas:** recomeço + colônia que produz Patentes + Laboratório (o híbrido proposto)? Ou outra forma?
3. **Lista de eras:** as 6 acima, ou mudar ou juntar alguma?
4. **Ordem:** v0.2 com o núcleo de eras + Memória, e a Era 0 na v0.3? Ou a Era 0 primeiro?
5. **Visual da Era 3:** reaproveitar a sala amarela ou criar algo novo (placa de circuito)?
