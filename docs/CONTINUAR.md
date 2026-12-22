# Onde paramos

Este arquivo é o ponto de partida para continuar o projeto em outra máquina ou numa conversa nova com o Claude. Ele diz o estado atual, o que falta fazer e como a gente trabalha.

> **Para o Claude numa conversa nova:** antes de começar, lê este arquivo, a [rota](design/ROTA.md) e a [ARQUITETURA.md](ARQUITETURA.md) (principalmente as seções 3 e 16 a 26).

## Estado (22 de dezembro de 2026)

- **v0.7.0 pronta e publicada** em https://eduardomilani8.github.io/idle-pipeline/. A rota inteira: Era 0, Matéria-prima → "Primeiro wafer" → Era 1, Transistor → "Circuito integrado" → Era 2, Processador → "Tape-out" → Era 3, Memória → "Primeiro boot" → Era 4, Computador → "Conexão" → Era 5, Rede local → "Online" → Era 6, Datacenter, que termina em "Em breve: IA".
- **A v0.7** trouxe o Online e a Era 6 (a sala escura com os LEDs, com a Lei de Amdahl e os limites de energia, PUE e rede), com o design aprovado em 15/12 (ARQUITETURA, seção 24). A v0.6 trouxe a Conexão e a Era 5 (seção 23).
- **Em andamento: a v0.8** (o Deploy e a Era 7, IA). As etapas 1 a 4 estão feitas: as regras, o simulador, a tela, as animações, o Deploy e o fim da Era 7. Já dá para ir da areia até a IA jogando, e a rota termina em "Em breve: Cidade". Falta a etapa 5, o fechamento da 0.8.0.
- **Testes:** falta o Eduardo testar a Conexão, a Era 5, o Online, a Era 6, o Deploy e a Era 7 (lista abaixo; o modo de teste ajuda).
- **Releases:** no GitHub só existe a `v0.1.0`. As `v0.2.0` a `v0.7.0` saem do teu computador (comandos abaixo).

## Preparar a máquina

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
git clone https://github.com/EduardoMilani8/idle-pipeline.git
```

```bash
cd idle-pipeline
```

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm run dev
```

O jogo abre em http://localhost:5173/idle-pipeline/. Com `?debug` no fim do endereço aparece o painel de testes: botões para pular para qualquer era (ERA 0, ERA 2…), comprar peças e aumentar o saldo. Pular de era zera o saldo e mantém os níveis já comprados em cada era.

Para os commits saírem com a conta do GitHub e o e-mail protegido (noreply), configura uma vez dentro da pasta:

```bash
git config user.name "EduardoMilani8"
```

```bash
git config user.email "175561191+EduardoMilani8@users.noreply.github.com"
```

## Testar as eras novas (v0.2 a v0.5)

Usa uma **janela anônima** para jogar do zero sem perder o save da janela normal. Para ir mais rápido, `?debug` no fim do endereço abre o **modo de teste**, um painel ao lado do jogo:
- **Ir para a era:** qualquer era, com as peças das anteriores;
- **Momento desta era:** Começo (à mão), Meio ou Pronto para sair, que é o jeito rápido de ver cada transição e cada tela de fim;
- **Peças desta era:** −, + e máx em cada peça, sem pagar;
- **Saldo, Tempo e Telas:** +1 min ou +1 h de produção, velocidade ×10 e ×100, "fora 3 h" para o relatório, e ver de novo as telas de fim.

O que cada botão faz está na ARQUITETURA, seção 10.

**Era 0, Matéria-prima**
- [ ] **Abertura:** aparece "tu és a pá". 10 cliques na areia dão 10 g, e a Esteira fica comprável.
- [ ] **Gargalo:** depois da Esteira, a linha anda, o gargalo aparece circulado e muda de estação conforme tu compras. Na frente dele se acumula um montinho de material.
- [ ] **Pureza e diâmetro:** cada nove a mais deixa a purificação mais lenta; cada tamanho de wafer pede um nível mínimo do cristal.
- [ ] **Primeiro wafer:** com 9 noves e 300 mm, a aba do mercado mostra "!" e aparece o card "pronto!". A tela mostra o efeito do wafer na sala amarela. "Ainda não", `Esc` e clicar fora fecham sem seguir.

**Era 1, Transistor**
- [ ] **Abertura:** "← tu és o interruptor". Cada clique acende a luz UV, vira a alavanca e grava um chip no wafer. 10 cliques compram o Obturador automático.
- [ ] **Rendimento:** com a sala suja, o meio somador é a máscara que mais rende. O card de uma máscara grande demais diz "limpa a sala antes", e a gaveta de máscaras embaixo mostra o rendimento de cada uma.
- [ ] **Sala limpa e lente:** cada classe de sala limpa tira poeira do ar e libera máscaras maiores; cada lente afina a grade de chips e aumenta o campo que cada flash grava.
- [ ] **Circuito integrado:** com a ULA a 50% ou mais e 3 µm ou menos, aparece o card "pronto!". A tela mostra o processo, o rendimento da ULA e o bônus no Processador. Ao seguir, fecha a capa da sala amarela e começa o Processador.
- [ ] **No Processador:** Ajustes → datasheet mostra "bônus do processo (Era 1)".

**Era 2, Processador e o Tape-out**
- [ ] **Aviso:** aos 60% de eficiência aparece o "?" ("a CPU passa cada vez mais tempo esperando a memória…").
- [ ] **Tape-out:** abaixo de 40%, o "?" vira o card "Tape-out · pronto!". A tela mostra o processador congelado, quantos níveis de clock foram comprados depois do wall e o bônus na Era 3. Ao seguir, fecha a capa do papel milimetrado. "Em breve: Cache" não aparece mais.

**Era 3, Memória**
- [ ] **Abertura:** "tu és o barramento". Cada clique na RAM leva uma palavra de 8 bytes até a CPU. 10 cliques compram o Controlador de memória.
- [ ] **Onde vai o tempo:** a barra divide o tempo médio por nível, com a maior fatia circulada. No começo é a RAM; com a hierarquia montada, é o L1.
- [ ] **Os cards** dos caches, da associatividade e do prefetcher mostram o tempo médio depois da compra. Comprar clock aumenta o tempo médio (a RAM fica para trás).
- [ ] **Animações:** as palavras voltam no nível que as tem; um cache novo é cortado no filme.
- [ ] **Fim:** com o L3 cortado aparece o "?". Com o tempo médio até 1,5 ciclo, o "?" dá lugar ao card **"Primeiro boot · pronto!"** e a aba mostra "!". A tela mostra o tempo médio, os três caches e o bônus no Computador; "Seguir para o Computador" fecha a capa da mesa de luz.

**Era 4, Computador**
- [ ] **Tema escuro:** a placa verde, o mercado, os Ajustes, o datasheet e o relatório offline legíveis, no computador e no celular.
- [ ] **Abertura:** "tu és o usuário". Cada clique no teclado roda um comando. 10 cliques compram o Monitor de lote, e a CPU fica ocupada só 20% do tempo (1 − 0,8¹).
- [ ] **Multiprogramação:** o sistema operacional deixa rodar mais programas (1 → 2 → 4 → 8), mas só cabem os que a RAM comporta. O terminal mostra a conta da utilização.
- [ ] **Lei de Wirth:** cada programa novo é maior. O card diz quantos vão caber depois da compra, e às vezes cabe menos; mais RAM traz de volta.
- [ ] **Animações:** no terminal, a marca "rodando" passa de um programa para outro; os outros ficam "prontos" ou esperando o disco. A CPU acende quando roda algo. O disco gira.
- [ ] **Bônus do Primeiro boot:** o datasheet mostra "bônus da memória (Era 3)", e a CPU no soquete diz o tempo médio que veio da Memória.
- [ ] **Conexão:** com o compilador aparece o "?" ("cada computador é uma ilha…"). Com a CPU ocupada pelo menos 90% do tempo, o "?" dá lugar ao card **"Conexão · pronta!"**. A tela mostra o disco e o bônus do servidor na Rede local (×1,42 com SSD); "Seguir para a Rede local" fecha a capa da placa de circuito.

**Era 5, Rede local**
- [ ] **Abertura:** "tu és o pacote". Cada clique no servidor leva um pedido. 10 cliques compram o Cabo coaxial, e o servidor fica 50% ocupado.
- [ ] **O joelho:** os cards dos Computadores e dos Serviços dizem como fica o servidor e a satisfação depois da compra. Perto de 90%, a satisfação despenca, e a fila na frente do servidor cresce (e fica coral).
- [ ] **Hub e switch:** com o hub, o cabo compartilhado enche e trava a compra de computadores; o switch libera.
- [ ] **A curva:** o ponto anda na curva do tempo de resposta conforme o servidor fica mais ou menos ocupado.
- [ ] **Internet:** só com o roteador; o modem aparece na porta.
- [ ] **Animações:** os pacotes andam pelos cabos até o servidor; no hub, alguns colidem (✕ coral). A fila cresce e diminui de um em um, e o rack acende quando atende. O clique leva um pacote em arco.
- [ ] **Bônus da Conexão:** o datasheet mostra "bônus do computador (Era 4)".
- [ ] **Online:** com o primeiro modem aparece o "?" ("o mundo inteiro quer entrar…"). Com a fibra e a satisfação de pelo menos 90%, o "?" dá lugar ao card **"Online · pronto!"**. A tela mostra a satisfação e o SLA no datacenter (×1 a ×5); "Seguir para o Datacenter" fecha a capa da planta baixa.

**Era 6, Datacenter**
- [ ] **Abertura:** "tu ligas os cabos". Cada clique no primeiro rack faz uma tarefa. 10 cliques compram o Primeiro rack: 1 servidor, aceleração 1×, teto 2×.
- [ ] **Amdahl:** mais servidores aproximam a aceleração do teto, mas a eficiência cai; a Paralelização sobe o teto. A curva mostra o ideal, o real e o ponto.
- [ ] **Os três limites:** os LEDs apagados (sem energia) e violeta (fora da rede). Os cards dizem o que segura ("falta energia"). A Refrigeração baixa o PUE e liga mais servidores com a mesma energia.
- [ ] **Animações:** cada rodada começa com a parte sequencial (um LED dourado e os outros magenta, esperando) e termina com a paralela (todos verde-água). Com muitos servidores e uma parte sequencial grande, a sala fica magenta quase o tempo todo; a Paralelização deixa ela verde. O clique liga um cabo no primeiro rack.
- [ ] **Bônus do Online:** o datasheet mostra "bônus do SLA (Era 5)".
- [ ] **Fim:** com 1.024 servidores juntos aparece o "?" ("milhares de máquinas, um trabalho só…"). Com 4.096 juntos e aceleração de pelo menos 2.048×, o "?" dá lugar ao card **"Deploy · pronto!"**. A tela mostra a aceleração e a computação do campus (×1 a ×1,52); "Seguir para a IA" fecha a capa da sala dos servidores.

**Era 7, IA**
- [ ] **Abertura:** "tu ajustas os pesos". Cada clique muda um peso de lugar, e o ponto vermelho dá um pulo. 10 cliques compram o Script de treino: erro 16,52, com 1 milhão de parâmetros.
- [ ] **A lei de escala:** Parâmetros e Dados baixam o erro, cada vez menos. A barra "onde está o erro" diz qual dos dois comprar, e a nota à mão avisa quando a proporção foge dos 20 tokens por parâmetro.
- [ ] **O limite de 30 dias:** um modelo que não cabe aparece travado com "não cabe em 30 dias: mais GPUs". GPUs, Precisão e Interconexão encurtam o treino.
- [ ] **Arquitetura:** cada uma desce a fronteira inteira; as anteriores ficam pontilhadas.
- [ ] **Animações:** a pena desenha a curva do treino, mais devagar quanto mais dias ele leva; as GPUs claras esperam a interconexão; os pesos assentam ao longo do treino.
- [ ] **Bônus do Deploy:** o datasheet mostra "bônus do deploy (Era 6)".
- [ ] **Fim:** com 1 bilhão de parâmetros aparece o "?" ("a energia de uma cidade inteira…"). Com o erro até 1,95, aparece **"Em breve: Cidade"**, uma vez só.

**Em geral**
- [ ] **Save antigo:** na janela normal, o jogo continua no Processador com tudo o que tinha (e com o bônus do wafer), e o card do Tape-out já aparece.
- [ ] **Relatório offline:** fecha a aba numa era e volta depois de alguns minutos. O relatório mostra o que foi feito, na unidade da era.
- [ ] **Janelinha e celular** em cada era.
- [ ] **Ritmo:** o simulador diz ~17,6 min para a Era 0, ~17,5 para a Era 1, ~17,5 para a Era 3 e ~17,3 para a Era 4. Anota onde ficou lento ou rápido demais. Os números ficam em `src/eras/<era>/balance.ts`, e `npm run sim -- <era>` mostra o efeito de cada mudança.

## Criar as releases v0.2.0 a v0.7.0

O envio de tags não funciona a partir das sessões do Claude na nuvem, e as releases precisam apontar para commits antigos, então as tags saem do teu computador. Dentro da pasta do projeto, com a `main` atualizada (`git pull`):

```bash
git tag -a v0.2.0 3ad183d -m "v0.2.0: Era 0, Matéria-prima"
```

```bash
git tag -a v0.3.0 74e0442 -m "v0.3.0: Era 1, Transistor"
```

```bash
git tag -a v0.4.0 "$(git log --format=%h -1 --grep='chore: release 0.4.0')" -m "v0.4.0: Era 3, Memória"
```

```bash
git tag -a v0.5.0 "$(git log --format=%h -1 --grep='chore: release 0.5.0')" -m "v0.5.0: Era 4, Computador"
```

```bash
git tag -a v0.6.0 "$(git log --format=%h -1 --grep='chore: release 0.6.0')" -m "v0.6.0: Era 5, Rede local"
```

```bash
git tag -a v0.7.0 "$(git log --format=%h -1 --grep='chore: release 0.7.0')" -m "v0.7.0: Era 6, Datacenter"
```

```bash
git push origin v0.2.0 v0.3.0 v0.4.0 v0.5.0 v0.6.0 v0.7.0
```

O `3ad183d` é o último commit da v0.2 e o `74e0442` o último da v0.3. O último de cada versão seguinte é o commit "chore: release 0.X.0" dela (o da 0.7.0 é o `4d25079`); os comandos acham eles pela mensagem.

Depois, no GitHub, para cada uma: **Releases → Draft a new release**, escolhe a tag em **Choose a tag**, o título (`v0.2.0: Era 0, Matéria-prima`, `v0.3.0: Era 1, Transistor`, `v0.4.0: Era 3, Memória`, `v0.5.0: Era 4, Computador`, `v0.6.0: Era 5, Rede local` ou `v0.7.0: Era 6, Datacenter`) e, na descrição, o texto da versão no [CHANGELOG.md](../CHANGELOG.md) mais a linha `Jogar: https://eduardomilani8.github.io/idle-pipeline/`. Por último, **Publish release**.

## Em andamento: v0.8, Era 7, IA

**A v0.8:** a Era 7, Inteligência artificial, e a transição **"Deploy"**, que tira a Era 6 do "Em breve: IA". Ela **fecha o Ato II**. O design foi aprovado em 15/12 (ARQUITETURA, seção 25):

- **O Deploy:** fica pronto no "Em breve: IA" de hoje e leva a aceleração do datacenter. No campus, a computação vale ×(aceleração ÷ 2.048), no mínimo ×1.
- **A mecânica:** a lei de escala do Chinchilla (erro = 1,69 + A ÷ P^0,34 + B ÷ D^0,28), com o equilíbrio entre parâmetros e dados e o limite de computação (um treino de 6 × P × D operações precisa caber em 30 dias do campus).
- **Peças:** Script de treino ("tu ajustas os pesos" antes dele), Parâmetros, Dados, GPUs, Precisão, Interconexão e Arquitetura (do perceptron ao Transformer). A moeda é **respostas**.
- **Visual:** o papel milimetrado claro de laboratório (tinta `#1E2A22`, canetas vermelha `#B83227` e azul `#2A55A0`), com o gráfico do erro pela computação em escala logarítmica e uma pena de registrador na etapa 3.
- **Fim na v0.8:** o "?" com 1 bilhão de parâmetros; com o erro até 1,95 (o do Chinchilla), "Em breve: Cidade". A transição "Treino concluído" fica para a v0.9.

As etapas:

1. ✅ As regras do Deploy e da Era 7, o simulador (16,6 min) e o meio e o fim da Era 7 no modo de teste (`ia/debug.ts`).
2. ✅ A tela do papel milimetrado e a Era 7 entrando no jogo (no modo de teste: botão **7 IA**).
3. ✅ As animações: a pena desenhando a curva do treino, as GPUs esperando a interconexão, os pesos e o clique como passo de treino (`ia/motion.ts`; ARQUITETURA, seção 25).
4. ✅ A transição Deploy (a tela, com a aceleração que vai junto) e o fim da Era 7 ("Em breve: Cidade").
5. **(próxima)** Revisão geral, documentação e versão 0.8.0, fechando o Ato II.

### Como se adiciona uma era

O passo a passo está na seção 3 da ARQUITETURA. A Era 0 (`src/eras/materia/`) e a Era 1 (`src/eras/transistor/`) são os modelos mais completos:

| Arquivo | O que tem |
|---|---|
| `balance.ts` | todos os números da era |
| `stats.ts`, `logic.ts` (+ `logic.test.ts`) | a fórmula, as peças e a transição |
| `describe.ts` | os textos dos cards do mercado |
| `theme.ts`, `layout.ts` | paleta e posições do desenho |
| `motion.ts` (+ `motion.test.ts`) | o tempo das animações, a partir dos números reais |
| `*Drawing.svelte`, `Mini*.svelte`, `*Datasheet.svelte` | desenho principal, janelinha e datasheet |
| `index.ts` | o `EraModule`: junta tudo, com o nome, a moeda, o alvo do clique e a `transitionView` |
| `debug.ts` | o meio e o fim da era para o modo de teste (registrado em `eras/debug-presets.ts`) |

Também é preciso registrar a era em `src/eras/logic-registry.ts` e `src/eras/registry.ts` (na posição da rota), pôr os textos em `src/i18n/pt-BR.ts`, ensinar o simulador a jogá-la em `src/sim/eras.ts` e escrever os testes de ponta a ponta.

## Como a gente trabalha

- **Plano antes do código:** o Claude mostra o plano em etapas e espera o ok. No fim de cada etapa: testes, commit e o que dá para ver no navegador.
- **Commits** pequenos, no padrão Conventional Commits, em inglês, no nome do Eduardo, com o Claude como coautor (`Co-Authored-By`).
- **Código e comentários em inglês. Textos do jogo em pt-BR**, todos em `src/i18n/pt-BR.ts`.
- **Cada decisão importante vai para a ARQUITETURA.md**, com comparações com Go, Python ou SQL quando ajudam.
- **A cada push na `main`**, o GitHub Actions roda os tipos, os testes de unidade, o simulador e os testes no navegador, e só então publica o site.
- **Ritmo:** 15 a 20 min por era, conferido pelo simulador e ajustado jogando.
- **Modo de teste a cada versão:** cada era nova ganha o `debug.ts` com o meio e o fim (tirados do simulador), registrado em `src/eras/debug-presets.ts`; o `src/ui/debug.test.ts` falha sem isso. Se a versão trouxer algo novo para testar (uma tela, uma mecânica), o painel ganha o botão correspondente.

## Pontos em aberto

- Os níveis das eras terminadas ficam no save. Não afetam nada e permitem mostrar o desenho delas pequeno nas eras seguintes.
- A lista "Contributors" do GitHub mostrou só "claude" por causa de um cache do GitHub. Combinamos deixar assim.
- Ideias oferecidas e não feitas: um save de teste separado (`?teste`) e uma opção para começar pela Era 0 sem apagar o save.
- O commit `0fdaced` (v0.3, etapa 4) não compila sozinho: ele usa um texto que só entra no commit seguinte. O CI e o site usam a versão final, que está certa.
