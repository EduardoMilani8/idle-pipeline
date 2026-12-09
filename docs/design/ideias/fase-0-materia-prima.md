# Ideia: Fase 0, matéria-prima (da areia ao silício)

> **Histórico:** este rascunho virou a **Era 0** da [rota](../ROTA.md) e foi construído na v0.2. O que valeu está em [ARQUITETURA.md](../../ARQUITETURA.md), seções 17 a 19.

> **Status:** ideia em aberto, ainda não decidida. Guardada no roadmap para depois da v0.2/v0.3.
> Proposta do Eduardo (dez/2026); esta página reúne as opções para quando formos decidir.
>
> **Atualização:** a [proposta de rota nova](../ROTA.md) põe a Fase 0 no começo do jogo (a opção A), como a **Era 0**, e o prestígio passa a ser feito com planetas.

## A ideia

Antes de desenhar o processador, é preciso ter do que fazê-lo. Uma fase *clicker* em que o jogador junta e refina a matéria-prima até ter o silício para fabricar o chip.

## Como é na vida real

A cadeia é longa e cheia de números bons para um jogo didático:

1. **Areia de quartzo** (SiO₂): a matéria-prima mais comum da Terra.
2. **Silício metalúrgico** (~98–99%): a areia vai para um forno a arco elétrico com carvão, que tira o oxigênio.
3. **Polissilício ultrapuro** (99,9999999%, os "nove noves"): purificação química (processo Siemens). Um átomo estranho a cada bilhão já atrapalha.
4. **Lingote monocristalino**: o silício derretido vira um único cristal gigante, puxado devagar girando (método de Czochralski).
5. **Wafers**: o lingote é fatiado com uma serra de fio (100 → 150 → 200 → 300 mm de diâmetro) e polido até virar um espelho.
6. Outros materiais: cobre (as ligações entre transistores), boro e fósforo (dopagem), ouro (fios que ligam o chip aos pinos), água ultrapura e os químicos do fotorresiste (que entram na litografia da Fase 3).

## Onde ela pode entrar

| Opção | Como funciona | A favor | Contra |
|---|---|---|---|
| **A. Fase 0 de verdade** | O jogo começa na areia. O gargalo ("tenho wafers perfeitos, mas nada para gravar neles") leva ao desenho a lápis da Fase 1. | A história fica completa, da areia ao silício, e o círculo se fecha: areia no começo, wafer na Fase 4. | Dois começos *clicker* seguidos (a areia e o "tu é o clock"). Atrasa o gancho principal, a CPU. Muda o conceito "do papel ao silício". Saves da v0.1 precisam de migração. |
| **B. Recurso paralelo** | A matéria-prima vira uma segunda moeda, que só aparece quando a fabricação entra no jogo (litografia na Fase 3, wafers na Fase 4). | Coerente com a física: o wafer é usado justamente na litografia. | Duas moedas complicam o mercado, o simulador e o balanceamento. |
| **C. "Fábrica própria" depois do Tape-out** | O design original já prevê uma *Fábrica própria* destravada pelo prestígio. Na 1ª partida tu dependes das fábricas dos outros; depois do Tape-out, constróis a tua desde a areia. | Usa um espaço que já existe no roadmap, não mexe no começo do jogo e dá mais um motivo para o prestígio. | Só quem chega ao Tape-out vê. |

**Primeira impressão:** a C encaixa melhor no que já existe; a A é a mais fiel à ideia original. Decidir depois de jogar a v0.2 e a v0.3, quando o ritmo do jogo inteiro estiver mais claro.

## Esboço (vale para qualquer opção)

- **Visual: "caderno de campo" de geologia.** Papel kraft, amostras em saquinhos etiquetados, cristais de quartzo desenhados a carvão.
  - O círculo que amarra as fases vira a **lupa de geólogo**.
  - A régua que encolhe começa ainda maior: **1 m**.
- **Começo manual: "tu és a pá"**, e cada clique cava areia. Na opção A, isso substituiria o "tu é o clock", para não haver dois começos iguais.
- **Moeda:** silício refinado (kg), e a pureza (quantos "noves") multiplica o valor de cada kg.
- **Peças:** Pá → Peneira → Forno a arco → Purificação (cada nível, +1 "nove") → Czochralski (lingote) → Serra de fio (wafers de 100 → 300 mm) → Polimento.
- **Gargalo:**
  - Opção A: wafers prontos e nenhum desenho, o que leva à Fase 1.
  - Opção C: os wafers alimentam os chips da Fase 4.
- **Conta didática:** chips por wafer ≈ área do wafer ÷ área do chip, e o **rendimento** (*yield*) cai com a quantidade de defeitos. Isso conecta a Fase 0 com a Fase 4 (chips no wafer).

## O que a arquitetura já aceita

- **Cada fase é um módulo** (`PhaseModule`). Uma Fase 0 é mais uma pasta em `src/phases/` e uma linha no registro das fases.
- **Antes da Fase 1 (opção A):** o registro passa a começar por ela. O save ganha uma migração (versão 1 → 2) que marca a Fase 0 como completa para quem já está na Fase 1.
- **Moeda própria (qualquer opção):** hoje o estado do jogo tem uma moeda (`instructions`). Uma segunda moeda vira um campo novo no save, com migração. É trabalho do núcleo (`src/core/`), a interface só mostra.

## Perguntas em aberto

1. Fase 0 no começo (A), recurso paralelo (B) ou fábrica própria depois do Tape-out (C)?
2. Moeda própria ou converte direto em algo que as outras fases usam?
3. Quanto tempo ela deveria durar?
