// Every text the player sees, in Brazilian Portuguese. Code and comments stay
// in English; an English file will be added later with the same shape
// (see i18n/index.ts).
//
// Texts that depend on numbers are small functions that receive values that
// are already formatted (e.g. "1,6 Hz"), so formatting stays in core/format.ts.

export const ptBR = {
  game: {
    title: 'Idle Pipeline',
    eraLabel: (n: number) => `ERA ${n}`,
  },

  /** Each era's currency, as the HUD and the market say it. */
  currency: {
    instructions: {
      perSecond: (rate: string) => `instruções · ${rate} por segundo`,
      toSpend: (amount: string) => `${amount} instruções pra gastar`,
      cost: (cost: string) => `${cost} instruções`,
      produced: 'instruções executadas',
    },
    silicon: {
      perSecond: (rate: string) => `silício · ${rate} por segundo`,
      toSpend: (amount: string) => `${amount} de silício pra gastar`,
      cost: (cost: string) => `${cost} de silício`,
      produced: 'silício produzido',
    },
    transistors: {
      perSecond: (rate: string) => `transistores · ${rate} por segundo`,
      toSpend: (amount: string) => `${amount} transistores pra gastar`,
      cost: (cost: string) => `${cost} transistores`,
      produced: 'transistores gravados',
    },
    bytes: {
      perSecond: (rate: string) => `dados · ${rate} por segundo`,
      toSpend: (amount: string) => `${amount} de dados pra gastar`,
      cost: (cost: string) => `${cost} de dados`,
      produced: 'dados entregues',
    },
    commands: {
      perSecond: (rate: string) => `comandos · ${rate} por segundo`,
      toSpend: (amount: string) => `${amount} comandos pra gastar`,
      cost: (cost: string) => `${cost} comandos`,
      produced: 'comandos executados',
    },
  },

  /** Era 0: raw materials, a production line drawn in charcoal. */
  materia: {
    eraName: 'Matéria-prima',
    ariaLabel:
      'A linha de produção desenhada a carvão: extração, forno a arco, purificação, cristal e fatiamento, ligados por uma esteira',
    stations: {
      extracao: 'EXTRAÇÃO',
      forno: 'FORNO A ARCO',
      purificacao: 'PURIFICAÇÃO',
      cristal: 'CRISTAL',
      fatiamento: 'FATIAMENTO',
    },
    short: { extracao: 'EXT', forno: 'FOR', purificacao: 'PUR', cristal: 'CRI', fatiamento: 'FAT' },
    level: (n: number) => `nv. ${n}`,
    rate: (rate: string) => `${rate}/s`,
    bottleneck: '← gargalo',
    /** What leaves each station, written under the conveyor. */
    output: {
      extracao: 'areia',
      forno: 'silício bruto',
      purificacao: 'polissilício',
      cristal: 'lingote',
      fatiamento: 'wafers',
    },
    note: 'a linha anda no ritmo da etapa mais lenta',
    conveyor: 'esteira',
    lens: (mm: number, purity: string) => `Ø ${mm} mm · ${purity}`,
    lensSize: (mm: number) => `Ø ${mm} mm`,
    hint: ['tu és a pá:', 'cava a areia ↓'],
    clickAria: (gain: string) => `Cavar areia: +${gain} de silício`,
  },

  /** Era 1: the transistor, printed with UV light in the yellow room. */
  transistor: {
    eraName: 'Transistor',
    ariaLabel:
      'A sala amarela: a lâmpada UV acende sobre a máscara com o circuito, a lente reduz a imagem e o wafer recebe as cópias. Ao lado, o wafer visto de cima, com os chips que funcionam e os que saíram com defeito',
    lamp: 'LÂMPADA UV',
    mask: 'MÁSCARA',
    lens: 'LENTE',
    wafer: 'WAFER',
    room: 'SALA LIMPA',
    masks: 'MÁSCARAS',
    maskInUse: 'MÁSCARA EM USO',
    exposures: (rate: string) => `${rate} exposições/s`,
    feature: (um: string) => `${um} µm`,
    process: (um: string, year: number) => `${um} µm (${year})`,
    roomClass: (cls: string) => `classe ${cls}`,
    /** The circuits a mask can carry. */
    circuit: {
      transistor: 'Transistor',
      not: 'Porta NOT',
      nand: 'Porta NAND',
      xor: 'Porta XOR',
      meioSomador: 'Meio somador',
      flipFlop: 'Flip-flop',
      somador: 'Somador completo',
      somador4: 'Somador de 4 bits',
      ula4: 'ULA de 4 bits',
    },
    /** The same, short, for the mask drawer. */
    short: {
      transistor: 'TRANSISTOR',
      not: 'NOT',
      nand: 'NAND',
      xor: 'XOR',
      meioSomador: 'MEIO SOMA',
      flipFlop: 'FLIP-FLOP',
      somador: 'SOMADOR',
      somador4: 'SOMA 4 BITS',
      ula4: 'ULA 4 BITS',
    },
    /** How each circuit is made: everything out of NAND gates. */
    madeOf: {
      transistor: 'um interruptor de silício',
      not: 'dois transistores',
      nand: 'quatro transistores',
      xor: '= 4 NANDs',
      meioSomador: '= XOR + AND = 5 NANDs',
      flipFlop: '= 6 NANDs: guarda 1 bit',
      somador: '= 9 NANDs (2 meios + OR)',
      somador4: '= 4 somadores em fila',
      ula4: '= ~75 portas, como a 74181',
    },
    transistors: (n: string) => (n === '1' ? '1 transistor' : `${n} transistores`),
    yield: (pct: string) => `rende ${pct}`,
    inUse: 'em uso',
    waferCaption: (pct: string) => `o wafer visto de cima · ${pct} dos chips funcionam`,
    defects: (n: string) => `1 defeito a cada ${n} transistores`,
    note: 'um circuito só funciona se todos os transistores saírem bons',
    hint: ['← tu és o interruptor:', 'acende a luz UV'],
    clickAria: (gain: string) => `Acender a luz UV: +${gain} ${gain === '1' ? 'transistor' : 'transistores'}`,
  },

  /** Era 3: the memory hierarchy, cut in rubylith on the light table. */
  memoria: {
    teaser: {
      effect: 'a memória é rápida, mas esquece tudo quando desliga…',
      title: 'Em breve: Computador',
      body: 'A hierarquia esconde a RAM: a CPU quase não espera mais. Mas ao desligar, tudo o que estava na memória se perde, e os programas grandes não cabem nela. Falta um lugar para guardar os dados e um jeito de ligar a máquina e carregar os programas: o primeiro boot.',
      previewCaption: 'liga, carrega, roda',
    },
    eraName: 'Memória',
    ariaLabel:
      'A mesa de luz: a tua CPU embaixo do filme, e a hierarquia de memória recortada em rubylith, do cache L1, pequeno e perto, até a RAM, grande e longe. Embaixo, o tempo médio de acesso dividido por nível',
    cpu: 'a tua CPU, embaixo',
    cpuSpecs: (hz: string, bits: number) => `${hz} · ${bits} bits`,
    level: { l1: 'L1', l2: 'L2', l3: 'L3', ram: 'RAM' },
    cycles: (n: string) => (n === '1' ? '1 ciclo' : `${n} ciclos`),
    misses: (pct: string) => `erra ${pct}`,
    cut: '↑ cortar aqui',
    average: (cycles: string) => `tempo médio de acesso: ${cycles}`,
    bottleneck: '↑ onde vai o tempo',
    threeCs: (capacity: string, conflict: string, compulsory: string) =>
      `erros do L1: capacidade ${capacity} · conflito ${conflict} · frios ${compulsory}`,
    lens: (ways: number) => (ways === 1 ? 'o L1 de perto: 1 via' : `o L1 de perto: ${ways} vias`),
    clock: (hz: string) => `clock da memória: ${hz}`,
    channels: (n: number) => (n === 1 ? '1 canal' : `${n} canais`),
    note: 'pequeno e rápido perto, grande e lento longe',
    hint: ['tu és o barramento:', '↑ leva cada palavra até a CPU'],
    clickAria: (gain: string) => `Levar uma palavra da RAM até a CPU: +${gain}`,
  },

  /** Era 4: the computer, on its circuit board, running many programs at once. */
  computador: {
    eraName: 'Computador',
    ariaLabel:
      'A placa de circuito: a tua CPU no soquete, os pentes de RAM, o disco e a placa de vídeo, ligados por trilhas de cobre. À direita, o terminal com os programas na memória, cada um rodando ou esperando o disco, e a utilização da CPU',
    cpu: 'CPU',
    cpuSpecs: (hz: string, cycles: string) => `${hz} · memória em ${cycles}`,
    ram: (size: string) => `RAM · ${size}`,
    fit: (n: number) => (n === 1 ? 'cabe 1 programa' : `cabem ${n} programas`),
    fitShort: (n: number) => (n === 1 ? 'cabe 1' : `cabem ${n}`),
    video: 'VÍDEO',
    disks: ['FITA', 'DISQUETE', 'HD', 'SSD'],
    diskNames: ['fita', 'disquete', 'HD', 'SSD'],
    wait: (pct: string) => `cada programa espera o disco ${pct} do tempo`,
    os: ['lote', 'multiprogramação', 'tempo compartilhado', 'memória virtual'],
    osLine: (name: string, n: number) => (n === 1 ? `sistema: ${name} (1 programa)` : `sistema: ${name} (até ${n})`),
    osShort: (name: string, n: number) => `${name} (até ${n})`,
    program: 'PROGRAMA',
    state: 'ESTADO',
    running: '● rodando',
    waiting: '◌ disco',
    ready: '· pronto',
    utilization: (p: string, n: number, pct: string) => `utilização da CPU = 1 − ${p}^${n} = ${pct}`,
    /** The programs, in the order they are installed; then new versions of them. */
    programs: ['calculadora', 'editor de texto', 'planilha', 'banco de dados', 'jogo', 'compilador'],
    version: (name: string, version: number) => `${name} ${version}.0`,
    note: 'enquanto um programa espera o disco, outro usa a CPU',
    // The end of Era 4 in v0.5: Era 5 (Rede local) is not built yet.
    teaser: {
      effect: 'cada computador é uma ilha…',
      title: 'Em breve: Rede local',
      body: 'A CPU fica ocupada quase o tempo todo, e o compilador transforma texto em programas. Mas o computador sozinho não fala com ninguém: para levar um arquivo até a máquina do lado, só gravando num disquete e indo a pé até lá. Os programadores chamavam isso de "sneakernet", a rede de tênis. Falta ligar os computadores uns nos outros: uma rede local.',
      previewCaption: 'liga um no outro',
      previewAria: 'Dois computadores, um disquete levado à mão de um para o outro e o cabo que ainda falta entre eles',
    },
    hint: ['tu és o usuário:', 'digita um comando ↑'],
    clickAria: (gain: string) => `Digitar um comando: +${gain} ${gain === '1' ? 'comando' : 'comandos'}`,
  },

  hud: {
    gain: (amount: string) => `+${amount}`,
    miniWindow: 'Modo janelinha',
    settings: 'Ajustes',
  },

  manual: {
    hint: ['tu é o clock:', 'clique no cristal →'],
    clickAria: (gain: string) => `Bater o clock: +${gain} ${gain === '1' ? 'instrução' : 'instruções'}`,
  },

  chip: {
    ariaLabel:
      'O processador desenhado a lápis: clock, controle, pipeline, registradores e ULA, ligado à memória pelo barramento',
    clock: 'CLOCK',
    control: 'CONTROLE',
    pipeline: 'PIPELINE',
    registers: 'REGISTRADORES',
    alu: 'ULA',
    memory: '← memória',
    stages: ['IF', 'ID', 'EX', 'MEM', 'WB'],
    bits: (n: number) => `${n} bits`,
  },

  market: {
    title: 'Mercado',
    open: 'Abrir o mercado',
    close: 'Fechar o mercado',
    max: 'máx.',
    complete: 'completo',
    locked: 'bloq.',
    stamp: 'OK!',
    /** `cost` already carries its unit ("15 instruções", "2,5 kg de silício"). */
    buyAria: (name: string, cost: string) => `Comprar ${name} por ${cost}`,
    // The visible button text ("máx.", "bloq.") starts the accessible name, so
    // voice control ("clicar em máx.") works.
    maxAria: (name: string) => `máx.: ${name} já está no máximo`,
    lockedAria: (name: string, requirement: string) => `bloq.: ${name}, ${requirement}`,
    badgeAria: (n: number) => (n === 1 ? 'dá pra comprar 1 peça' : `dá pra comprar ${n} peças`),
    level: (level: number, max: number) => `nível ${level} de ${max}`,
  },

  upgrades: {
    'materia.esteira': {
      name: 'Esteira',
      effect: 'a linha anda sozinha',
    },
    'materia.extracao': {
      name: 'Extração',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'materia.forno': {
      name: 'Forno a arco',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'materia.purificacao': {
      name: 'Purificação',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'materia.cristal': {
      name: 'Puxador de cristal',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'materia.fatiamento': {
      name: 'Serra de fio',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'materia.pureza': {
      name: 'Pureza',
      effect: (from: number, to: number) => `${from} → ${to} noves, purif. −18%`,
    },
    'materia.diametro': {
      name: 'Diâmetro do wafer',
      effect: (from: number, to: number) => `${from} → ${to} mm`,
      requirement: (level: number) => `precisa do cristal nv. ${level}`,
    },
    'transistor.obturador': {
      name: 'Obturador automático',
      effect: 'a luz pisca sozinha',
    },
    'transistor.lampada': {
      name: 'Lâmpada UV',
      effect: (from: string, to: string) => `${from}/s → ${to}/s`,
    },
    'transistor.mascara': {
      name: 'Máscara',
      effect: (circuit: string, transistors: string) => `→ ${circuit} (${transistors})`,
      notYet: (circuit: string) => `→ ${circuit}: limpa a sala antes`,
    },
    'transistor.sala': {
      name: 'Sala limpa',
      effect: (from: string, to: string) => `classe ${from} → ${to}`,
    },
    'transistor.lente': {
      name: 'Lente',
      effect: (from: string, to: string, year: number) => `${from} → ${to} µm (${year})`,
    },
    'memoria.controlador': {
      name: 'Controlador de memória',
      effect: 'a CPU busca os dados sozinha',
    },
    'memoria.clock': {
      name: 'Clock da memória',
      effect: (from: string, to: string) => `${from} → ${to}`,
    },
    'memoria.l1': {
      name: 'Cache L1',
      build: (to: string, average: string) => `novo, ${to}: médio ${average}`,
      effect: (step: string, average: string) => `${step}, médio ${average}`,
    },
    'memoria.l2': {
      name: 'Cache L2',
      build: (to: string, average: string) => `novo, ${to}: médio ${average}`,
      effect: (step: string, average: string) => `${step}, médio ${average}`,
    },
    'memoria.l3': {
      name: 'Cache L3',
      build: (to: string, average: string) => `novo, ${to}: médio ${average}`,
      effect: (step: string, average: string) => `${step}, médio ${average}`,
    },
    'memoria.vias': {
      name: 'Associatividade',
      effect: (from: number, to: number, average: string) => `${from} → ${to} vias, médio ${average}`,
    },
    'memoria.prefetcher': {
      name: 'Prefetcher',
      effect: (to: string, average: string) => `${to}, médio ${average}`,
      levels: ['desligado', '1 bloco à frente', '2 blocos à frente', 'aprende o padrão'],
    },
    'memoria.canais': {
      name: 'Canais',
      effect: (from: number, to: number) => `${from} → ${to} pedidos juntos`,
    },
    'computador.monitor': {
      name: 'Monitor de lote',
      effect: 'roda os comandos sozinho',
    },
    'computador.programas': {
      name: 'Programas',
      effect: (program: string, fit: string) => `${program}, ${fit}`,
    },
    'computador.ram': {
      name: 'Pentes de RAM',
      effect: (from: string, to: string, fit: string) => `${from} → ${to}, ${fit}`,
    },
    'computador.so': {
      name: 'Sistema operacional',
      effect: (name: string, n: number) => `${name}: até ${n}`,
    },
    'computador.disco': {
      name: 'Armazenamento',
      effect: (from: string, to: string, pct: string) => `${from} → ${to} (${pct})`,
    },
    'computador.video': {
      name: 'Placa de vídeo',
      effect: 'velocidade ×1,5',
    },
    'cpu.oscillator': {
      name: 'Oscilador de cristal',
      effect: (hz: string) => `clock automático: ${hz}`,
    },
    'cpu.clock': {
      name: 'Clock',
      effect: (from: string, to: string) => `${from} → ${to}`,
      requirement: 'precisa do oscilador',
    },
    'cpu.registers': {
      name: 'Registradores',
      effect: (from: number, to: number) => `${from} → ${to} registradores`,
    },
    'cpu.width': {
      name: 'Largura de dados',
      effect: (from: number, to: number) => `${from} → ${to} bits (×2)`,
    },
    'cpu.pipeline': {
      name: 'Pipeline',
      effect: (stage: string) => `nova etapa: ${stage}`,
    },
    'cpu.predictor': {
      name: 'Previsor de desvio',
      effect: (multiplier: string) => `desvios: IPC ×${multiplier}`,
      requirement: 'precisa de 5 etapas',
    },
    'cpu.superscalar': {
      name: 'Superescalar',
      effect: (perCycle: number) => `${perCycle} instruções por ciclo`,
      requirement: 'precisa do previsor',
    },
  },

  teaser: {
    name: '?',
    effect: 'a CPU passa cada vez mais tempo esperando a memória…',
    soon: 'em breve',
    aria: 'Peça desconhecida: em breve',
    eraDone: (n: number) => `Era ${n} completa`,
    allBought: 'Todas as peças compradas',
    comingSoonTitle: 'Em breve: Cache',
    comingSoonBody:
      'Teu processador ficou tão rápido que passa a maior parte do tempo esperando a memória. A próxima peça é uma memória pequena e rápida, bem do lado da CPU: o cache.',
    continue: 'Continuar',
  },

  settings: {
    title: 'Ajustes',
    back: 'Voltar',
    saved: (when: string) => `salvo automaticamente · ${when}`,
    justNow: 'agora há pouco',
    reduceMotionHint: 'deixa o desenho parado',
    exportTitle: 'Exportar',
    importTitle: 'Importar',
    importDone: 'Save carregado!',
    dangerTitle: 'Zona de perigo',
    version: (v: string) => `Idle Pipeline v${v}`,
    source: 'código no GitHub',
    close: 'Fechar os ajustes',
    reduceMotion: 'Reduzir animações',
    datasheet: 'Ver o datasheet',
    export: 'Exportar save',
    exportHint: 'Copie este texto e guarde num lugar seguro.',
    copy: 'Copiar',
    copied: 'Copiado!',
    import: 'Importar save',
    importHint: 'Cole aqui um save exportado.',
    importAction: 'Carregar',
    importError: 'Esse texto não é um save válido.',
    importNewer: 'Esse save é de uma versão mais nova do jogo.',
    reset: 'Apagar o progresso',
    resetConfirm: 'Tem certeza? Isso apaga tudo e começa do zero.',
    resetYes: 'Apagar tudo',
    resetNo: 'Cancelar',
  },

  /** Moving on to the next era. */
  transition: {
    ready: 'pronto!',
    readyAria: (name: string) => `${name}: pronto para seguir`,
    open: (name: string) => `Ver o ${name}`,
    later: 'Ainda não',
    piece: 'O que tu levas',
    notebook: 'caderno de campo',
    previewAria: (mm: number) => `O wafer, com ${mm} mm de diâmetro`,
    bonus: (multiplier: string) => `bônus no Processador: produção ×${multiplier}`,
    materia: {
      name: 'Primeiro wafer',
      effect: 'o wafer está perfeito, mas liso',
      title: 'Primeiro wafer',
      body: 'O silício está puro e o wafer está cortado e polido como um espelho. Mas um wafer liso não computa nada: é hora de desenhar o que vai ser gravado nele.',
      wafer: (mm: number) => `wafer de ${mm} mm`,
      purity: (pct: string, nines: number) => `${pct} de pureza (${nines} noves)`,
      inFab: (defects: string, copies: string) => `na sala amarela: defeitos ×${defects}, cópias ×${copies}`,
      minimum: 'na sala amarela: o wafer mínimo, sem bônus',
      later: 'Ficar mais um pouco vale a pena: cada nove a mais deixa menos defeitos na sala amarela, e um wafer maior grava mais cópias.',
      confirm: 'Seguir para o Transistor',
    },
    transistor: {
      name: 'Circuito integrado',
      effect: 'a ULA funciona; falta quem coordene',
      body: 'A ULA de 4 bits sai inteira em boa parte dos chips. Mas milhares de portas soltas não fazem nada sozinhas: precisam de um relógio que marque o passo e de um controle que diga o que fazer. É hora de juntar tudo num chip só: um processador.',
      process: (um: string, year: number) => `processo de ${um} µm (${year})`,
      alu: (pct: string) => `ULA de 4 bits: ${pct} dos chips funcionam`,
      later: 'Ficar mais um pouco vale a pena: cada lente além de 3 µm vira ×1,25 de produção no Processador.',
      confirm: 'Seguir para o Processador',
      cover: 'sala amarela',
      previewAria: (um: string) => `O chip da ULA, num processo de ${um} µm`,
    },
    cpu: {
      name: 'Tape-out',
      effect: 'o projeto vai para a fábrica',
      body: 'Teu processador ficou tão rápido que passa a maior parte do tempo esperando a memória. O desenho está pronto: é hora do tape-out, quando o projeto vai para a fábrica. Daqui em diante, o trabalho é outro: construir, em volta da CPU, uma memória que acompanhe ela.',
      processor: (hz: string, ipc: string, bits: number) => `processador de ${hz}, IPC ${ipc}, ${bits} bits`,
      extra: (n: number) =>
        n === 0 ? 'no limite do memory wall' : n === 1 ? '1 nível de clock depois do memory wall' : `${n} níveis de clock depois do memory wall`,
      bonus: (bytes: number, multiplier: string) => `na Era 3: palavra de ${bytes} bytes, produção ×${multiplier}`,
      later: 'Ficar mais um pouco vale a pena: cada nível de clock depois do memory wall vira ×1,25 de produção na Era 3.',
      confirm: 'Seguir para a Memória',
      eraName: 'Processador',
      cover: 'papel milimetrado',
    },
    memoria: {
      name: 'Primeiro boot',
      effect: 'a memória acompanha a CPU; falta ligar a máquina',
      body: 'A hierarquia esconde a RAM: a CPU quase não espera mais. Mas tudo o que está na memória some quando a energia acaba, e os programas grandes não cabem nela. É hora de montar o computador: a CPU e a memória numa placa, com um disco que guarda os dados, e ligar a máquina pela primeira vez.',
      average: (cycles: string) => `tempo médio de acesso de ${cycles}`,
      hierarchy: (l1: string, l2: string, l3: string) => `L1 de ${l1}, L2 de ${l2}, L3 de ${l3}`,
      bonus: (multiplier: string) => `no Computador: velocidade ×${multiplier}`,
      later: 'Ficar mais um pouco vale a pena: quanto menor o tempo médio, mais rápido o Computador. Com 1 ciclo, a velocidade fica ×2,25.',
      confirm: 'Seguir para o Computador',
      cover: 'mesa de luz',
      previewCaption: (cycles: string) => `memória · ${cycles}`,
    },
  },

  datasheet: {
    title: 'Datasheet',
    intro: 'A conta que o jogo faz, com os valores de agora.',
    formula: 'IPS = frequência × IPC × eficiência da memória × multiplicador',
    efficiencyFormula: 'eficiência = 1 / (1 + acessos × ciclos de espera)',
    waitFormula: 'ciclos de espera = latência × frequência',
    noClock: 'sem clock automático: tu é o clock',
    frequency: 'frequência',
    ipc: 'IPC',
    accesses: 'acessos à memória por instrução',
    latency: 'latência da memória',
    waitCycles: 'ciclos de espera por acesso',
    efficiency: 'eficiência da memória',
    width: 'multiplicador (largura de dados)',
    wafer: 'bônus do wafer (Era 0)',
    process: 'bônus do processo (Era 1)',
    ips: 'instruções por segundo',
    materia: {
      intro: 'A conta que a linha faz, com os valores de agora.',
      formula: 'produção = estação mais lenta × aproveitamento',
      yieldFormula: 'aproveitamento = (1 − sucata) × borda aproveitada',
      purityNote: 'cada nove de pureza: menos sucata, purificação 18% mais lenta',
      bottleneck: '← gargalo',
      purity: 'pureza',
      scrap: 'sucata',
      edge: 'borda aproveitada',
      yield: 'aproveitamento',
      production: 'silício por segundo',
      noLine: 'a linha ainda não anda: tu és a pá',
    },
    transistor: {
      intro: 'A conta que a sala amarela faz, com os valores de agora.',
      formula: 'produção = exposições/s × cópias × transistores do circuito × rendimento',
      yieldFormula: 'rendimento = e^(−defeitos por transistor × transistores)',
      maskNote: 'o stepper usa a máscara que mais rende',
      exposures: 'exposições por segundo',
      process: 'processo (lente)',
      copies: 'cópias por exposição',
      room: 'sala limpa',
      defects: 'defeitos por transistor',
      defectsValue: (n: string) => `1 em ${n}`,
      mask: 'máscara em uso',
      yield: 'rendimento',
      production: 'transistores por segundo',
      noLight: 'a luz ainda não pisca sozinha: tu és o interruptor',
    },
    computador: {
      intro: 'A conta que o computador faz, com os valores de agora.',
      formula: 'produção = velocidade × valor dos programas × utilização',
      utilizationFormula: 'utilização = 1 − pⁿ (p: espera do disco; n: programas na memória)',
      note: 'n = o que cabe na RAM, até o que o sistema permite',
      speed: 'velocidade (comandos por segundo)',
      disk: 'armazenamento',
      wait: 'espera do disco (p)',
      os: 'sistema operacional',
      ram: 'RAM',
      program: 'tamanho de um programa',
      inMemory: 'programas na memória (n)',
      value: 'valor dos programas',
      bootBonus: 'bônus da memória (Era 3)',
      utilization: 'utilização da CPU',
      production: 'comandos por segundo',
      noMonitor: 'os comandos ainda não rodam sozinhos: tu és o usuário',
    },
    memoria: {
      intro: 'A conta que a hierarquia de memória faz, com os valores de agora.',
      formula: 'produção = canais × bytes por palavra × clock ÷ tempo médio',
      averageFormula: 'tempo médio = L1 + erros × (L2 + erros × (L3 + erros × RAM))',
      ramNote: 'a RAM não acompanha o clock: a latência dela em ciclos cresce com ele',
      clock: 'clock da memória',
      cache: (level: string) => `cache ${level}`,
      cacheValue: (size: string, cycles: string, misses: string) => `${size} · ${cycles} · erra ${misses}`,
      none: '—',
      ram: 'RAM',
      threeCs: 'erros do L1 (capacidade · conflito · frios)',
      ways: 'associatividade',
      channels: 'canais',
      word: 'bytes por palavra',
      cpuBonus: 'bônus do processador (Era 2)',
      average: 'tempo médio de acesso',
      production: 'dados por segundo',
      noController: 'a CPU ainda não busca sozinha: tu és o barramento',
    },
  },

  offline: {
    title: 'Relatório de execução',
    away: 'tempo fora',
    capped: (cap: string) => `(a produção offline vai até ${cap})`,
    continue: 'Continuar',
  },

  mini: {
    nextPiece: 'Próxima peça:',
    back: 'Abrir o jogo',
    market: 'Mercado',
    ready: 'dá pra comprar!',
    allDone: 'todas as peças compradas',
    progressAria: (name: string, percent: string) => `Próxima peça: ${name}, ${percent} do custo`,
  },
};

export type Messages = typeof ptBR;
