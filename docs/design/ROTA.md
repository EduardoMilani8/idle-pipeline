# Rota do jogo: da areia às estrelas

> **Status:** aprovada (dez/2026): 12 eras em 4 atos com zoom out, transição obrigatória, planetas como prestígio e 15 a 20 min por era (ajustados jogando). A construção segue a ordem das eras, começando pelo Ato I. Esta rota substitui as partes de fases, prestígio e roadmap do [PROMPT.md](PROMPT.md) original; a Fase 1 (v0.1) continua valendo como está.

## A ideia em uma frase

Cada era é um jogo idle diferente numa escala maior. Tu começas cavando areia e terminas saindo da Terra. **O que tu constróis numa era vira uma peça da era seguinte**, e a câmera se afasta, como no filme *Powers of Ten* (1977) ou no *Universal Paperclips*.

## O que muda em relação ao plano original

| | Plano original (PROMPT.md) | Rota nova |
|---|---|---|
| Fases | 4 fases que se somam: CPU, Cache, RAM, Datacenter | **12 eras em 4 atos** que se sucedem: cada uma é um jogo novo, com o mesmo núcleo idle e outro tema |
| Fases anteriores | Continuam no mercado (o Clock continua sendo comprado) | **Ficam prontas e congeladas.** A peça construída vira uma entrada da era seguinte |
| Prestígio | Tape-out no fim de tudo: recomeça no papel com Patentes | **Duas camadas:** a transição de era é obrigatória para avançar, e os **planetas** são o prestígio de verdade |
| Tape-out | Nome do prestígio | Nome da transição **Processador → Memória**: na vida real, é quando o projeto do chip vai para a fábrica |
| Fim | Rodar a IA | Sair da Terra e recomeçar em outro planeta |
| Conceito visual | "Do papel ao silício" | **"Da areia às estrelas"**. O "do papel ao silício" continua sendo a história do chip, dentro dele |

## Pilares

1. **Zoom out a cada era.** O que tu construíste vira uma peça pequena na tela seguinte. O processador da Era 2 aparece como um bloco na placa da Era 3. A régua cresce a cada era.
2. **Cada era começa à mão.** "Tu és a pá", "tu és o clock"… até a primeira automação. É a assinatura do jogo: a cada escala, tu sentes a máquina antes de ela trabalhar sozinha.
3. **Cada era termina num gargalo real**, e esse gargalo aponta a próxima escala, como o memory wall aponta a memória. Cada era ensina um conceito de verdade.
4. **A transição é obrigatória, mas tu escolhes o momento.** Tu podes ir para a próxima era assim que o gargalo aparece, ou ficar mais um pouco para levar uma peça melhor. É a decisão clássica de prestígio ("vale a pena esperar?"), só que com sentido físico.
5. **Planetas são o prestígio.** Ao sair da Terra, tu recomeças na Era 0 de outro planeta, com regras um pouco diferentes. O planeta anterior não some: vira uma colônia.

## A rota na Terra: 12 eras em 4 atos

Indo de 10 em 10 na escala, sem saltos grandes, cabem 12 eras. Elas se agrupam em **4 atos**, e cada ato tem uma linguagem visual própria. Assim uma era nova do mesmo ato aproveita o estilo das outras e não precisa de um visual do zero.

### Ato I: O chip (do papel ao silício)

| Era | Escala | Começo à mão | O que se constrói | Conceito real | Gargalo que leva à próxima | Transição |
|---|---|---|---|---|---|---|
| **0. Matéria-prima** ✅ (v0.2) | 1 mm (grão de areia na lupa) | tu és a pá | areia → silício → lingote → wafer | pureza ("nove noves"), cristal de Czochralski | o wafer está pronto, mas liso: falta gravar os transistores | **Primeiro wafer** |
| **1. Transistor** ✅ (v0.3) | 10 µm | tu és o interruptor (cada clique liga e desliga) | transistor → portas lógicas (NOT, NAND) → somador → flip-flop → ULA | lógica booleana, "tudo sai da NAND", Lei de Moore | milhares de portas soltas precisam de alguém que as coordene: um processador | **Circuito integrado** |
| **2. Processador** ✅ (v0.1) | 1 cm | tu és o clock | clock, pipeline, registradores, largura, previsor, superescalar | frequência × IPC, memory wall | a CPU passa o tempo esperando a memória | **Tape-out** |
| **3. Memória** ✅ (v0.4) | 10 cm | tu és o barramento (levas os dados à mão) | cache L1–L3, associatividade, LRU, prefetcher, RAM, canais | hierarquia de memória, tempo médio de acesso | ao desligar, tudo se perde, e os programas não cabem | **Primeiro boot** |

### Ato II: A máquina

| Era | Escala | Começo à mão | O que se constrói | Conceito real | Gargalo que leva à próxima | Transição |
|---|---|---|---|---|---|---|
| **4. Computador** ✅ (v0.5) | 1 m | tu és o usuário (cada clique roda um comando) | placa-mãe, armazenamento (fita → disquete → HD → SSD), sistema operacional, GPU, programas (Calculadora → Compilador) | entrada e saída, disco lento, escalonamento | o computador sozinho não fala com ninguém | **Conexão** |
| **5. Rede local** ✅ (v0.6) | 10 m (um escritório) | tu és o pacote (cada clique leva um pacote) | cabos, hub → switch → roteador, servidor, modem discado → banda larga | pacotes, largura de banda × latência, TCP/IP | gente demais acessando um servidor de escritório | **Online** |
| **6. Datacenter** ✅ (v0.7) | 100 m | tu ligas os cabos | racks, virtualização, rede interna, refrigeração, energia | Lei de Amdahl, calor, eficiência de energia (PUE) | um treino de IA precisa de milhares de máquinas trabalhando juntas | **Deploy** |
| **7. Inteligência artificial** ✅ (v0.8) | 1 km (um campus de GPUs) | tu ajustas os pesos (cada clique é um passo de treino) | GPUs, interconexão, precisão numérica (FP32 → FP8), dados, parâmetros | treino, paralelismo massivo, a curva de erro descendo | o treino consome a energia de uma cidade inteira | **Treino concluído** |

### Ato III: A rede

| Era | Escala | Começo à mão | O que se constrói | Conceito real | Gargalo que leva à próxima | Transição |
|---|---|---|---|---|---|---|
| **8. Cidade** ✅ (v0.9) | 10 km | tu acendes os postes | fibra óptica, torres 4G → 5G, sensores, rede elétrica inteligente, usinas | latência da última milha, computação de borda (*edge*) | os dados precisam atravessar o país | **Cidade conectada** |
| **9. Continente** ✅ (v0.10) | 1 000 km | tu és o sinal na fibra | backbone, regiões da nuvem, CDN, replicação | velocidade da luz na fibra (5 µs por km), consistência (teorema CAP) | os oceanos separam os continentes | **Cabo submarino** (o primeiro, de 1858) |
| **10. Planeta** ✅ (v0.11) | 10 000 km | tu acendes as cidades vistas do espaço | cabos submarinos, constelações de satélites, energia global (solar, fusão) | latência global, escala de Kardashev | a Terra chega no limite de energia e calor | **Órbita** |

### Ato IV: O espaço

| Era | Escala | Começo à mão | O que se constrói | Conceito real | Gargalo que leva à próxima | Transição |
|---|---|---|---|---|---|---|
| **11. Órbita** ✅ (v0.12) | 100 000 km | tu és o foguete (cada clique é um lançamento) | satélites, estações, datacenters em órbita, base na Lua | órbita baixa × geoestacionária (latência de 240 ms), radiação que vira bits (e o ECC que corrige) | os recursos da Terra não bastam: hora de partir | **Partida**, e o próximo planeta |

**Duração:** com 12 eras, cada uma deveria durar de **15 a 20 min** de jogo ativo, não 20 a 30. A Terra inteira fica em umas 3,5 a 4 h, mais o tempo idle.

### Se o escopo apertar

Dá para juntar eras sem quebrar a escada: Transistor dentro da Matéria-prima, IA dentro do Datacenter e Continente dentro do Planeta. Isso volta a 9 eras.

### Banco de ideias (não entraram, mas podem voltar)

- **Energia** como era própria (hidrelétrica → nuclear → solar → fusão). Hoje ela aparece como gargalo em várias eras.
- **Celular e dispositivos** (bateria, sistema em um chip, sem fio). Encaixaria como evento ou peça na Cidade.
- **Supercomputador** separado do Datacenter (FLOPS, exaescala).
- **Segurança e criptografia**: ataques como eventos na Rede local e no Continente.
- **Elevador espacial** como peça final da Órbita.

## Como funciona a transição de era

1. **Requisito:** o gargalo da era foi atingido. No Processador, é a eficiência da memória abaixo de 40%, o ponto em que a v0.1 mostra "Em breve: Cache".
2. **O botão de transição aparece**, com o nome real (Tape-out). Ele mostra o que tu vais levar: "Teu processador: 5,4 MHz, IPC 3,3, 64 bits".
3. **Tu escolhes quando apertar.** Ficar mais tempo melhora a peça, mas o gargalo faz cada melhoria render menos. Por isso, em algum momento, vale seguir.
4. **Cerimônia:** uma tela como o "Em breve" da v0.1, mas de verdade. O desenho encolhe, a câmera se afasta e a era nova começa à mão.
5. **A peça congelada vira entrada da era seguinte.** Exemplo: na Memória, a frequência e o IPC do processador que tu fizeste entram na fórmula. Um processador mais rápido produz mais, mas também sofre mais com a memória lenta. A peça é o bônus, com sentido físico, e não um "+10%" abstrato.

A transição é **só de ida dentro de um planeta**. Para não frustrar quem foi cedo demais, o requisito garante uma peça mínima decente, e o próximo planeta é a chance de fazer melhor.

## Planetas: o prestígio de verdade ✅ (v1.0)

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

Como ficou na v1.0, com os números: ARQUITETURA, seção 30. A rota inteira só existe na Terra; nos outros mundos ela termina na Era 7, IA.

**Um gargalo novo e muito didático entre planetas** (ideia para depois da v1.0)**:** a luz leva de 3 a 22 minutos entre a Terra e Marte, então colônias distantes não conversam em tempo real. Isso pode virar a mecânica do fim de jogo (computação interplanetária).

## Visual por ato

Cada ato tem uma linguagem. As eras do mesmo ato variam dentro dela:

| Ato | Linguagem | Eras |
|---|---|---|
| **I. O chip** | os meios em que um chip é feito (o "do papel ao silício" original) | 0: caderno de campo de geologia (kraft, carvão) ✅ · 1: **sala amarela**, a luz UV gravando os transistores (original) ✅ · 2: **lápis no papel** ✅ · 3: **rubylith** na mesa de luz (original) ✅ |
| **II. A máquina** | plantas técnicas | 4: placa de circuito (verde da máscara de solda e cobre) ✅ · 5: planta baixa em cianotipia (azul) ✅ · 6: sala escura com LEDs, nas cores de silício "sob a lente" (original) ✅ · 7: papel milimetrado com a curva de erro do treino ✅ |
| **III. A rede** | cartografia | 8: mapa da cidade ✅ · 9: mapa do continente com as rotas de fibra ✅ · 10: a Terra à noite vista do espaço ✅ |
| **IV. O espaço** | carta celeste | 11: órbitas e trajetórias ✅ |

Os elementos fixos em todas as eras são:
- **o círculo**, que cresce junto com a escala: lupa → ocular → janela → globo → órbita;
- **a cruz de alinhamento**;
- **a régua que cresce**;
- **o "tu és…"** no começo de cada era.

As quatro direções do `estetica-fases.dc.html` são todas aproveitadas no Ato I e no Ato II.

**Painel do Ato I** (paletas, desenho principal e "tu és…" de cada era): [estetica-ato-1.png](referencias/estetica-ato-1.png) · fonte em [estetica-ato-1.html](referencias/estetica-ato-1.html). A paleta de cada era é definida assim, num painel aprovado antes de a era ser construída, com o contraste do texto conferido (mínimo 4,5:1).

## Ordem de construção

| Versão | O que entra |
|---|---|
| **v0.2** ✅ | O **núcleo de eras** (estado e moeda por era, transição, peça congelada, migração do save) + a **Era 0, Matéria-prima** (o novo começo do jogo). Enquanto o Transistor não existe, o "Primeiro wafer" leva direto ao Processador |
| **v0.3** ✅ | **Era 1, Transistor** |
| **v0.4** ✅ | **Era 3, Memória**, com o **Tape-out** saindo do Processador. **Fecha o Ato I** |
| **v0.5** ✅ | **Era 4, Computador**, com o **Primeiro boot** saindo da Memória. **Abre o Ato II** |
| **v0.6** ✅ | **Era 5, Rede local**, com a **Conexão** saindo do Computador |
| **v0.7** ✅ | **Era 6, Datacenter**, com o **Online** saindo da Rede local |
| **v0.8** ✅ | **Era 7, IA**, com o **Deploy** saindo do Datacenter. **Fecha o Ato II** |
| **v0.9** ✅ | **Era 8, Cidade**, com o **Treino concluído** saindo da IA. Abre o Ato III |
| **v0.10** ✅ | **Era 9, Continente**, com a **Cidade conectada** saindo da Cidade |
| **v0.11** ✅ | **Era 10, Planeta**, com o **Cabo submarino** saindo do Continente. **Fecha o Ato III** |
| **v0.12** ✅ | **Era 11, Órbita**, com a **Órbita** saindo do Planeta. Abre o Ato IV |
| **v1.0** ✅ | **Planetas** (prestígio), colônias e Laboratório. **A rota está completa** |
| Depois | app de janelinha (Tauri), inglês, som, eventos, mais planetas |

Antes de cada era, uma conversa de design como a da v0.1 (visual, peças e números) e o simulador ajustando o ritmo.

## O que muda no código

A arquitetura de fases como módulos continua. Muda o que fica em volta delas:

- **Estado por era:** hoje há uma moeda (`instructions`) e um mapa de níveis. Passa a haver a era atual, a moeda de cada era e os **resultados congelados** das eras terminadas. Exemplo: `{ cpu: { clockHz, ipc, multiplier } }`.
- **`PhaseModule` → `EraModule`**, com três coisas novas:
  - `requirement`: o gargalo que libera a transição.
  - `result(state)`: a peça que a era entrega.
  - `applyInputs(results)`: como as peças das eras anteriores entram na fórmula.
- **Planeta:** um modificador de regras aplicado como mais uma camada no `applyStats`, igual às fases. As colônias e as Patentes ficam num estado à parte, que sobrevive ao recomeço.
- **Save:** migração da versão 1 para a 2. Quem está na v0.1 continua no Processador com tudo o que já tinha.
- **Simulador:** joga cada era e decide quando fazer a transição. As metas passam a ser por era (~20–30 min).
- **v0.1:** o card "?" e a tela "Em breve: Cache" dão lugar ao botão **Tape-out** e à transição de verdade.

## Riscos e como evitar

| Risco | Como evitar |
|---|---|
| Escopo: 12 eras, cada uma um jogo novo | Uma linguagem visual por ato (eras do mesmo ato reaproveitam o estilo); uma era por versão; dá para juntar eras e voltar a 9 |
| Ir cedo demais e ficar com uma peça fraca | O requisito garante uma peça mínima; a tela de transição mostra o que tu vais levar; o próximo planeta é a chance de fazer melhor |
| O tema didático (arquitetura de computadores) se diluir nas eras grandes | Toda era ancorada num conceito real: Amdahl no datacenter, latência da luz no planeta, energia e calor no fim |
| Visual perder a unidade entre eras muito diferentes | Elementos fixos em todas as eras: o círculo, a cruz de alinhamento, a régua que cresce e o "tu és…" no começo |

## Decisões

1. **Painel do Ato I:** aprovado (dez/2026).
2. **Era 0:** a linha de produção limitada pela etapa mais lenta, aprovada e construída na v0.2. Moeda em gramas de silício; pureza e diâmetro como aproveitamento; o wafer vale ×1,25 por nove acima de 9 × (diâmetro ÷ 300)² no Processador.
3. **Era 1, Transistor:** tamanho do circuito × rendimento (Poisson), com a sala limpa e a Lei de Moore; o wafer vale na Era 1 e o processo (µm) vale no Processador. Aprovada e construída na v0.3.
4. **Era 3, Memória e o Tape-out:** o tempo médio de acesso (uma soma por nível), com o Clock da memória sem fim, os caches L1–L3 e os "3 Cs". O Tape-out sai no memory wall; o processador leva a largura e os níveis de clock depois do wall. Aprovada e construída na v0.4: **o Ato I está completo**.
5. **Era 4, Computador, e o Primeiro boot:** a multiprogramação (a utilização da CPU é 1 − pⁿ, uma curva que satura), com o sistema operacional, a RAM, o disco e os programas (a Lei de Wirth), na placa de circuito verde, a primeira era escura. O Primeiro boot sai quando a hierarquia esconde a RAM; a memória leva o tempo médio de acesso, que vira velocidade ×(1,5 ÷ tempo médio)². Aprovada e construída na v0.5.
6. **Era 5, Rede local, e a Conexão:** a fila M/M/1 (o tempo de resposta é o tempo de serviço ÷ (1 − utilização), com o joelho perto de 100%), com computadores, servidor, hub × switch × roteador, cabeamento, serviços e internet, na planta baixa em cianotipia. A Conexão sai quando o Computador termina; o computador leva o disco, que vira a capacidade do servidor ×(1 − p) ÷ 0,6. Aprovada e construída na v0.6.
7. **Era 6, Datacenter, e o Online:** a Lei de Amdahl (a aceleração nunca passa de 1 ÷ s), com os servidores limitados pelo que foi comprado, pela energia (com o PUE da refrigeração) e pela rede interna, na sala escura com os LEDs. O Online sai quando a Rede local termina; a satisfação vira o SLA do datacenter (×1 a ×2; até a 1.0.0, ×5). A virtualização ficou de fora, porque esconderia a lição da era. Aprovada e construída na v0.7.
8. **Era 7, IA, e o Deploy:** a lei de escala do Chinchilla (o erro cai como uma potência dos parâmetros e dos dados, até um piso), com o limite de computação de 30 dias, no papel milimetrado de laboratório. O Deploy sai quando o Datacenter termina; a aceleração vira a computação do campus ×(aceleração ÷ 2.048). Aprovada e construída na v0.8: **o Ato II está completo**.
9. **Do Ato III até o fim (22/12/2026):** o Eduardo pediu para seguir até o fim do jogo, decidindo o design e os números sem parar. Cada decisão está na ARQUITETURA, para ele revisar.
10. **Planetas (v1.0, 22/12/2026):** cada mundo muda alguns preços, dois deles têm claro e escuro, e a rota dos outros mundos termina na IA. As colônias fazem patentes pela qualidade das peças, e as patentes compram os bônus do Laboratório. As decisões, uma a uma, estão na seção 30 da ARQUITETURA.
