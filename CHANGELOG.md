# Changelog

O que mudou em cada versão do Idle Pipeline. O texto de cada versão serve de descrição para a release no GitHub.

## [1.0.1] - 2026-12-22

A revisão do jogo inteiro, com foco nas funcionalidades e nas animações.

### Novo

- **Toda compra aparece no desenho:** o que ela mudou reaparece por um instante, em todas as eras e na janelinha.
- **Datacenter:** a sala mostra a rede interna e a geração dos servidores. Antes, comprar a Rede interna não mudava nada no desenho.

### Mudou

- **Rede local:** Computadores, Serviços e Internet travam quando o servidor ou o cabo não aguentariam, e o card diz o que melhorar antes. Quem comprava sem olhar a fila podia ficar mais de uma hora na era.
- **Datacenter:** o SLA vai de ×1 a ×2 (antes, até ×5), e os custos da era foram refeitos. Ela acabava em 5 minutos; agora leva de 16 a 18.

### Corrigido

- Textos apertados ou por cima de linhas no Transistor, na Rede local e no Datacenter.

### Por baixo

- Testes de animação para as 12 eras: laços, cliques, compras e "reduzir animações".
- Um jogador simulado que compra sem calcular passa pelos cinco mundos e confere que ninguém trava.

## [1.0.0] - 2026-12-22

A Partida, os outros mundos, as colônias e o Laboratório. **A rota está completa: o jogo tem começo, meio e fim.**

### Novo

- **Partida:** com a Órbita completa, a nave fica pronta e a tela se abre sozinha. Escolhes o mundo, a nave viaja e tudo recomeça da areia.
- **Quatro mundos novos,** cada um com a física dele nos preços: a **Lua** (vácuo limpo, dias e noites de 14 dias), **Marte** (areia com ferro, poeira, frio e tempestades), **Europa** (gelo por cima da rocha e quase nenhum Sol) e **Mercúrio** (sete vezes o Sol e nenhum lugar para jogar o calor). Os cards com preço diferente dizem por quê.
- **Dia e noite** na Lua e **tempestades de poeira** em Marte, que mudam a produção.
- Fora da Terra, a rota termina na IA: ela já sabe construir as cidades e a rede sozinha.
- **Colônias:** o mundo que fica para trás continua trabalhando e faz **patentes**, mesmo com o jogo fechado e sem o limite de 2 h. Dá para visitar cada colônia e rever as eras como ficaram.
- **Laboratório:** as patentes compram bônus que valem em todos os mundos: **No-break** (o tempo fora vai de 2 h até 24 h), Projetos prontos (as eras começam com a primeira peça), Ferramentas melhores, Comprador automático e Rede interplanetária.
- **Mapa dos mundos:** o Sistema Solar visto de cima, com os anos na proporção certa e as ondas de rádio das colônias.
- Com os cinco mundos feitos, a rota chega ao fim, e qualquer mundo pode ser refeito.
- Modo de teste: a seção "Mundos", com os cinco mundos, as colônias, as patentes, o dia e a noite e o Laboratório.

### Mudou

- O save passou para a versão 3. Os saves antigos são convertidos sozinhos, e tudo continua na Terra.
- A tela "Em breve" saiu do jogo: não falta mais nada para anunciar.

## [0.12.0] - 2026-12-22

A Era 11, Órbita: a equação do foguete, os estágios e a radiação que vira bits. **A última era da rota.**

### Novo

- **Órbita:** a saída do Planeta, com uma civilização do tipo I e até 1,5 °C de aquecimento. A potência do planeta vai junto: mais energia, mais lançamentos.
- **Era 11, Órbita:** uma carta celeste, com a Terra vista de cima do polo norte. Começa à mão ("tu és o foguete"), e a Plataforma de lançamento automatiza.
- **A equação do foguete** (Tsiolkovsky, 1903): a barra mostra do que o foguete é feito, e o gráfico, quanto chega para cada delta-v e propelente.
- Peças: Foguete maior, Linha de montagem, Propelente (do sólido ao nuclear térmico), Estágios, Reúso, Destino (baixa, geoestacionária e Lua) e Memória com correção.
- O Destino só fica à venda quando o foguete chega lá, para a produção nunca parar.
- Animações: os satélites e a Lua seguem Kepler, cada foguete encontra o alvo dele em meia elipse, o primeiro estágio volta e pousa, e a radiação inverte bits que o código conserta.
- **Fim da Era 11:** mil toneladas na Lua em um lançamento.

## [0.11.0] - 2026-12-22

O Cabo submarino e a Era 10, Planeta: a energia de um mundo inteiro e o calor dela. **Fecha o Ato III, a cartografia.**

### Novo

- **Cabo submarino:** a saída do Continente, com 38 cidades a até 7,5 ms. A latência do continente vai junto.
- **Era 10, Planeta:** a Terra à noite, escura, com a escotilha da estação espacial. Começa à mão ("tu acendes as cidades vistas do espaço"), e a Rede elétrica global automatiza.
- **A escala de Kardashev,** de 0,73 (hoje) até o tipo I, e o **aquecimento** dividido em CO₂ e calor das máquinas, com o limite de 1,5 °C. O gráfico mostra a produção pela potência para cada matriz energética: passando do topo, mais energia só esquenta.
- Peças: Energia, Matriz energética (do carvão ao solar no deserto), Radiadores, Eficiência (até o limite de Landauer), Cabos submarinos (um continente por nível) e Satélites (a luz no vácuo).
- Animações: a noite atravessa o mapa com a curva do solstício e as cidades acendem quando é noite nelas; os satélites seguem a senoide da órbita; os pulsos cruzam os oceanos; os radiadores mandam o calor embora.
- **Fim da Era 10:** civilização do tipo I com até 1,5 °C de aquecimento.

## [0.10.0] - 2026-12-22

A Cidade conectada e a Era 9, Continente: a velocidade da luz.

### Novo

- **Cidade conectada:** a saída da Cidade, com 1 milhão de casas, nenhum apagão e latência de até 10 ms. A latência da cidade vai junto: a 4 ms, cada requisição no continente vale ×1,58.
- **Era 9, Continente:** um atlas escolar da América do Sul, claro, com 48 cidades nos lugares certos. Começa à mão ("tu és o sinal na fibra"), e o Repetidor óptico automatiza.
- **A latência pela distância:** 5 µs por km de fibra, na ida e na volta, com as distâncias de verdade entre as cidades. A barra mostra quanto vem do servidor, dos arquivos, da viagem até a região e da espera das cópias.
- **Regiões × consistência (teorema CAP):** com todas as cópias esperadas, abrir uma segunda região deixa a rede mais lenta; com quórum ou consistência eventual, mais rápida. O gráfico mostra as três curvas ao mesmo tempo.
- Peças: Cidades (Metcalfe), Backbone (mais cores de luz na fibra), Regiões da nuvem, CDN, Consistência e Aplicações.
- Animações: os pedidos andam cidade por cidade até a região e voltam, cem vezes mais devagar que a luz; a CDN responde com um anel na própria cidade; as escritas vão até as cópias; a fibra leva um pulso por cor.
- **Fim da Era 9:** 38 cidades com latência média de até 7,5 ms.

## [0.9.0] - 2026-12-22

O Treino concluído e a Era 8, Cidade: o pico do dia. **Abre o Ato III, a cartografia.**

### Novo

- **Treino concluído:** a saída da IA, com o erro do Chinchilla. O modelo vai junto: quanto mais perto do piso de 1,69, mais vale cada conexão na cidade.
- **Era 8, Cidade:** um mapa impresso, com o rio, o parque, as usinas e a fibra. Começa à mão ("tu acendes os postes"), e o Relé fotoelétrico automatiza.
- **O dia hora a hora:** a cidade pede mais energia às 19 h. O jogo simula as 24 horas: o que as usinas dão, o que as baterias guardam da madrugada para a noite e o que fica no escuro. Casas demais para a rede dão prejuízo.
- **A latência** como uma soma: a última milha (cobre, cabo, fibra, 5G) mais o caminho até a conta (datacenter longe, na cidade, no bairro, no poste).
- Animações: um dia a cada 16 s, com a noite caindo, as casas acendendo, o apagão em rodízio, a bateria enchendo e esvaziando, e os pacotes andando na velocidade da latência.
- **Fim da Era 8:** 1 milhão de casas, nenhum apagão e latência de até 10 ms.

### Mudou

- O corpo dos datasheets virou um componente só (`EraDatasheet.svelte`), usado pelas eras novas.

## [0.8.0] - 2026-12-22

O Deploy e a Era 7, IA: a lei de escala. **Fecha o Ato II.**

### Novo

- **Deploy:** a saída do Datacenter, com 4.096 servidores juntos e aceleração de pelo menos 2.048×. A aceleração vai junto e deixa o campus de GPUs mais rápido, de ×1 a ×1,52.
- **Era 7, IA:** o papel milimetrado de laboratório, claro de novo depois de três eras escuras, com uma caneta vermelha e uma azul. Começa à mão ("tu ajustas os pesos": cada clique é um passo de treino), e o Script de treino automatiza.
- **A lei de escala do Chinchilla:** o erro cai como uma potência dos parâmetros e dos dados, até um piso. Os dois crescem juntos, e um treino só cabe se as 6 × P × D operações couberem em 30 dias do campus. Peças: Parâmetros, Dados, GPUs, Precisão, Interconexão e Arquitetura (perceptron, MLP, LSTM, Transformer).
- O gráfico do erro pela computação em escala logarítmica (a fronteira de cada arquitetura, o piso, o limite de 30 dias e o treino de agora), a barra de onde está o erro, os pesos, o modelo e o campus. Os cards dizem o erro antes e depois da compra.
- Animações: uma pena de registrador desenha a curva do treino, mais devagar quanto mais dias ele leva; as GPUs piscam conforme a interconexão; os pesos assentam ao longo do treino.
- **Fim da Era 7:** com 1 bilhão de parâmetros aparece o "?"; com o erro do Chinchilla, "Em breve: Cidade".
- O simulador joga a Era 7 (16,6 min, sempre com 20 tokens por parâmetro), e o modo de teste tem o botão dela.

## [0.7.0] - 2026-12-15

O Online e a Era 6, Datacenter: a Lei de Amdahl.

### Novo

- **Online:** a saída da Rede local. Com a fibra e pelo menos 90% dos usuários satisfeitos, o serviço sai para o mundo. A satisfação vai junto e vira o **SLA** do datacenter: cada tarefa vale de ×1 (90%) a ×5 (98%). Ao seguir, fecha-se a capa da planta baixa.
- **Era 6, Datacenter:** a sala escura dos servidores, a terceira era escura, com os LEDs nas cores do "silício sob a lente" do design original. Começa à mão ("tu ligas os cabos": cada clique faz uma tarefa), e o Primeiro rack faz os servidores trabalharem sozinhos.
- **A Lei de Amdahl:** a aceleração é 1 ÷ (s + (1 − s) ÷ N) e nunca passa de 1 ÷ s. Mais servidores chegam perto do teto, mas a eficiência cai; a Paralelização sobe o teto. Servidores, Paralelização, Geração dos servidores, Energia, Refrigeração e Rede interna.
- **Os três limites:** trabalham juntos os servidores comprados, os que a energia liga (com o PUE da refrigeração) e os que a rede interna junta, o que for menor. Os cards dizem qual limite segura a compra.
- O desenho mostra os racks com os LEDs (trabalhando, fora da rede ou sem energia), os corredores frios e quentes e a curva de Amdahl com a reta ideal, o teto e o ponto do datacenter.
- Animações: cada rodada do trabalho começa com a parte sequencial (um servidor dourado, os outros magenta, esperando) e termina com a paralela (todos verde-água), na proporção da conta.
- **Fim da Era 6:** com 1.024 servidores juntos aparece o "?"; com 4.096 juntos e aceleração de pelo menos 2.048×, "Em breve: IA".
- O simulador joga a Era 6 (17,4 min), e o modo de teste tem o botão dela, com o meio e o fim.

### Mudou

- A Rede local não mostra mais "Em breve: Datacenter": o Online ocupa o lugar dele. O "?" do modem continua como aviso.

## [0.6.0] - 2026-12-15

A Conexão e a Era 5, Rede local: o escritório e a fila.

### Novo

- **Conexão:** a saída do Computador. Quando o compilador roda e a CPU fica ocupada pelo menos 90% do tempo, o computador vai para o escritório como servidor. O disco vai junto e vira a capacidade do servidor: ×1 com HD, ×1,42 com SSD. Ao seguir, fecha-se a capa da placa de circuito.
- **Era 5, Rede local:** a planta baixa de um escritório em cianotipia, a segunda era escura. Começa à mão ("tu és o pacote": cada clique leva um pedido até o servidor), e o Cabo coaxial faz a rede andar sozinha.
- **A fila M/M/1:** o tempo de resposta é o tempo de serviço ÷ (1 − utilização), então perto de 100% a fila explode, e passando do joelho um computador a mais diminui a produção. Computadores, Servidor, Concentrador (hub, switch, roteador), Cabeamento, Serviços e Internet.
- **A rede também é uma fila:** no barramento e no hub, os computadores dividem o cabo e os pacotes colidem; o switch dá uma porta para cada um.
- O desenho mostra as mesas, os cabos até o concentrador, o servidor com a fila na frente dele, o modem na porta, a curva do tempo de resposta com o ponto do servidor e o carimbo da planta. Os cards dizem como ficam o servidor e a satisfação antes de comprar.
- Animações: os pacotes andam pelos cabos e colidem no cabo compartilhado, e a fila cresce e diminui de um em um, com a média da fórmula.
- **Fim da Era 5:** com o primeiro modem aparece o "?"; com a fibra e pelo menos 90% dos usuários satisfeitos, "Em breve: Datacenter".
- O simulador joga a Era 5 (17,4 min), e o modo de teste tem o botão dela, com o meio e o fim.

### Mudou

- O Computador não mostra mais "Em breve: Rede local": a Conexão ocupa o lugar dele. O "?" do compilador continua como aviso.
- Os textos do card de saída concordam com o gênero do nome ("Conexão · pronta!", "Ver a Conexão").

## [0.5.0] - 2026-12-15

O Primeiro boot e a Era 4: começa o Ato II, a máquina.

### Novo

- **Primeiro boot:** a saída da Memória. Quando a hierarquia esconde a RAM, o card do Primeiro boot toma o lugar de "Em breve: Computador". O tempo médio de acesso vai junto e vira velocidade no Computador: ×(1,5 ÷ tempo médio)².
- **Era 4, Computador:** a placa de circuito, a primeira era escura. Começa à mão ("tu és o usuário": cada clique no teclado roda um comando), e o Monitor de lote roda os comandos sozinho.
- **Multiprogramação:** a CPU fica ocupada 1 − pⁿ do tempo (p: espera do disco; n: programas na memória). Sistema operacional (1 → 2 → 4 → 8 programas, com memória virtual), Armazenamento (fita → disquete → HD → SSD), Pentes de RAM, Placa de vídeo e Programas.
- **Lei de Wirth:** cada programa novo vale mais, mas é maior; os cards dizem quantos vão caber depois da compra.
- O terminal mostra o escalonador em ação: cada programa rodando, pronto ou esperando o disco, instante por instante.
- As telas do jogo (mercado, Ajustes, datasheet, relatório offline e celular) funcionam num tema escuro.
- O simulador pesa compras em par, para peças que só ajudam juntas.
- **Fim da Era 4:** com o compilador e a CPU ocupada pelo menos 90% do tempo, "Em breve: Rede local".
- **Modo de teste (`?debug`) novo:** um painel numa coluna ao lado do jogo, para testar tudo sem esperar: ir para qualquer era (com as peças das anteriores), pôr a era no começo, no meio ou pronta para sair, mudar o nível de cada peça, +1 min ou +1 h de produção, velocidade ×10 e ×100, simular tempo fora (com o relatório) e ver de novo as telas de fim. Um teste obriga cada era nova a trazer o meio e o fim para o painel.
- A página tem um título para leitores de tela, nos dois layouts.

### Mudou

- A Memória não mostra mais "Em breve: Computador": o Primeiro boot ocupa o lugar dele. O "?" do L3 continua como aviso.

## [0.4.0] - 2026-12-14

O Tape-out e a Era 3: o Ato I está completo.

### Novo

- **Tape-out:** a saída do Processador, no memory wall (eficiência abaixo de 40%). O card "?" continua aparecendo aos 60% como aviso. A tela mostra o processador congelado e o que ele vale na Era 3.
- **Era 3, Memória:** o filme *rubylith* na mesa de luz. Começa à mão ("tu és o barramento": cada clique leva uma palavra da RAM até a CPU), e o Controlador de memória automatiza.
- **O tempo médio de acesso:** L1 + erros × (L2 + erros × (L3 + erros × RAM)). O Clock da memória acelera os caches, mas a RAM fica para trás: o memory wall de novo, agora para derrubar.
- **Caches L1, L2 e L3** pela regra da raiz quadrada, **Associatividade** e **Prefetcher** para os "3 Cs" dos erros (capacidade, conflito e frios), e **Canais**.
- O desenho mostra a CPU da Era 2 embaixo do filme, a hierarquia recortada em vermelho, a barra de onde vai o tempo, com a maior fatia circulada, e a lupa com as vias do L1.
- Animações: as palavras andam no barramento até o nível que as tem, seguindo as taxas de erro reais, e cada cache novo é cortado no filme com o estilete.
- Fim da Era 3 por enquanto: com o L3 e o tempo médio até 1,5 ciclo, aparece "Em breve: Computador".
- Cada era pode dizer quanto vale um clique. Na Era 3, um clique leva uma palavra inteira.
- No painel do `?debug`, o botão ERA 3.

### Mudou

- O Processador não mostra mais "Em breve: Cache": o Tape-out ocupa o lugar dele. O processador leva a largura de dados (o tamanho da palavra na Era 3) e os níveis de clock comprados depois do memory wall (×1,25 cada).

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

[0.4.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/EduardoMilani8/idle-pipeline/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/EduardoMilani8/idle-pipeline/releases/tag/v0.1.0
