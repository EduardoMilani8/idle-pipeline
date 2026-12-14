# Onde paramos

Este arquivo é o ponto de partida para continuar o projeto em outra máquina ou numa conversa nova com o Claude. Ele diz o estado atual, o que falta fazer e como a gente trabalha.

> **Para o Claude numa conversa nova:** antes de começar, lê este arquivo, a [rota](design/ROTA.md) e a [ARQUITETURA.md](ARQUITETURA.md) (principalmente as seções 3 e 16 a 22).

## Estado (14 de dezembro de 2026)

- **v0.2.0 pronta e publicada** em https://eduardomilani8.github.io/idle-pipeline/. Um jogo novo começa na **Era 0, Matéria-prima**, e o "Primeiro wafer" leva direto ao **Processador** (Era 2).
- **Falta da v0.2:** o Eduardo testar (lista abaixo) e criar a release `v0.2.0` no GitHub.
- **v0.3 (Era 1, Transistor) em construção**, com o design aprovado em 14/12 (ARQUITETURA, seção 21). Etapas:
  1. ✅ regras da Era 1 e o simulador (17,5 min);
  2. ✅ a tela da sala amarela (a Era 1 já entra no jogo depois da Era 0);
  3. ✅ as animações;
  4. a transição "Circuito integrado", o "Primeiro wafer" levando ao Transistor e a peça da Era 1 no Processador;
  5. testes, documentação e versão 0.3.0.
- O "Primeiro wafer" já leva à Era 1. Até a etapa 4, a Era 1 ainda não tem saída: a transição "Circuito integrado" para o Processador vem nela.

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

## Testar a v0.2

Usa uma **janela anônima** para jogar do zero sem perder o save da janela normal.

- [ ] **Abertura:** aparece "tu és a pá". 10 cliques na areia dão 10 g, e a Esteira fica comprável.
- [ ] **Gargalo:** depois da Esteira, a linha anda, o gargalo aparece circulado e muda de estação conforme tu compras. Na frente dele se acumula um montinho de material.
- [ ] **Pureza:** cada nove a mais deixa a purificação mais lenta (a capacidade dela cai no desenho).
- [ ] **Diâmetro:** cada tamanho de wafer pede um nível mínimo do cristal (o card mostra o requisito).
- [ ] **Primeiro wafer:** com 9 noves e 300 mm, a aba do mercado mostra "!" e aparece o card "pronto!".
  - "Ainda não", `Esc` e clicar fora fecham a tela sem seguir.
  - "Seguir para o Processador" fecha o caderno e começa o Processador à mão ("tu é o clock").
  - No Processador, **Ajustes → datasheet** mostra o bônus do wafer.
- [ ] **Save antigo:** na janela normal, o jogo continua no Processador com tudo o que tinha.
- [ ] **Relatório offline:** fecha a aba na Era 0 e volta depois de alguns minutos. O relatório mostra "silício produzido" em g ou kg.
- [ ] **Janelinha e celular:** na Era 0, aparecem as 5 estações com o gargalo marcado.
- [ ] **Ritmo:** o simulador diz ~17,6 min para a Era 0. Anota onde ficou lento ou rápido demais. Os números ficam em `src/eras/materia/balance.ts`, e `npm run sim -- materia` mostra o efeito de cada mudança.

## Criar a release v0.2.0

O envio de tags não funciona a partir das sessões do Claude na nuvem, então a release é criada pelo site do GitHub:

1. No repositório, abre **Releases → Draft a new release**.
2. Em **Choose a tag**, digita `v0.2.0` e escolhe **Create new tag: v0.2.0 on publish**. O alvo é a `main`.
3. Título: `v0.2.0: Era 0, Matéria-prima`.
4. Descrição: o texto da versão 0.2.0 do [CHANGELOG.md](../CHANGELOG.md), mais a linha `Jogar: https://eduardomilani8.github.io/idle-pipeline/`.
5. **Publish release**.

Se o teste mostrar algum problema, corrige antes e depois cria a release (o `package.json` já está em `0.2.0`).

## v0.3: Era 1, Transistor (design aprovado em 14/12)

- **Visual:** a sala amarela de litografia, 10 µm ([painel do Ato I](design/referencias/estetica-ato-1.png)). A sala é amarela porque a resina do wafer reage à luz azul e UV, e a luz amarela não grava nada.
- **Moeda:** transistores gravados. **Começo à mão:** "tu és o interruptor": cada clique acende a luz UV. O **Obturador automático** faz a luz piscar sozinha.
- **Decisão central:** tamanho do circuito × rendimento. Um circuito só funciona se todos os transistores dele saírem bons, então máscara maior só compensa com a sala mais limpa.
- **Peças:** Obturador, Lâmpada UV (sem fim), Máscara (9 circuitos, do transistor à ULA de 4 bits), Sala limpa (classes 100 000 → 1) e Lente (Lei de Moore, 10 → 0,8 µm).
- **O stepper usa sozinho a máscara que mais rende** entre as compradas.
- **O wafer da Era 0 vale na Era 1:** a pureza reduz os defeitos e o diâmetro dá mais cópias. O Processador passa a receber a peça da Era 1 (o tamanho do processo). Quem já está no Processador mantém o bônus do wafer que tem.
- **Transição "Circuito integrado":** a ULA de 4 bits funcionando em pelo menos 50% dos chips, num processo de 3 µm ou menor.

Os detalhes e os números estão na seção 21 da ARQUITETURA.

### Como se adiciona uma era

O passo a passo está na seção 3 da ARQUITETURA. A Era 0 (`src/eras/materia/`) é o modelo mais completo:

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
