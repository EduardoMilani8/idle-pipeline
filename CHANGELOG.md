# Changelog

O que mudou em cada versão do Idle Pipeline. O texto de cada versão serve de descrição para a release no GitHub.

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

[0.2.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/EduardoMilani8/idle-pipeline/releases/tag/v0.1.0
