# Changelog

O que mudou em cada versão do Idle Pipeline. O texto de cada versão serve de descrição para a release no GitHub.

## [0.3.0] - 2026-12-14

A Era 1 entre a areia e o processador.

### Novo

- **Era 1, Transistor:** a sala amarela da fotolitografia. Começa à mão ("tu és o interruptor": cada clique acende a luz UV), e o Obturador automático faz a luz piscar sozinha.
- **Tamanho do circuito × rendimento:** um circuito só funciona se todos os transistores dele saírem bons (o modelo de Poisson das fábricas). Nove máscaras, do transistor à ULA de 4 bits, cada uma feita das anteriores ("tudo sai da NAND").
- **Sala limpa** (classes 100.000 → 1) e **Lente** (a Lei de Moore, de 10 µm em 1971 a 0,8 µm em 1989).
- O desenho mostra o stepper, o wafer visto de cima com ✕ nos chips com defeito, o circuito em uso feito de NANDs e a gaveta de máscaras com o rendimento de cada uma.
- Animações no ritmo real da lâmpada: o stepper anda pelo wafer em serpentina, e cada flash grava um campo maior conforme a lente melhora.
- **Transição "Circuito integrado":** a ULA funcionando em pelo menos 50% dos chips, num processo de 3 µm ou menor. Cada lente além de 3 µm vira ×1,25 de produção no Processador.
- No painel do `?debug`, o botão ERA 1.

### Mudou

- O "Primeiro wafer" agora leva à Era 1, e o wafer passa a valer lá: cada nove a mais reduz os defeitos, e um wafer maior grava mais cópias.
- O Processador recebe a peça da Era 1. Saves que chegaram ao Processador antes da Era 1 continuam com o bônus do wafer.

## [0.2.0] - 2026-12-09

O jogo agora começa na areia.

### Novo

- **Núcleo de eras:** cada era tem a própria moeda, e a peça que ela constrói vai junto para a seguinte. O jogo segue a [rota de 12 eras](docs/design/ROTA.md).
- **Era 0, Matéria-prima:** uma linha de produção (extração, forno a arco, purificação, cristal, fatiamento) que anda no ritmo da etapa mais lenta. Começa à mão ("tu és a pá"), e a Esteira põe a linha para andar.
- **Pureza e diâmetro do wafer:** cada nove de pureza aproveita mais silício, mas deixa a purificação mais lenta. Wafers maiores precisam de um cristal maior.
- **Transição "Primeiro wafer":** com 9 noves e 300 mm, o mercado oferece a passagem para o Processador. O wafer vira bônus de produção lá: ×1,25 por nove acima de 9 × (diâmetro ÷ 300)².
- **Desenho a carvão** num caderno de campo, com animações que seguem a fórmula: o material anda no ritmo da linha, se acumula na frente do gargalo e muda de areia para silício.
- Custos, ganhos, relatório offline, janelinha e datasheet na unidade de cada era (g, kg, t…).
- Simulador de ritmo para cada era (`npm run sim -- materia`).
- No painel do `?debug`, botões para pular para qualquer era.

### Mudou

- A "Fase 1" da v0.1 passou a ser a **Era 2, Processador**. Quem já jogava continua nela, com tudo o que tinha (o save migra para a versão 2).

### Corrigido

- `Esc` voltou a fechar os Ajustes depois de abrir o datasheet, e o foco do teclado acompanha a troca de tela.

## [0.1.0] - 2026-12-07

Primeira versão jogável.

- Fase 1 completa: clock, registradores, largura de dados, pipeline, previsor de desvio e superescalar, com o memory wall.
- Começo manual ("tu é o clock") e clique valendo o jogo todo.
- Mercado com segurar para comprar.
- Fim da fase: peça "?" e tela "Em breve: Cache".
- Save automático, exportar e importar, offline de até 2 h com relatório impresso.
- Ajustes com datasheet e reduzir animações.
- Janelinha flutuante (Picture-in-Picture) e layout para celular.
- Simulador de ritmo, testes de unidade e de ponta a ponta.

[0.3.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/EduardoMilani8/idle-pipeline/releases/tag/v0.1.0
