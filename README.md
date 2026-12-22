# Idle Pipeline

Jogo idle sobre arquitetura de computadores: **da areia às estrelas**.

**[▶ Jogar agora](https://eduardomilani8.github.io/idle-pipeline/)** · roda no navegador, no computador ou no celular.

![A linha de produção da Era 0 desenhada a carvão num caderno de campo: extração, forno a arco, purificação, cristal e fatiamento, com o gargalo circulado à mão](docs/media/era-0.png)

## O que é

Tu começas com uma pá na areia e terminas saindo do planeta. O jogo é uma sequência de **eras**, e cada era é um jogo idle próprio: tu constróis alguma coisa até ela começar a **esperar por outra**, e esse gargalo aponta a era seguinte, como acontece no hardware de verdade. A peça que uma era constrói vai junto para a próxima.

O **Ato I, o chip**, está completo, com quatro eras: a **Matéria-prima** (da areia ao wafer), o **Transistor** (os circuitos gravados com luz UV), o **Processador** (o chip desenhado a lápis) e a **Memória** (a hierarquia recortada em filme vermelho). O **Ato II, a máquina**, também: o **Computador**, montado numa placa de circuito, a **Rede local**, a planta baixa de um escritório, o **Datacenter**, uma sala escura cheia de servidores, e a **IA**, um treino no papel milimetrado do laboratório. O **Ato III, a rede**, também: a **Cidade**, um mapa em que a noite passa, o **Continente**, um atlas escolar com as distâncias de verdade, e o **Planeta**, a Terra à noite vista do espaço. O **Ato IV, o espaço**, é a **Órbita**, uma carta celeste. Depois da Terra vêm mais **quatro mundos**: a Lua, Marte, Europa e Mercúrio. O jogo continua produzindo quando tu sais (até 2 h, ou até 24 h com o No-break) e cabe numa janelinha flutuante no canto da tela, sem exigir atenção. A rota completa, com 12 eras em 4 atos, está em [docs/design/ROTA.md](docs/design/ROTA.md).

## Como se joga

### Era 0: Matéria-prima

- **Tu és a pá:** cada clique na pilha de areia cava 1 g de silício. Compra a **Esteira** e a linha de produção começa a andar sozinha.
- **A linha anda no ritmo da etapa mais lenta:** extração → forno a arco → purificação → cristal → fatiamento. Melhorar uma estação que não é o gargalo não muda nada. O gargalo aparece circulado no desenho, com o material se acumulando na frente dele, e pula de estação em estação conforme tu compras.
- **Pureza e diâmetro:** cada "nove" de pureza aproveita mais silício, mas deixa a purificação mais lenta. Wafers maiores desperdiçam menos borda, mas precisam de um cristal maior.
- **Primeiro wafer:** com 9 noves (99,9999999%) e um wafer de 300 mm, a aba do mercado mostra "!". Tu escolhes quando seguir. Ficar mais um pouco vale a pena: cada nove a mais deixa menos defeitos na Era 1, e um wafer maior grava mais cópias.

```
produção = capacidade da estação mais lenta × aproveitamento
aproveitamento = (1 − sucata) × borda aproveitada do wafer
```

### Era 1: Transistor

![A sala amarela: a lâmpada UV acende sobre a máscara e a lente; ao lado, o wafer visto de cima com os chips que funcionam e os que saíram com um ✕; à direita, o somador completo desenhado como 9 portas NAND](docs/media/era-1.png)

- **Tu és o interruptor:** cada clique acende a luz UV e grava um transistor. Compra o **Obturador automático** e a luz passa a piscar sozinha. A sala é amarela porque a resina do wafer reage à luz azul e UV, e a luz amarela não grava nada.
- **A máscara** carrega o circuito que cada flash grava, e cada uma é feita das anteriores ("tudo sai da NAND"): transistor, NOT, NAND, XOR, meio somador, flip-flop, somador completo, somador de 4 bits e ULA de 4 bits.
- **Tamanho × rendimento:** um circuito só funciona se todos os transistores dele saírem bons. Com a sala suja, circuito grande quase nunca sai inteiro. A **Sala limpa** reduz os defeitos e libera as máscaras maiores. O stepper usa sozinho a máscara que mais rende, e o wafer visto de cima marca com um ✕ os chips com defeito.
- **A Lente** é a Lei de Moore, de 10 µm (1971) a 0,8 µm (1989): transistores menores, mais cópias por flash. O stepper anda pelo wafer em serpentina, cada flash gravando um campo maior.
- **Circuito integrado:** com a ULA de 4 bits funcionando em pelo menos 50% dos chips, num processo de 3 µm ou menor. Cada lente além de 3 µm vira ×1,25 de produção no Processador.

```
produção = exposições/s × cópias × transistores do circuito × rendimento
rendimento = e^(−defeitos por transistor × transistores)
```

### Era 2: Processador

![O processador se desenha a lápis, as instruções atravessam o pipeline e as peças compradas no mercado se desenham no chip](docs/media/idle-pipeline.gif)

- **Tu és o clock:** no começo, cada clique no cristal executa uma instrução. Compra o **Oscilador de cristal** e o clock passa a bater sozinho. O clique continua valendo o jogo todo, e cada clique dá 0,1 s de produção.
- **Mercado:** Clock, Registradores, Largura de dados, Pipeline (até 5 etapas), Previsor de desvio e Superescalar. Segura o botão de compra para comprar em sequência.
- **O memory wall:** quanto mais rápido o clock, mais a CPU espera a memória lenta (núcleo magnético, 1 µs). Dá para ver no desenho: as instruções se acumulam no IF enquanto o pacote vai até a memória e volta. Aos 60% de eficiência aparece a peça **"?"** como aviso.
- **Tape-out:** quando a CPU passa a maior parte do tempo esperando (eficiência abaixo de 40%), o projeto vai para a fábrica. O processador segue para a Era 3: a largura dá o tamanho da palavra lá, e cada nível de clock comprado depois do wall vale ×1,25.

```
IPS = frequência × IPC × eficiência da memória × largura × bônus do processo
eficiência da memória = 1 / (1 + acessos por instrução × latência × frequência)
```

### Era 3: Memória

![A mesa de luz: a CPU da Era 2 em cinza embaixo do filme, os caches L1, L2 e L3 e a RAM recortados em vermelho, e embaixo a barra do tempo médio de acesso, com a maior parte circulada](docs/media/era-3.png)

- **Tu és o barramento:** cada clique na RAM leva uma palavra (8 bytes num processador de 64 bits) até a CPU. Compra o **Controlador de memória** e a CPU passa a buscar os dados sozinha.
- **O memory wall de novo, agora para derrubar:** o **Clock da memória** acelera os caches, mas a RAM fica para trás. Quanto mais clock, maior a fatia da RAM no tempo médio de acesso.
- **A hierarquia:** pequeno e rápido perto, grande e lento longe. Os caches L1, L2 e L3 seguem a regra da raiz quadrada (4 vezes maior erra a metade), e os erros do L1 se dividem nos **"3 Cs"**: de capacidade (tamanho), de conflito (**Associatividade**) e frios (**Prefetcher**). Os **Canais** atendem pedidos ao mesmo tempo.
- **Onde vai o tempo:** uma barra divide o tempo médio por nível, com a maior fatia circulada. As palavras andam no barramento até o nível que as tem, e cada cache novo é cortado no filme com o estilete.
- **Primeiro boot:** com o L3 e o tempo médio até 1,5 ciclo, a hierarquia esconde a RAM, e a máquina pode ser ligada. O tempo médio vai junto e vira velocidade no Computador: ×(1,5 ÷ tempo médio)². Com 1 ciclo, ×2,25.

```
produção    = canais × bytes por palavra × clock ÷ tempo médio de acesso
tempo médio = L1 + erros × (L2 + erros × (L3 + erros × RAM))
```

### Era 4: Computador

![A placa de circuito verde: a CPU no soquete, os pentes de RAM, o disquete e a placa de vídeo ligados por trilhas de cobre, e o terminal com os programas na memória, cada um rodando ou esperando o disco, e a utilização da CPU](docs/media/era-4.png)

- **Tu és o usuário:** cada clique no teclado roda um comando. Compra o **Monitor de lote** e os comandos passam a rodar sozinhos.
- **Multiprogramação:** enquanto um programa espera o disco, outro usa a CPU. Com `n` programas na memória, cada um esperando o disco uma parte `p` do tempo, a CPU fica ocupada 1 − pⁿ. O **Sistema operacional** deixa rodar mais programas (1 → 2 → 4 → 8, com memória virtual), mas só cabem os que a **RAM** comporta. O **Armazenamento** (fita → disquete → HD → SSD) diminui a espera, e a **Placa de vídeo** tira trabalho da CPU.
- **Lei de Wirth:** cada **Programa** novo vale mais, mas é maior. Às vezes, instalar um faz caber menos na RAM, e a utilização cai até comprares mais memória. Os cards dizem quantos vão caber depois da compra.
- **O escalonador na tela:** o terminal mostra, instante por instante, cada programa rodando, pronto ou esperando o disco.
- **Conexão:** com o compilador instalado e a CPU ocupada pelo menos 90% do tempo, o computador vai para o escritório como servidor. O disco vai junto: no servidor, a capacidade fica ×(1 − p) ÷ 0,6. Com HD, ×1; com SSD, ×1,42.

```
produção   = velocidade × valor dos programas × utilização da CPU
utilização = 1 − pⁿ   (p: espera do disco; n: programas na memória)
```

### Era 5: Rede local

![A planta baixa de um escritório em cianotipia: a sala de trabalho com os computadores nas mesas e os cabos até o switch, a sala do servidor com a fila de pedidos na frente do rack, e à direita a curva do tempo de resposta pela utilização do servidor, com um ponto onde ele está](docs/media/era-5.png)

- **Tu és o pacote:** ainda não há cabo, então cada clique leva um pedido até o servidor. Compra o **Cabo coaxial** e a rede anda sozinha.
- **A fila:** os computadores mandam pedidos para um servidor só, que atende um de cada vez. O tempo de resposta é o tempo de serviço dividido por (1 − utilização): com o servidor 50% ocupado, o dobro; com 90%, dez vezes. Os usuários que esperam demais desistem (a satisfação cai).
- **O joelho:** **Computadores** trazem mais pedidos e mais produção, até o servidor passar de uns 80% ocupado. Daí em diante, um computador a mais **diminui** a produção. O **Servidor** move o joelho, e os **Serviços** (arquivos, impressora, e-mail, web…) valem mais, mas pesam mais no servidor. Os cards dizem como ficam o servidor e a satisfação antes de comprar.
- **A rede também é uma fila:** no barramento e no **hub**, os computadores dividem o mesmo cabo, e os pacotes colidem. O **switch** dá uma porta para cada um, e a fila do cabo some. O **Cabeamento** vai de 10 Mb/s a 10 Gb/s. Com o roteador, a **Internet** (modem discado → ISDN → ADSL → fibra) traz pedidos de fora, que valem mais e enchem a fila.
- **Na tela:** os pacotes andam pelos cabos e colidem no cabo compartilhado; a fila na frente do servidor cresce e diminui, com o tamanho médio da fórmula; e um ponto anda na curva do tempo de resposta.
- **Online:** com a fibra e pelo menos 90% dos usuários satisfeitos, o serviço sai para o mundo. A satisfação vai junto e vira o **SLA** do datacenter: cada tarefa vale ×√(0,1 ÷ (1 − satisfação)), de ×1 (90%) a ×2 (97,5%).

```
produção          = pedidos atendidos × valor × satisfação
tempo de resposta = tempo de serviço ÷ (1 − utilização)   (a fila M/M/1)
satisfação        = paciência ÷ (paciência + tempo de resposta)
```

### Era 6: Datacenter

![A sala escura dos servidores: fileiras de racks com LEDs, quase todos magenta (esperando) e um dourado (a parte sequencial), alguns apagados por falta de energia, e à direita a curva da Lei de Amdahl, com a reta ideal, o teto de 1 ÷ s e o ponto do datacenter encostado nele](docs/media/era-6.png)

- **Tu ligas os cabos:** cada clique no primeiro rack faz uma tarefa. Compra o **Primeiro rack** e os servidores trabalham sozinhos.
- **A Lei de Amdahl:** se uma parte `s` do trabalho só pode ser feita por um servidor de cada vez, a aceleração nunca passa de 1 ÷ s. Com 5% sequencial, o máximo é 20×, com 100 ou com 100 mil servidores. Mais **Servidores** chegam perto do teto, mas a eficiência cai; a **Paralelização** sobe o teto (de 50% sequencial até 0,02%). A **Geração dos servidores** é a peça sem fim.
- **Os três limites:** trabalham juntos os servidores comprados, os que a **Energia** liga e os que a **Rede interna** junta, o que for menor. A **Refrigeração** baixa o PUE (a energia total ÷ a dos computadores) e liga mais servidores com a mesma energia. Os cards dizem qual limite segura a compra.
- **Na tela:** cada rodada do trabalho começa com a parte sequencial, um LED dourado e o resto magenta, esperando, e termina com a paralela, tudo verde-água. Com muitos servidores e uma parte sequencial grande, a sala fica magenta quase o tempo todo. À direita, a curva de Amdahl com a reta ideal, o teto e o ponto do datacenter.
- **Deploy:** com 1.024 servidores juntos aparece a peça **"?"**; com 4.096 juntos e aceleração de pelo menos 2.048×, a saída fica pronta. A aceleração vai junto e deixa o campus de GPUs até 1,52 vez mais rápido.

```
servidores juntos (N) = o menor entre: comprados, ligados pela energia, juntados pela rede
aceleração            = 1 ÷ (s + (1 − s) ÷ N)   (Lei de Amdahl)
produção              = tarefas de um servidor × aceleração × SLA
```

### Era 7: IA

![Papel milimetrado de laboratório: o gráfico do erro do modelo pela computação do treino, com a fronteira em azul, uma pena vermelha desenhando a curva do treino de agora até o ponto, o piso tracejado, e à direita os pesos, o modelo e o campus de GPUs](docs/media/era-7.png)

- **Tu ajustas os pesos:** cada clique é um passo de treino. Compra o **Script de treino** e o modelo treina sozinho.
- **A lei de escala (Chinchilla):** o erro cai como uma potência dos **Parâmetros** e dos **Dados**, até um piso que nenhum modelo passa. Os dois precisam crescer juntos, com cerca de 20 tokens por parâmetro; a barra "onde está o erro" diz qual comprar. Cada **Arquitetura** nova, do perceptron ao Transformer, desce a fronteira inteira.
- **O limite de 30 dias:** um treino de 6 × P × D operações precisa caber em 30 dias do campus. **GPUs**, **Precisão** e **Interconexão** aumentam a computação.
- **Na tela:** uma pena de registrador desenha a curva do treino, mais devagar quanto mais dias ele leva. No campus, os quadrados claros são as GPUs esperando a interconexão.
- **Treino concluído:** com 1 bilhão de parâmetros aparece a peça **"?"**; com o erro do Chinchilla, a saída fica pronta. Quanto mais perto do piso, mais vale cada conexão na cidade.

```
erro     = 1,69 + arquitetura × (406,4 ÷ P^0,34 + 410,7 ÷ D^0,28)
treino   = 6 × P × D operações, no máximo 30 dias do campus
produção = respostas × computação do campus × qualidade (quanto menor o erro, maior)
```

### Era 8: Cidade

![Mapa de uma cidade à noite: os quarteirões acesos em amarelo, alguns no escuro, o rio e a fibra em vermelho; à direita, os postes, a bateria, o gráfico de quanto a cidade pede em cada hora, com o pico às 19 h, e a barra da latência](docs/media/era-8.png)

- **Tu acendes os postes:** cada clique acende um. Compra o **Relé fotoelétrico** e eles acendem sozinhos ao anoitecer.
- **O pico das 19 h:** a cidade pede muito mais energia à noite do que de madrugada, e as **Usinas** precisam aguentar o pico. O que elas não aguentam fica no escuro. As **Baterias** levam a sobra da madrugada para a noite, e a **Rede inteligente** abaixa o pico.
- **A latência** é uma soma: a **Última milha** (do cobre ao 5G) mais o caminho até a **Computação de borda**. Melhorar só um lado deixa de ajudar.
- **Na tela:** um dia inteiro passa a cada 16 s. A noite cai, as casas acendem, e os quarteirões sem energia se revezam no escuro.

```
atendida = energia entregue ÷ energia pedida no dia
produção = casas × atendida² × (80 ms ÷ latência) × serviços × IA
```

### Era 9: Continente

![Mapa da América do Sul como num atlas escolar: as cidades ligadas por fibra em vermelho, as regiões da nuvem como quadrados azuis; à direita, a fibra com as cores de luz, a barra de onde vem a latência, o gráfico da latência pelo número de regiões e o tráfego](docs/media/era-9.png)

- **Tu és o sinal na fibra:** cada clique atravessa a fibra uma vez. Compra o **Repetidor óptico** e o sinal atravessa sozinho.
- **A velocidade da luz:** na fibra, ela leva 5 µs por km. Cada **Cidade** nova traz mais pares que conversam (a lei de Metcalfe), mas fica mais longe, e a latência média sobe. As cidades e as distâncias são de verdade.
- **O preço da consistência (CAP):** mais **Regiões da nuvem** aproximam as leituras, mas cada escrita precisa esperar as cópias, que ficam mais longe umas das outras. A **Consistência** mais fraca (a maioria, depois nenhuma) faz as regiões valerem a pena. A **CDN** responde os arquivos na própria cidade.
- **O Backbone** põe mais cores de luz na mesma fibra, e as **Aplicações** pedem mais tráfego.
- **Na tela:** os pedidos andam pelas rotas até a região e voltam, cem vezes mais devagar que a luz de verdade.

```
latência = servidor + arquivos × (1 − CDN) + ida à região + escritas × espera das cópias
produção = pares de cidades × tráfego que passa × resposta × aplicações × cidade
```

### Era 10: Planeta

![O mapa do mundo com a noite atravessando, as luzes das cidades em dourado, os cabos submarinos e os satélites; embaixo, a escala de Kardashev, o aquecimento contra o limite de 1,5 °C e a matriz energética; à direita, a escotilha e o gráfico da produção pela potência](docs/media/era-10.png)

- **Tu acendes as cidades vistas do espaço:** cada clique acende uma na escotilha. Compra a **Rede elétrica global** e elas acendem sozinhas.
- **A escala de Kardashev:** mais **Energia** faz mais contas, e a meta é o **tipo I** (10¹⁶ W, 500 vezes o que a humanidade usa hoje).
- **O calor:** o CO₂ esquenta primeiro, e a **Matriz energética** resolve. Depois sobra o calor das próprias máquinas, que nem a fusão evita. O Sol e o vento não somam calor, porque essa energia já ia esquentar a Terra. Passando de 1,5 °C, mais energia rende **menos**.
- **Eficiência:** mais contas por joule, até o **limite de Landauer**, o mínimo de energia para apagar um bit.
- **Cabos submarinos** ligam um continente por vez, e os **Satélites** atendem quem está longe e são mais rápidos: a luz anda 47% mais rápido no vácuo que na fibra.
- **Na tela:** a noite dá a volta na Terra a cada 24 s, com a curva de verdade do solstício de dezembro.

```
aquecimento = CO₂ dos fósseis + calor × (1 − Sol e vento) × (1 − radiadores)
produção    = pessoas × potência × contas por joule × resposta × 1 ÷ (1 + (aquecimento ÷ 1,5 °C)²)
```

### Era 11: Órbita

![Uma carta celeste com a Terra no meio, os satélites nas órbitas baixa e geoestacionária, a Lua e os foguetes a caminho dela; à direita, a plataforma com o foguete pousando, do que o foguete é feito, o gráfico da carga por delta-v e uma palavra de memória com bits invertidos](docs/media/era-11.png)

- **Tu és o foguete:** cada clique é um lançamento. Compra a **Plataforma de lançamento** e eles saem sozinhos.
- **A equação do foguete:** quase tudo o que sai do chão é propelente, que serve para levar o próprio propelente. De um foguete para a órbita baixa chegam uns 3%.
- **Propelente e Estágios** fazem chegar mais. Jogar fora o tanque vazio (um estágio) vale tanto quanto um motor melhor.
- **Destino:** a órbita geoestacionária e a Lua valem mais por quilo, mas chega bem menos foguete lá.
- **Reúso:** o primeiro estágio volta e pousa. O trabalho no chão não fica mais barato, então o ganho para em 10 vezes.
- **Memória com correção:** lá em cima a radiação inverte bits. O código de Hamming gasta 8 bits a mais em cada 64 e conserta.
- **Na tela:** os satélites seguem Kepler. Quanto mais baixo, mais rápido, e os geoestacionários giram junto com a Terra.

```
estágio  = (e^(−delta-v ÷ (estágios × exaustão)) − 8%) ÷ 92%
chega    = estágio elevado ao número de estágios
produção = lançamentos × carga × valor do destino × bits que sobrevivem
```

### Depois da Órbita: os outros mundos

![O mapa dos mundos: o Sistema Solar visto de cima, com a Terra e a Lua como colônias e a nave em Marte](docs/media/mundos.png)

- **A Partida:** com a Órbita completa, a nave está pronta. Escolhes o mundo, ela viaja, e tudo recomeça da areia. O que ficou para trás vira uma **colônia**.
- **Cada mundo muda alguns preços, com física de verdade,** e o card diz por quê:

| Mundo | O que muda |
|---|---|
| **Lua** | a sala limpa custa ×0,2 (o vácuo já é limpo); a refrigeração, ×4 (sem ar, o calor só sai como luz); dia lunar ×1,5, noite lunar ×0,5 |
| **Marte** | purificar custa ×2 (a areia tem 18% de ferro); a sala limpa, ×2; a internet, ×3 (a Terra fica a 12 minutos de luz); a refrigeração, ×0,1; tempestades de poeira |
| **Europa** | extrair custa ×2,5 (a rocha está debaixo do gelo); a RAM, ×1,5 (radiação); a energia, ×2,5 (4% do Sol); a refrigeração, ×0,05 |
| **Mercúrio** | o forno custa ×0,2 e a energia, ×0,2 (quase sete vezes o Sol); o clock, ×1,3; a refrigeração, ×6 |

- **A rota dos outros mundos termina na IA:** ela já sabe construir as cidades e a rede sozinha.
- **As colônias fazem patentes** o tempo todo, mesmo com o jogo fechado. Quanto melhores as peças que levaste de era em era, mais patentes. Dá para visitar cada colônia e rever as eras como ficaram.
- **O Laboratório** troca patentes por bônus que valem em todos os mundos: o **No-break** (o tempo fora vai de 2 h até 24 h), Projetos prontos, Ferramentas melhores, o Comprador automático e a Rede interplanetária.

![A Era 5 em Marte durante uma tempestade de poeira, com a produção pela metade](docs/media/marte.png)

### Em todas as eras

- **Ajustes:** o *datasheet* com a fórmula da era e os valores atuais, reduzir animações, exportar e importar o save, apagar o progresso.
- **Janelinha:** no Chrome e no Edge, abre uma janela flutuante que fica por cima das outras. Em telas pequenas, o jogo usa esse layout automaticamente.
- **Save da v0.1:** quem já jogava continua no Processador, com tudo o que tinha. Para jogar a Era 0 desde o começo, usa **Ajustes → Apagar o progresso** (dá para guardar o save antes com **Exportar save**).

## Rodar localmente

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre em http://localhost:5173/idle-pipeline/. Para testar sem esperar, adiciona `?debug` ao endereço: aparece o **modo de teste**, um painel ao lado do jogo para pular para qualquer era, pôr a era no começo, no meio ou pronta para sair, mudar o nível de cada peça, aumentar o saldo, acelerar o tempo (×10, ×100), simular tempo fora e abrir a Partida de novo. A seção **Mundos** leva a qualquer mundo, cria colônias, dá patentes e troca o dia pela noite. Funciona também no site publicado: https://eduardomilani8.github.io/idle-pipeline/?debug

## Testes e ferramentas

| Comando | O que faz |
|---|---|
| `npm test` | testes do núcleo (Vitest): fórmulas, gargalos, custos, offline, transição de era, save e migrações, as animações, os mundos, o Laboratório e um jogador que compra sem calcular, nos cinco mundos |
| `npm run e2e` | testes de ponta a ponta no navegador (Playwright): as aberturas, a rota inteira, as animações de cada era (laços, cliques, compras e "reduzir animações"), mercado, save, relatório, as transições, a Partida, os mundos, as colônias, o Laboratório, Ajustes, janelinha, celular e o modo de teste |
| `npm run sim` | **simulador de ritmo**: joga cada era sem interface e mostra o tempo de cada compra (`npm run sim -- transistor` joga só a Era 1, e `npm run sim -- marte`, a rota de Marte) |
| `npm run check` | checagem de tipos (TypeScript e Svelte) |
| `npm run build` | gera o site em `dist/` |

Na primeira vez, o `npm run e2e` precisa do navegador do Playwright:

```bash
npx playwright install chromium
```

O simulador compra sempre a peça que dá mais produção por moeda gasta e confere três metas por era: primeira compra em menos de 10 s, nenhuma espera maior que 90 s e a duração da era.

| Era | Primeira compra | Maior espera | Duração |
|---|---|---|---|
| 0. Matéria-prima | 2,5 s | 74 s | 17,6 min (meta: 15 a 20) |
| 1. Transistor | 2,5 s | 70 s | 17,5 min (meta: 15 a 20) |
| 2. Processador | 2,5 s | 72 s | 19,2 min (meta: 17 a 23) |
| 3. Memória | 2,5 s | 52 s | 17,5 min (meta: 15 a 20) |
| 4. Computador | 2,5 s | 60 s | 17,3 min (meta: 15 a 20) |
| 5. Rede local | 2,5 s | 42 s | 17,4 min (meta: 15 a 20) |
| 6. Datacenter | 2,5 s | 38 s | 16,2 min (meta: 15 a 20) |
| 7. IA | 2,5 s | 82 s | 16,6 min (meta: 15 a 20) |
| 8. Cidade | 2,5 s | 50 s | 16,9 min (meta: 15 a 20) |
| 9. Continente | 2,5 s | 36 s | 17,9 min (meta: 15 a 20) |
| 10. Planeta | 2,5 s | 42 s | 17,7 min (meta: 15 a 20) |
| 11. Órbita | 2,5 s | 81 s | 16,9 min (meta: 15 a 20) |

Nos outros mundos, sem nenhum bônus do Laboratório, as eras levam de 15 a 26 min. As mais lentas são a Matéria-prima em Marte (26,0 min) e o Processador em Mercúrio (23,2 min).

A cada push na `main`, o GitHub Actions roda tudo isso e publica o jogo no GitHub Pages.

## Como o código é organizado

```
src/
  core/      regras do jogo em TypeScript puro (sem tela): fórmula, compras, offline, save
  eras/      cada era é um módulo (regras, números, tema, desenho); pieces.ts diz o que uma era entrega à seguinte
  worlds/    os cinco mundos, as colônias, as patentes e o Laboratório
  ui/        componentes Svelte: tela, mercado, mapa dos mundos, Ajustes, relatório, janelinha
  i18n/      todos os textos do jogo (pt-BR)
  sim/       o simulador de ritmo
e2e/         testes no navegador
docs/        ARQUITETURA.md e o design original
```

As decisões estão explicadas em [docs/ARQUITETURA.md](docs/ARQUITETURA.md), e o design completo em [docs/design/PROMPT.md](docs/design/PROMPT.md). Para continuar o desenvolvimento (estado atual, testes pendentes e próximos passos), começa por [docs/CONTINUAR.md](docs/CONTINUAR.md).

## Roadmap

A rota completa está em [docs/design/ROTA.md](docs/design/ROTA.md): 12 eras em 4 atos (o chip, a máquina, a rede e o espaço), construídas em ordem. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

- [x] **v0.1: o Processador** (hoje a Era 2). Lápis no papel: clock, registradores, largura, pipeline, previsor, superescalar e o memory wall.
- [x] **v0.2: o núcleo de eras e a Era 0, Matéria-prima.** Caderno de campo a carvão: a linha de produção, a pureza, o wafer e a transição **Primeiro wafer**.
- [x] **v0.3: Era 1, Transistor.** A sala amarela: a fotolitografia, as máscaras do transistor à ULA, o rendimento, a sala limpa, a Lei de Moore e a transição **Circuito integrado**.
- [x] **v0.4: Era 3, Memória**, com o **Tape-out** saindo do Processador. Rubylith na mesa de luz: a hierarquia de memória, os "3 Cs" e o tempo médio de acesso. **Fecha o Ato I.**
- [x] **v0.5: Era 4, Computador**, com o **Primeiro boot** saindo da Memória. A placa de circuito, a primeira era escura: multiprogramação, a Lei de Wirth e o escalonador. **Abre o Ato II.** E o modo de teste novo.
- [x] **v0.6: Era 5, Rede local**, com a **Conexão** saindo do Computador. A planta baixa em cianotipia: a fila M/M/1, o joelho perto de 100%, hub × switch e a internet.
- [x] **v0.7: Era 6, Datacenter**, com o **Online** saindo da Rede local. A sala escura com os LEDs: a Lei de Amdahl, os limites de energia, PUE e rede, e o SLA.
- [x] **v0.8: Era 7, IA**, com o **Deploy** saindo do Datacenter. O papel milimetrado de laboratório: a lei de escala do Chinchilla, o limite de computação e a pena que desenha o treino. **Fecha o Ato II.**
- [x] **v0.9: Era 8, Cidade**, com o **Treino concluído** saindo da IA. O mapa da cidade: o pico das 19 h, as baterias e a latência da última milha. Abre o Ato III.
- [x] **v0.10: Era 9, Continente**, com a **Cidade conectada** saindo da Cidade. O atlas: a luz a 5 µs por km, as regiões da nuvem e o preço da consistência.
- [x] **v0.11: Era 10, Planeta**, com o **Cabo submarino** saindo do Continente. A Terra à noite: a escala de Kardashev e o calor que não tem para onde ir. **Fecha o Ato III.**
- [x] **v0.12: Era 11, Órbita**, com a saída do Planeta. A equação do foguete, os estágios e a radiação que inverte bits. **A última era da rota.**
- [x] **v1.0: os outros mundos.** A Partida, a Lua, Marte, Europa e Mercúrio, as colônias, as patentes e o Laboratório, com o **No-break**, que aumenta o limite offline. **A rota está completa.**
- [ ] Depois: app desktop de janelinha (Tauri), inglês, som e eventos.

## Feito com

[Svelte 5](https://svelte.dev), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev), [break_infinity.js](https://github.com/Patashu/break_infinity.js) (números enormes), [Vitest](https://vitest.dev) e [Playwright](https://playwright.dev). Fontes [Fraunces](https://fonts.google.com/specimen/Fraunces), [Martian Mono](https://fonts.google.com/specimen/Martian+Mono) e [Caveat](https://fonts.google.com/specimen/Caveat) (SIL Open Font License), servidas pelo próprio site via [Fontsource](https://fontsource.org).

## Licença

[MIT](LICENSE)
