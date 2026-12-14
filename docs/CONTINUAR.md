# Onde paramos

Este arquivo é o ponto de partida para continuar o projeto em outra máquina ou numa conversa nova com o Claude. Ele diz o estado atual, o que falta fazer e como a gente trabalha.

> **Para o Claude numa conversa nova:** antes de começar, lê este arquivo, a [rota](design/ROTA.md) e a [ARQUITETURA.md](ARQUITETURA.md) (principalmente as seções 3 e 16 a 22).

## Estado (14 de dezembro de 2026)

- **v0.3.0 pronta e publicada** em https://eduardomilani8.github.io/idle-pipeline/. A rota do Ato I até aqui: **Era 0, Matéria-prima** → "Primeiro wafer" → **Era 1, Transistor** → "Circuito integrado" → **Era 2, Processador**.
- **Falta:** o Eduardo testar a v0.2 e a v0.3 (lista abaixo) e criar as releases `v0.2.0` e `v0.3.0` no GitHub.
- **v0.4 (Tape-out e Era 3, Memória) em construção**, com o design aprovado em 14/12 (ARQUITETURA, seção 21). Etapas:
  1. ✅ regras do Tape-out e da Era 3, e o simulador (17,5 min);
  2. ✅ a tela da mesa de luz (rubylith) e a Era 3 entrando no jogo;
  3. ✅ as animações (os dados pela hierarquia, cortar e descascar o filme);
  4. ✅ a transição Tape-out, a peça do Processador e o fim da Era 3 ("Em breve: Computador");
  5. testes, documentação e versão 0.4.0, que fecha o Ato I.
- A rota do Ato I está inteira no jogo: Era 0 → "Primeiro wafer" → Era 1 → "Circuito integrado" → Era 2 → "Tape-out" → Era 3, que termina em "Em breve: Computador".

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

## Testar a v0.2 e a v0.3

Usa uma **janela anônima** para jogar do zero sem perder o save da janela normal. Para ir mais rápido, `?debug` no fim do endereço mostra o painel com os botões ERA 0, ERA 1 e ERA 2 e o "saldo ×10 +1 k".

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

**Em geral**
- [ ] **Save antigo:** na janela normal, o jogo continua no Processador com tudo o que tinha (e com o bônus do wafer).
- [ ] **Relatório offline:** fecha a aba numa era e volta depois de alguns minutos. O relatório mostra o que foi feito, na unidade da era.
- [ ] **Janelinha e celular** em cada era.
- [ ] **Ritmo:** o simulador diz ~17,6 min para a Era 0 e ~17,5 min para a Era 1. Anota onde ficou lento ou rápido demais. Os números ficam em `src/eras/<era>/balance.ts`, e `npm run sim -- <era>` mostra o efeito de cada mudança.

## Criar as releases v0.2.0 e v0.3.0

O envio de tags não funciona a partir das sessões do Claude na nuvem, e a release v0.2.0 precisa apontar para um commit antigo, então as tags saem do teu computador. Dentro da pasta do projeto, com a `main` atualizada (`git pull`):

```bash
git tag -a v0.2.0 3ad183d -m "v0.2.0: Era 0, Matéria-prima"
```

```bash
git tag -a v0.3.0 74e0442 -m "v0.3.0: Era 1, Transistor"
```

```bash
git push origin v0.2.0 v0.3.0
```

O `3ad183d` é o último commit da v0.2, e o `74e0442` o último da v0.3.

Depois, no GitHub, para cada uma: **Releases → Draft a new release**, escolhe a tag em **Choose a tag**, título `v0.2.0: Era 0, Matéria-prima` ou `v0.3.0: Era 1, Transistor`, e na descrição o texto da versão no [CHANGELOG.md](../CHANGELOG.md) mais a linha `Jogar: https://eduardomilani8.github.io/idle-pipeline/`. Por último, **Publish release**.

## v0.4: o Tape-out e a Era 3, Memória (design aprovado em 14/12)

- **Tape-out:** a saída do Processador, no memory wall (eficiência abaixo de 40%). O card "?" continua aparecendo aos 60% como aviso. A peça é o processador: a largura dá o tamanho da palavra na Era 3, e cada nível de clock comprado depois do wall vale ×1,25 lá.
- **Era 3, Memória:** o filme *rubylith* na mesa de luz, 10 cm. Moeda em bytes. "Tu és o barramento": cada clique leva uma palavra da RAM até a CPU, e o **Controlador de memória** automatiza.
- **Fórmula:** o tempo médio de acesso (L1 + erros × (L2 + erros × (L3 + erros × RAM))). O **Clock da memória** (sem fim) acelera os caches, mas a RAM fica para trás, então mais clock aumenta a fatia da RAM. A resposta é a hierarquia: L1, L2 e L3, associatividade e prefetcher (os "3 Cs" dos erros) e canais.
- **Fim na v0.4:** com o L3 e o tempo médio até 1,5 ciclo, "Em breve: Computador". A transição "Primeiro boot" fica para a v0.5.

Os detalhes e os números estão na seção 21 da ARQUITETURA.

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
| `index.ts` | o `EraModule`: junta tudo, com a moeda, o alvo do clique e a `transitionView` |

Também é preciso registrar a era em `src/eras/logic-registry.ts` e `src/eras/registry.ts` (na posição da rota), pôr os textos em `src/i18n/pt-BR.ts`, ensinar o simulador a jogá-la em `src/sim/eras.ts` e escrever os testes de ponta a ponta.

## Como a gente trabalha

- **Plano antes do código:** o Claude mostra o plano em etapas e espera o ok. No fim de cada etapa: testes, commit e o que dá para ver no navegador.
- **Commits** pequenos, no padrão Conventional Commits, em inglês, no nome do Eduardo, com o Claude como coautor (`Co-Authored-By`).
- **Código e comentários em inglês. Textos do jogo em pt-BR**, todos em `src/i18n/pt-BR.ts`.
- **Cada decisão importante vai para a ARQUITETURA.md**, com comparações com Go, Python ou SQL quando ajudam.
- **A cada push na `main`**, o GitHub Actions roda os tipos, os testes de unidade, o simulador e os testes no navegador, e só então publica o site.
- **Ritmo:** 15 a 20 min por era, conferido pelo simulador e ajustado jogando.

## Pontos em aberto

- Os níveis das eras terminadas ficam no save. Não afetam nada e permitem mostrar o desenho delas pequeno nas eras seguintes.
- A lista "Contributors" do GitHub mostrou só "claude" por causa de um cache do GitHub. Combinamos deixar assim.
- Ideias oferecidas e não feitas: um save de teste separado (`?teste`) e uma opção para começar pela Era 0 sem apagar o save.
- O commit `0fdaced` (v0.3, etapa 4) não compila sozinho: ele usa um texto que só entra no commit seguinte. O CI e o site usam a versão final, que está certa.
