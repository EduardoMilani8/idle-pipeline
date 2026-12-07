# Idle Pipeline — prompt para o Claude Code

Oi, Claude! Este arquivo traz tudo que eu (Eduardo) e o Claude decidimos numa conversa de design. Leia inteiro antes de começar. Na mesma pasta tem a pasta `referencias/` com os protótipos visuais.

---

## 0. Como trabalhar comigo

1. **Antes de codar**, me mostre um plano curto, dividido nas etapas da seção 9, e **espere meu ok**.
2. No começo, mova este `PROMPT.md` e a pasta `referencias/` para `docs/design/` do repositório.
3. Faça commits pequenos e descritivos (Conventional Commits, em português ou inglês, mas sempre o mesmo). Código, nomes de variáveis e comentários em inglês. Textos do jogo em português.
4. Sou estudante de Ciência da Computação e conheço Go, Python e SQL. TypeScript e Svelte são mais novos pra mim, então explique as decisões importantes em `docs/ARQUITETURA.md`.
5. Se algo não estiver decidido aqui, pergunte antes de inventar.
6. **Use o método que achar melhor para construir e testar.** Fique à vontade para usar subagentes ou agentes especializados (por exemplo, um para implementar, outro para escrever e rodar os testes, outro para revisar o código), modo de planejamento, e ferramentas como Playwright para abrir o jogo no navegador, tirar prints e conferir o visual e as animações contra as referências. O que importa é o resultado ficar fiel ao design e bem testado.

> **Sobre o nome:** o jogo se chama **Idle Pipeline** (o pipeline do processador parado esperando a memória, que é o gargalo do jogo, e também o "pipeline" de fabricação do chip: papel → máscara → luz → silício). **Tape-out** continua sendo o nome do **prestígio**. Nos arquivos de referência, onde aparecer "Tape-out" como nome do jogo, use "Idle Pipeline".

---

## 1. O jogo em uma frase

**Idle Pipeline** é um jogo *idle* (incremental) com tema de **arquitetura de computadores**. O jogador projeta um processador começando de um desenho a lápis, compra peças que aumentam a produção, deixa o jogo rodando (inclusive fechado) e volta pra ver quanto produziu. Ele roda numa janela pequena, sem exigir atenção. O conceito visual se chama **"Do papel ao silício"**: o jogo conta como um chip nasce de verdade (desenho → máscara → litografia → silício).

---

## 2. Escopo da v0.1 (construir agora)

A v0.1 tem **só a Fase 1 (CPU)**, completa e bem polida:

- **Começo manual (só na 1ª partida):** "tu é o clock". Cada clique/toque no cristal do clock gera 1 instrução, até o jogador comprar o **Oscilador de cristal**, que deixa o clock automático.
- **Fase 1 completa:** Clock, Registradores, Largura de dados, Pipeline (até 5 etapas), Previsor de desvio e Superescalar (seção 4). Cada compra se **desenha** no processador.
- **Gargalo de memória de verdade** (seção 4), mostrado visualmente pelas instruções esperando no IF enquanto um pacote vai até a memória.
- **Mercado** em gaveta lateral, com as animações da seção 6.
- **Fim da Fase 1:** quando a CPU passa a esperar demais, aparece a peça "?" no mercado e, depois, uma tela "Em breve: Cache".
- **Save automático** no navegador + exportar/importar save.
- **Offline** de até 2 h + relatório "impresso" ao voltar.
- **Modo janelinha** (layout compacto).
- **Simulador de ritmo** (`npm run sim`).
- **Testes** do núcleo do jogo.
- **Publicação**: repositório **público** no GitHub + deploy no GitHub Pages (seção 8).
- **Base preparada para crescer:** cada fase é um módulo (seção 7); todos os textos ficam num arquivo de idioma (pt-BR agora, inglês depois).

**Fora da v0.1** (não implementar, mas a arquitetura tem que aceitar sem reescrever):

- v0.2: Fase 2 — Cache
- v0.3: Fase 3 — RAM, Programas e eventos
- v0.4: Fase 4 — Datacenter, prestígio (Tape-out) e Patentes
- Depois: app desktop de janelinha com Tauri, tradução para inglês, som, fases extras

---

## 3. Visão completa do design (para a arquitetura saber para onde vai)

### Fluxo de uma partida

Cada fase destrava a seguinte do mesmo jeito: o jogador compra upgrades até a máquina começar a **esperar por alguma coisa**. Esse gargalo aponta qual é a próxima peça.

| Fase | Peça | Visual | O que se compra | Gargalo que destrava a próxima |
|---|---|---|---|---|
| 1 | CPU | lápis no papel | clock, registradores, largura, pipeline, previsor, superescalar | quanto mais clock, mais a CPU espera a memória lenta → **Cache** |
| 2 | Cache | filme *rubylith* na mesa de luz | L1, tamanho, associatividade, substituição (LRU), L2/L3, prefetcher | erros de cache ainda caem na memória lenta → **RAM** |
| 3 | RAM | sala amarela de litografia, luz UV | DRAM, pentes, canais, geração, capacidade (libera programas maiores), ECC | programas grandes não cabem numa máquina → **Datacenter** |
| 4 | Datacenter | silício no microscópio, wafer | núcleos (Lei de Amdahl), paralelização, chips no wafer, racks, rede | meta: rodar a IA → libera o **Tape-out** |

- **Prestígio (Tape-out):** o jogador ganha **Patentes** pelo total da partida e gasta no Laboratório (bônus permanentes, compra automática, **No-break** que aumenta o limite offline). Depois recomeça no papel, num **nó de litografia** menor: 10 µm → 1 µm → 90 nm → 7 nm… A foto de cada chip antigo fica pendurada na parede.
- **Programas** (v0.3): Calculadora → Planilha → Jogo 8-bit → Navegador → Compilador → IA. Cada um paga mais por instrução e precisa de mais RAM.
- **Fases futuras** (depois do 1º Tape-out): Armazenamento (HD→SSD) entre RAM e Datacenter; GPUs e Rede global depois do Datacenter; Computação quântica e Fábrica própria destravadas pelo prestígio.
- **Eventos** (v0.3): poucos, opcionais e nunca punitivos (ex.: raio cósmico vira um bit; ECC protege).
- **Energia/calor:** ideia para depois; não implementar.

### Elementos que amarram todas as fases

- **Sempre um círculo:** lupa no papel → lupa da mesa de luz → lente do projetor → ocular do microscópio (na Fase 1 da v0.1, **sem lupa**).
- **Régua que encolhe:** "1 transistor = 1 cm → 1 mm → 10 µm".
- **Cruz de alinhamento:** marca de desenho técnico; é o ícone do jogo.

---

## 4. Mecânica e fórmulas (Fase 1)

### Moeda

- **Instruções executadas.** A produção é medida em **instruções por segundo (IPS)**.
- Formatação no padrão pt-BR (vírgula decimal), com prefixos de computação: `k, M, G, T, P, E, Z, Y, R, Q`; depois disso, notação científica. Ex.: `96,4 k`, `1,25 M`.
- Use **break_infinity.js** (`Decimal`) desde o começo, porque idle games estouram `number`.

### Fórmula de produção (inspirada na real, simplificada)

```
IPS = frequência × IPC × eficiência_memória × mult_largura

eficiência_memória = 1 / (1 + acessos_por_instrução × ciclos_de_espera)
ciclos_de_espera   = latência_memória (s) × frequência (Hz)   // sem cache, todo acesso é miss
```

- A memória da Fase 1 é **memória de núcleo magnético** (lenta, latência fixa de **1 µs**).
- Resultado desejado: no começo o clock é baixo e a espera é desprezível. Quando o clock chega na casa dos MHz, a CPU passa a esperar a memória e a eficiência despenca. Esse é o **memory wall**, o motor do jogo.
- Mostre a conta num "datasheet" opcional (aba Ajustes ou tooltip) para quem quiser entender.

### Peças da Fase 1 (valores iniciais; o simulador ajusta)

| Peça | Níveis | Efeito | Custo inicial | Crescimento |
|---|---|---|---|---|
| Oscilador de cristal | 1 | clock automático a 1 Hz | 10 | — |
| Clock | até ~45 | frequência ×1,6 por nível (1 Hz → GHz) | 15 | ×1,55 |
| Registradores | 5 (1→2→4→8→16→32) | acessos por instrução: 1,0 → 0,8 → 0,6 → 0,45 → 0,35 → 0,3 | 60 | ×3,2 |
| Largura de dados | 4 (4→8→16→32→64 bits) | produção ×2 por nível | 500 | ×9 |
| Pipeline | 4 (1→2→3→4→5 etapas) | IPC base: 0,2 → 0,35 → 0,5 → 0,65 → 0,8 | 250 | ×5 |
| Previsor de desvio | 2 (precisa de 5 etapas) | IPC ×1,15, depois ×1,3 | 20 k | ×8 |
| Superescalar | 2 (precisa do previsor) | IPC ×1,8 (2 por ciclo), depois ×3,2 (4 por ciclo) | 150 k | ×12 |
| ? (Cache) | — | aparece quando a eficiência < 60%; com eficiência < 40%, abre a tela "Em breve: Cache" | — | — |

- Clique manual antes do oscilador: +1 instrução por clique.
- A largura de dados mostra o histórico de verdade (4 bits como o Intel 4004 → 64 bits), mas **sem citar marcas na interface**.

### Offline

- Ao abrir o jogo: calcula o tempo fora, limitado a **2 h** (o limite vai crescer com o No-break na v0.4), e credita `IPS atual × tempo`, com produção cheia (100%).
- Mostra um **relatório impresso**: papel contínuo de impressora matricial (com os furinhos nas laterais) saindo linha por linha. Conteúdo: tempo fora, instruções executadas e um botão "Continuar".

### Save

- Salva no `localStorage` a cada 10 s e quando a aba é escondida/fechada (`visibilitychange`).
- O save tem **versão + migração**, para não quebrar saves antigos quando entrarem as próximas fases.
- **Exportar/importar** em Ajustes (string base64 copiável).

### Simulador de ritmo (`npm run sim`)

Script em Node que roda a economia **sem interface**, com a estratégia "comprar o que der mais IPS por custo". Ele imprime uma tabela com o tempo de cada compra e o tempo total da Fase 1. Metas:

- primeira compra em menos de 10 s;
- nenhuma espera maior que 90 s entre compras;
- Fase 1 completa em **~20 min** de jogo ativo.

Ajuste os custos e efeitos até bater as metas e registre os valores finais.

---

## 5. Estética (direção "Do papel ao silício")

A Fase 1 é **lápis no papel**: a tela inteira é uma **folha de desenho técnico**.

### Paleta da Fase 1

| Uso | Cor |
|---|---|
| Papel | `#F4F0E6` |
| Papel claro (chip, gaveta) | `#F8F4EB` / `#FBF8F0` |
| Grafite (traço principal) | `#3A3936` |
| Número grande | `#2E2D2A` |
| Texto secundário | `#5E5A52` |
| Desabilitado | `#6B675F` |
| Tracejado (peça ainda não comprada) | `#8C877A` |
| Trilho do pipeline | `#CFC8B8` |
| Grade do papel | `#E4DDCD` |

Paletas das próximas fases (para os temas por fase):

- **Fase 2:** `#FBFAF5` (mesa de luz), `#C42B2B` (rubylith), `#E9958D`, `#1E1B18`
- **Fase 3:** `#F2C230` (sala amarela), `#5B2DD6` (UV), `#C9CCD4` (silício), `#2B2108`
- **Fase 4:** `#07080A`, `#E7C04A`, `#D9468F`, `#3FC1B0`, `#6C7BFF`

### Fontes (auto-hospedadas via `@fontsource`, sem depender do Google em produção)

- **Fraunces:** números grandes e títulos (`font-variant-numeric: tabular-nums` no contador)
- **Martian Mono:** rótulos, custos e números pequenos
- **Caveat:** anotações à mão ("+n", "← memória")

### Como o desenho funciona

- Fundo com grade de papel milimetrado e **moldura dupla** de desenho técnico.
- O processador ocupa o centro da tela em **SVG**: encapsulamento com pinos nos 4 lados, marca do pino 1, die interno e blocos **CLOCK, CONTROLE, PIPELINE, REGISTRADORES e ULA**, com o barramento saindo pela esquerda ("← memória"). Tem que ficar bonito com zoom.
- **Traço de lápis:** filtro SVG `feTurbulence` + `feDisplacementMap` (escala ~2,4) **só nas linhas estáticas**, nunca nos elementos animados.
- **Se desenha sozinho:** ao abrir, as linhas aparecem com `stroke-dashoffset` (usando `pathLength="1"`). Cada peça comprada se desenha do mesmo jeito.
- Peça ainda não comprada aparece **tracejada** em `#8C877A`.

### Animações (só as necessárias, sempre suaves)

- Cristal do clock pulsando e uma onda quadrada correndo, na velocidade do clock.
- Células do CONTROLE piscando em sequência.
- **Instruções** (bolinhas) esperam no IF enquanto um **pacote** vai pelo barramento até a memória e volta; depois atravessam as etapas compradas do pipeline. Com Superescalar, uma segunda linha de pipeline corre junto.
- A ULA acende quando uma instrução passa.
- "+n" escrito à mão sobe e some ao lado do contador, uma vez por segundo.
- Respeitar `prefers-reduced-motion` e ter a opção "reduzir animações" em Ajustes.

---

## 6. Tela e interações

**A fonte da verdade é o protótipo `referencias/tela-principal.dc.html`.** Copie o layout, as coordenadas do SVG, os keyframes e o comportamento do mercado.

- **Na tela, só o necessário:** o total de instruções (Fraunces, grande) e a linha "instruções · X por segundo". Nada de painéis de texto.
- **Canto superior direito:** botões só de ícone, **Janelinha** e **Ajustes**. Ajustes tem exportar/importar save, reduzir animações, ver o datasheet e apagar o progresso (com confirmação).
- **Mercado:** uma aba vertical na borda direita. Clicar abre uma **gaveta** (420 px) que desliza com um leve *overshoot* e escurece um pouco o fundo. A aba mostra uma bolinha pulsando com quantas peças dá pra comprar.
  - Os cards entram um de cada vez (stagger). Cada card mostra o nome (Fraunces), o efeito numa linha, o nível em bolinhas e um botão com o custo.
  - **Comprar:** o botão afunda, cai um **carimbo "OK!"** no card, a peça **se desenha** no processador e o contador atualiza.
  - **Sem saldo:** o card **treme**.
  - Peça bloqueada ou no máximo: botão tracejado ("máx.").
- **Modo janelinha** (até ~400 px de largura): chip mini com o pipeline animado, o total, a barra de progresso da próxima peça e o botão para voltar. Abaixo de ~700 px de largura (ex.: celular), o jogo usa esse layout automaticamente.
- Acessibilidade: botões de verdade (`<button>`), `aria-label` nos ícones, contraste mínimo 4,5:1 nos textos e área de toque ≥ 44 px.

### Sobre os arquivos de referência

Os `.dc.html` vêm de um editor de design. Eles usam um formato de template (`{{variavel}}`, `<sc-if>`, `<sc-for>` e uma classe `Component extends DCLogic` com a lógica) e **não rodam sozinhos**. Use como referência exata para **portar** para Svelte:

- `referencias/tela-principal.dc.html`: protótipo jogável da tela principal (layout, SVG do processador, CSS das animações, lógica do mercado)
- `referencias/janelinha.dc.html`: modo janelinha
- `referencias/estetica-fases.dc.html`: a direção visual das 4 fases (paletas e mocks de cada fase)
- Se tiver imagens `.png` na pasta, são prints do protótipo para comparar o resultado.

---

## 7. Stack e arquitetura

- **Vite + TypeScript + Svelte 5.** Escolhi o Svelte pelas transições e animações nativas e pela reatividade simples para o loop do jogo.
- **SVG + CSS** para desenho e animações. GSAP só se alguma sequência ficar complicada demais em CSS.
- **break_infinity.js** para números grandes.
- **Vitest** para os testes.

### Organização sugerida

```
src/
  core/            # núcleo puro em TS, sem DOM: estado, fórmulas, tick(dt), offline(dt), save/migração, formatação
  phases/
    types.ts       # interface PhaseModule
    phase1-cpu/    # dados das peças, regras, tema e componentes visuais da Fase 1
  ui/              # HUD, Mercado (gaveta), Ajustes, relatório offline, janelinha
  i18n/pt-BR.ts    # TODOS os textos do jogo
scripts/sim.ts     # simulador de ritmo
docs/              # ARQUITETURA.md + design/ (este prompt e as referências)
```

### Cada fase é um módulo

Adicionar uma fase deve ser só criar um módulo novo, sem mexer no resto (parecido com um adapter numa arquitetura hexagonal):

```ts
interface PhaseModule {
  id: string;
  theme: ThemeTokens;                        // paleta e fontes da fase
  upgrades: UpgradeDef[];                    // peças, custos, efeitos, requisitos
  applyStats(state: GameState, stats: Stats): Stats;  // como a fase entra na fórmula
  isUnlocked(state: GameState): boolean;
  isComplete(state: GameState): boolean;     // gargalo que destrava a próxima
  View: Component;                           // desenho da fase
}
```

- **Lógica a 10 ticks/s** com passo fixo, separada da renderização (`requestAnimationFrame`).
- O núcleo é determinístico e testável. O simulador usa o **mesmo** núcleo.
- Testes mínimos: formatação de números, fórmula (o gargalo aparece na casa dos MHz), custos, offline com limite de 2 h, migração de save.

---

## 8. Repositório e publicação

1. `git init`, com `.gitignore` de Node.
2. Crie o repositório **público** no meu GitHub com o `gh`: nome **`idle-pipeline`** e descrição "Jogo idle sobre arquitetura de computadores: do papel ao silício". Ex.: `gh repo create idle-pipeline --public --source=. --remote=origin --push`.
3. Licença **MIT**.
4. **README em português**: o que é o jogo, link para jogar, como rodar (`npm install`, `npm run dev`), como rodar o simulador e os testes, o roadmap (v0.2 → v0.4) e um espaço para um GIF/print, que eu adiciono depois.
5. **Deploy automático no GitHub Pages** via GitHub Actions a cada push na `main` (configure o `base` do Vite para `/idle-pipeline/` e habilite o Pages via Actions no repositório).

---

## 9. Etapas sugeridas

1. **Base:** Vite + Svelte + TS, núcleo (`core/`), formatação, testes e simulador. Rode o simulador e ajuste os números.
2. **Tela:** papel, moldura, contador e o desenho do processador com o traço de lápis e o "desenhar sozinho".
3. **Animações** do processador (clock, controle, instruções, pacote de memória, ULA).
4. **Mercado:** gaveta, cards, compra com carimbo, peça se desenhando, tremida sem saldo e badge.
5. **Começo manual** (tu é o clock) e fim da Fase 1 (peça "?" e "Em breve: Cache").
6. **Save, offline** (relatório impresso), **Ajustes** e **janelinha**.
7. **Repositório público, README, licença e deploy** no Pages.

Ao fim de cada etapa: rode os testes, faça commit e me diga o que dá pra ver no navegador.

---

## Glossário do jogo

- **Tape-out:** quando o projeto do chip é finalizado e enviado para a fábrica. No jogo, é o nome do prestígio.
- **Nó (de litografia):** o tamanho do processo de fabricação (10 µm, 90 nm, 7 nm…). Cada Tape-out leva a um nó menor.
- **Patentes:** moeda do prestígio.
- **No-break:** upgrade que aumenta o tempo de produção offline.
- **Rubylith:** filme vermelho recortado à mão, usado nas máscaras dos primeiros chips (visual da Fase 2).
- **Sala amarela:** área de litografia das fábricas, iluminada de amarelo (visual da Fase 3).
- **ULA:** Unidade Lógica e Aritmética (ALU).
