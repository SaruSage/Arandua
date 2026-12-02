/**
 * exemplos.js — Catálogo e motor de injeção de circuitos de exemplo de portas lógicas,
 * construções industriais (transistores), didáticas (chaves) e circuitos de soma (somadores).
 * Todos os esquemas utilizam espaçamento amplo e roteamento limpo com trilhas dedicadas
 * para evitar cabos alinhados ou sobrepostos.
 */

import { adicionarComponente } from './circuito.js';
import { registrar } from './historico.js';
import { CORES_FIO } from './fios.js';
import { CATALOGO } from './catalogo.js';
import { posicaoPino } from './simbolos.js';
import { rotearFios } from './roteamento.js';
import { esquemaIndustrial, rotaEntradaOrtogonal, rotaSaidaOrtogonal } from './montagem.js';

export const CATEGORIAS_EXEMPLOS = [
  { id: 'comuns', rotulo: 'Circuitos Comuns', icone: '🔌' },
  { id: 'flipflops', rotulo: 'Flip-Flops', icone: '🔁' },
  { id: 'somas', rotulo: 'Somas de Portas Lógicas', icone: '➕' },
  { id: 'industrial', rotulo: 'Construção Industrial (BJT)', icone: '🏭' },
  { id: 'didatica', rotulo: 'Demonstração Didática (Chaves)', icone: '💡' },
  { id: 'basica', rotulo: 'Aplicações Básicas', icone: '⚡' },
];

/**
 * Gera o exemplo industrial (AND ou OR) com o esquema de transistores desenhado pelo
 * usuário, ligado a duas chaves com resistores de pull-down e a um LED de saída.
 * Todas as dobras são calculadas a partir da posição real dos pinos (rotas ortogonais).
 */
function exemploIndustrialPorta(tipo) {
  const ehAnd = tipo === 'AND';
  const dim = (t) => CATALOGO[t].dimensoes;
  const peca = (ref, t, cx, cy, extra = {}) => ({
    ref,
    tipo: t,
    x: cx - dim(t).w / 2,
    y: cy - dim(t).h / 2,
    ...extra,
  });
  const pino = (t, cx, cy, rotacao, id) =>
    posicaoPino({ tipo: t, x: cx - dim(t).w / 2, y: cy - dim(t).h / 2, rotacao }, id);

  // Entrada e pull-downs (mesma geometria dos demais exemplos)
  const bat = { cx: 100, cy: 255 };
  const swA = { cx: 264, cy: 137 };
  const swB = { cx: 264, cy: 297 };
  const rPullA = { cx: 320, cy: 195 };
  const rPullB = { cx: 320, cy: 355 };
  const rLed = { cx: 872, cy: 215 };
  const led = { cx: 960, cy: 215 };
  const terra = { cx: 404, cy: 420 };

  const esq = esquemaIndustrial(tipo, 550, 186);
  const nomePeca = (ref) => `${tipo} - ${ref}`;

  const swA2 = pino('CHAVE', swA.cx, swA.cy, 0, 'p2');
  const swB2 = pino('CHAVE', swB.cx, swB.cy, 0, 'p2');
  const ledA = pino('RESISTOR', rLed.cx, rLed.cy, 0, 'p1');
  const entA = esq.pino(...esq.entradas.a);
  const entB = esq.pino(...esq.entradas.b);
  const sai = esq.pino(...esq.saida);
  const v1B = esq.pino('V1', 'p2');

  const componentes = [
    { ref: 'bat', tipo: 'BATERIA', x: bat.cx - 20, y: bat.cy - 15, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
    peca('swA', 'CHAVE', swA.cx, swA.cy, { propriedades: { fechada: false }, nomeCustom: 'Entrada A' }),
    peca('rPullA', 'RESISTOR', rPullA.cx, rPullA.cy, { propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' }),
    peca('swB', 'CHAVE', swB.cx, swB.cy, { propriedades: { fechada: false }, nomeCustom: 'Entrada B' }),
    peca('rPullB', 'RESISTOR', rPullB.cx, rPullB.cy, { propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' }),
    ...esq.pecas.map((p) => ({
      ref: p.ref,
      tipo: p.tipo,
      x: p.x,
      y: p.y,
      rotacao: p.rotacao,
      ...(p.propriedades ? { propriedades: p.propriedades } : {}),
      nomeCustom: nomePeca(p.ref),
    })),
    peca('rLed', 'RESISTOR', rLed.cx, rLed.cy, { propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' }),
    peca('led', 'LED', led.cx, led.cy, { propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' }),
    peca('terra', 'NO', terra.cx, terra.cy, { nomeCustom: 'GND' }),
  ];

  const ligacoes = [
    // Alimentação das chaves
    ['bat.p1', 'swA.p1', '#FF3B30', [{ x: bat.cx, y: swA.cy }]],
    ['swA.p1', 'swB.p1', '#FF3B30'],
    // Entrada A: pull-down desce primeiro e o sinal segue reto até o nó InA
    ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: swA2.x, y: rPullA.cy }]],
    ['swA.p2', `${esq.entradas.a[0]}.${esq.entradas.a[1]}`, '#007AFF', rotaEntradaOrtogonal(swA2, entA)],
    // Entrada B
    ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: swB2.x, y: rPullB.cy }]],
    ['swB.p2', `${esq.entradas.b[0]}.${esq.entradas.b[1]}`, '#00C7BE', rotaEntradaOrtogonal(swB2, entB)],
    // Esquema industrial do usuário
    ...esq.fios,
    // Saída: nó OutY → resistor → LED
    [`${esq.saida[0]}.${esq.saida[1]}`, 'rLed.p1', '#34C759', rotaSaidaOrtogonal(sai, ledA)],
    ['rLed.p2', 'led.p1', '#34C759'],
    // Terra comum num nó, com uma direção de entrada para cada fio
    ['rPullA.p2', 'rPullB.p2', '#111827'],
    ['rPullB.p2', 'terra.p', '#111827'],
    ['terra.p', 'bat.p2', '#111827', [{ x: bat.cx, y: terra.cy }]],
    ['led.p2', 'terra.p', '#111827', [{ x: led.cx + 20, y: terra.cy + 40 }, { x: terra.cx, y: terra.cy + 40 }]],
    ['V1.p2', 'terra.p', '#111827', [{ x: v1B.x + 36, y: v1B.y }, { x: v1B.x + 36, y: terra.cy }]],
  ];

  return {
    id: ehAnd ? 'and-industrial' : 'or-industrial',
    categoria: 'industrial',
    titulo: ehAnd ? 'AND Industrial (Rede RTL)' : 'OR Industrial (Rede RTL)',
    badge: 'Lógica RTL / Transistor',
    descricao: ehAnd
      ? 'Rede RTL em duas etapas (NAND seguida de inversor), com resistores de base e pull-up para recuperar o nível lógico. O LED acende somente quando as duas entradas estão em 1.'
      : 'Rede RTL em duas etapas (NOR seguida de inversor), com resistores de base e pull-up para recuperar o nível lógico. O LED acende quando qualquer entrada está em 1.',
    componentes,
    ligacoes,
  };
}

/* ================= EXEMPLOS COM FLIP-FLOPS ================= */

/**
 * Exemplo de um único flip-flop: chaves de dados e de clock à esquerda,
 * LEDs de Q (verde) e /Q (vermelho) à direita. Feche a chave CLK para gerar uma
 * borda de subida (0→1); abri-la gera a borda de descida.
 */
function exemploFlipFlopSimples({ id, tipoFF, titulo, badge, descricao, tabela, entradas }) {
  const componentes = [
    { ref: 'bat', tipo: 'BATERIA', x: 80, y: 260, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
    { ref: 'ff', tipo: tipoFF, x: 528, y: 218, nomeCustom: titulo.split(' (')[0] },
    { ref: 'clk', tipo: 'CHAVE', x: 280, y: 243, propriedades: { fechada: false }, nomeCustom: 'CLK' },
    { ref: 'rQ', tipo: 'RESISTOR', x: 690, y: 170, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
    { ref: 'ledQ', tipo: 'LED', x: 820, y: 170, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Q' },
    { ref: 'rQn', tipo: 'RESISTOR', x: 690, y: 330, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
    { ref: 'ledQn', tipo: 'LED', x: 820, y: 330, propriedades: { cor: '#FF3B30' }, nomeCustom: 'Saída /Q' },
  ];
  const ligacoes = [
    ['bat.p1', 'clk.p1', '#FF3B30'],
    ['clk.p2', 'ff.clk', '#007AFF'],
    ['ff.q', 'rQ.p1', '#34C759'],
    ['rQ.p2', 'ledQ.p1', '#34C759'],
    ['ff.qn', 'rQn.p1', '#FF3B30'],
    ['rQn.p2', 'ledQn.p1', '#FF3B30'],
    ['ledQ.p2', 'ledQn.p2', '#111827'],
    ['ledQn.p2', 'bat.p2', '#111827'],
  ];

  entradas.forEach((entrada, indice) => {
    const ref = `in${indice + 1}`;
    componentes.push({
      ref,
      tipo: 'CHAVE',
      x: 280,
      y: indice === 0 ? 143 : 343,
      propriedades: { fechada: false },
      nomeCustom: entrada.nome,
    });
    ligacoes.push(['bat.p1', `${ref}.p1`, '#FF3B30']);
    ligacoes.push([`${ref}.p2`, `ff.${entrada.pino}`, '#00C7BE']);
  });

  return { id, categoria: 'flipflops', titulo, badge, descricao, tabela, componentes, ligacoes };
}

/**
 * Cadeia de 3 flip-flops: contador assíncrono (T com /Q → CLK) ou
 * registrador de deslocamento (D com Q → D e clock compartilhado).
 */
function exemploFlipFlopCadeia({ id, modo, titulo, badge, descricao, tabela }) {
  const contador = modo === 'contador';
  const tipoFF = contador ? 'FF_T' : 'FF_D';
  const centros = [380, 620, 860];

  const componentes = [
    { ref: 'bat', tipo: 'BATERIA', x: 60, y: 300, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
    { ref: 'clk', tipo: 'CHAVE', x: 140, y: 243, propriedades: { fechada: false }, nomeCustom: 'CLK' },
  ];
  const ligacoes = [
    ['bat.p1', 'clk.p1', '#FF3B30'],
  ];

  centros.forEach((cx, i) => {
    componentes.push(
      { ref: `ff${i}`, tipo: tipoFF, x: cx - 32, y: 218, nomeCustom: contador ? `Bit Q${i}` : `Estágio ${i + 1}` },
      { ref: `r${i}`, tipo: 'RESISTOR', x: cx - 20, y: 380, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: `led${i}`, tipo: 'LED', x: cx + 70, y: 380, propriedades: { cor: contador ? '#34C759' : '#FFCC00' }, nomeCustom: contador ? `Q${i}` : `Saída ${i + 1}` },
    );
    ligacoes.push(
      [`ff${i}.q`, `r${i}.p1`, '#34C759'],
      [`r${i}.p2`, `led${i}.p1`, '#34C759'],
    );
    if (i > 0) ligacoes.push([`led${i - 1}.p2`, `led${i}.p2`, '#111827']);
  });
  ligacoes.push(['led2.p2', 'bat.p2', '#111827']);

  if (contador) {
    // T = 1 em todos os estágios; /Q de cada estágio dispara o seguinte
    componentes.push({ ref: 'vcc', tipo: 'NO', x: 200, y: 130, nomeCustom: 'Vcc' });
    ligacoes.push(['bat.p1', 'vcc.p', '#FF3B30']);
    centros.forEach((_, i) => ligacoes.push(['vcc.p', `ff${i}.t`, '#FF3B30']));
    ligacoes.push(['clk.p2', 'ff0.clk', '#007AFF']);
    ligacoes.push(['ff0.qn', 'ff1.clk', '#007AFF']);
    ligacoes.push(['ff1.qn', 'ff2.clk', '#007AFF']);
  } else {
    // Dado serial entra no primeiro estágio; cada Q alimenta o D seguinte
    componentes.push(
      { ref: 'din', tipo: 'CHAVE', x: 140, y: 143, propriedades: { fechada: false }, nomeCustom: 'Dado (D)' },
      { ref: 'nclk', tipo: 'NO', x: 220, y: 440, nomeCustom: 'CLK' },
    );
    ligacoes.push(['bat.p1', 'din.p1', '#FF3B30']);
    ligacoes.push(['din.p2', 'ff0.d', '#00C7BE']);
    ligacoes.push(['ff0.q', 'ff1.d', '#00C7BE']);
    ligacoes.push(['ff1.q', 'ff2.d', '#00C7BE']);
    ligacoes.push(['clk.p2', 'nclk.p', '#007AFF']);
    centros.forEach((_, i) => ligacoes.push(['nclk.p', `ff${i}.clk`, '#007AFF']));
  }

  return { id, categoria: 'flipflops', titulo, badge, descricao, tabela, componentes, ligacoes };
}

const EXEMPLOS_FLIPFLOPS = [
  exemploFlipFlopSimples({
    id: 'ff-d-memoria',
    tipoFF: 'FF_D',
    titulo: 'Flip-Flop D (Memória de 1 bit)',
    badge: 'Memória Sequencial',
    descricao:
      'Guarda 1 bit. Ajuste a chave D e feche a chave CLK (borda de subida): Q copia o valor de D e o mantém, mesmo que D mude depois. /Q é sempre o inverso de Q.',
    tabela: [
      { clk: '↑', d: '0', q: '0' },
      { clk: '↑', d: '1', q: '1' },
      { clk: 'sem borda', d: 'X', q: 'mantém' },
    ],
    entradas: [{ pino: 'd', nome: 'Dado (D)' }],
  }),

  exemploFlipFlopSimples({
    id: 'ff-t-toggle',
    tipoFF: 'FF_T',
    titulo: 'Flip-Flop T (Toggle)',
    badge: 'Divisor por 2',
    descricao:
      'Com T = 1 (chave fechada), cada borda de subida do clock inverte Q: a saída muda a cada 2 bordas, dividindo a frequência por 2. Com T = 0, o estado é mantido.',
    tabela: [
      { clk: '↑', t: '0', q: 'mantém' },
      { clk: '↑', t: '1', q: 'inverte' },
    ],
    entradas: [{ pino: 't', nome: 'Toggle (T)' }],
  }),

  exemploFlipFlopSimples({
    id: 'ff-jk',
    tipoFF: 'FF_JK',
    titulo: 'Flip-Flop JK',
    badge: 'Universal',
    descricao:
      'O flip-flop mais versátil: J=1,K=0 liga (Q=1); J=0,K=1 desliga (Q=0); J=K=0 mantém; J=K=1 inverte a cada borda de subida. Teste as quatro combinações fechando CLK.',
    tabela: [
      { j: '0', k: '0', q: 'mantém' },
      { j: '0', k: '1', q: '0' },
      { j: '1', k: '0', q: '1' },
      { j: '1', k: '1', q: 'inverte' },
    ],
    entradas: [{ pino: 'j', nome: 'J' }, { pino: 'k', nome: 'K' }],
  }),

  exemploFlipFlopSimples({
    id: 'ff-sr',
    tipoFF: 'FF_SR',
    titulo: 'Flip-Flop SR (Set/Reset)',
    badge: 'Set / Reset Síncrono',
    descricao:
      'S=1 coloca Q em 1 (Set) e R=1 coloca Q em 0 (Reset), sempre na borda de subida do clock. S=R=0 mantém o estado e S=R=1 é proibido (o simulador mantém o estado).',
    tabela: [
      { s: '0', r: '0', q: 'mantém' },
      { s: '0', r: '1', q: '0' },
      { s: '1', r: '0', q: '1' },
      { s: '1', r: '1', q: 'proibido' },
    ],
    entradas: [{ pino: 's', nome: 'Set (S)' }, { pino: 'r', nome: 'Reset (R)' }],
  }),

  exemploFlipFlopCadeia({
    id: 'contador-assincrono-3bits',
    modo: 'contador',
    titulo: 'Contador Assíncrono de 3 bits',
    badge: 'Contador (0 a 7)',
    descricao:
      'Três flip-flops T (com T=1) em cascata: a saída /Q de cada estágio dispara o próximo. Cada fechamento da chave CLK soma 1 à contagem binária Q2 Q1 Q0 (os LEDs mostram Q0, Q1 e Q2 da esquerda para a direita) e, após 7, volta a 0.',
    tabela: [
      { pulso: '0', q2: '0', q1: '0', q0: '0' },
      { pulso: '1', q2: '0', q1: '0', q0: '1' },
      { pulso: '2', q2: '0', q1: '1', q0: '0' },
      { pulso: '3', q2: '0', q1: '1', q0: '1' },
      { pulso: '4', q2: '1', q1: '0', q0: '0' },
      { pulso: '5', q2: '1', q1: '0', q0: '1' },
      { pulso: '6', q2: '1', q1: '1', q0: '0' },
      { pulso: '7', q2: '1', q1: '1', q0: '1' },
    ],
  }),

  exemploFlipFlopCadeia({
    id: 'registrador-deslocamento-3bits',
    modo: 'registrador',
    titulo: 'Registrador de Deslocamento de 3 bits',
    badge: 'Shift Register (SIPO)',
    descricao:
      'Três flip-flops D com clock compartilhado: a cada borda de subida o bit da chave Dado entra no primeiro estágio e os bits anteriores avançam um estágio. Defina o dado, feche CLK e veja o bit "caminhar" pelos LEDs.',
    tabela: [
      { clk: '1º', e1: 'D', e2: '—', e3: '—' },
      { clk: '2º', e1: 'D', e2: 'D(ant.)', e3: '—' },
      { clk: '3º', e1: 'D', e2: 'D(ant.)', e3: 'D(ant. 2)' },
    ],
  }),
];

export const EXEMPLOS_CIRCUITOS = [
  ...EXEMPLOS_FLIPFLOPS,

  /* ================= CIRCUITOS COMUNS (FONTES DE ALIMENTAÇÃO) ================= */
  {
    id: 'fonte-meia-onda',
    categoria: 'comuns',
    titulo: 'Fonte Retificadora de Meia Onda',
    badge: 'Fonte AC → DC',
    descricao:
      'Converte 127 Vef (60 Hz) para ~18 Vp no transformador (100:10) e usa 1 diodo para deixar passar apenas o semiciclo positivo. Abra o osciloscópio do medidor para ver a retificação de meia onda.',
    componentes: [
      { ref: 'ac', tipo: 'FONTE_AC', x: 80, y: 215, rotacao: 90, propriedades: { amplitude: 179.6, frequencia: 60 }, nomeCustom: '127 Vef 60Hz' },
      { ref: 'trafo', tipo: 'TRANSFORMADOR', x: 200, y: 182, propriedades: { espirasPrimario: 100, espirasSecundario: 10 }, nomeCustom: 'Trafo 10:1' },
      { ref: 'd1', tipo: 'DIODO', x: 400, y: 193, nomeCustom: 'D1' },
      { ref: 'noPos', tipo: 'NO', x: 490, y: 196, nomeCustom: 'V+' },
      { ref: 'rCarga', tipo: 'RESISTOR', x: 560, y: 191, propriedades: { resistencia: 1000 }, nomeCustom: '1 kΩ' },
      { ref: 'led', tipo: 'LED', x: 680, y: 245, rotacao: 90, propriedades: { cor: '#34C759' }, nomeCustom: 'Carga LED' },
      { ref: 'noNeg', tipo: 'NO', x: 490, y: 310, nomeCustom: 'V−' },
      {
        ref: 'med',
        tipo: 'MEDIDOR',
        x: 428,
        y: 36,
        propriedades: {
          pontaVermelha: { x: 500, y: 206 },
          pontaPreta: { x: 500, y: 320 },
        },
        nomeCustom: 'Saída DC',
      },
    ],
    ligacoes: [
      ['ac.p1', 'trafo.p1', '#e05a5a', [{ x: 100, y: 206 }]],
      ['ac.p2', 'trafo.p2', '#2b2b2b', [{ x: 100, y: 254 }]],
      ['trafo.s1', 'd1.p1', '#e05a5a'],
      ['d1.p2', 'noPos.p', '#e05a5a'],
      ['noPos.p', 'rCarga.p1', '#e05a5a'],
      ['rCarga.p2', 'led.p1', '#34C759', [{ x: 700, y: 206 }]],
      ['led.p2', 'noNeg.p', '#2b2b2b', [{ x: 700, y: 320 }]],
      ['noNeg.p', 'trafo.s2', '#2b2b2b', [{ x: 328, y: 320 }]],
    ],
  },

  {
    id: 'fonte-onda-completa',
    categoria: 'comuns',
    titulo: 'Fonte com Ponte de Diodos (Onda Completa)',
    badge: 'Ponte de Graetz',
    descricao:
      'Usa 4 diodos em ponte de Graetz após o transformador 10:1 para aproveitar os dois semiciclos da rede AC. O LED permanece aceso nos dois semiciclos e o osciloscópio mostra a onda completa pulsante (120 Hz).',
    componentes: [
      { ref: 'ac', tipo: 'FONTE_AC', x: 60, y: 215, rotacao: 90, propriedades: { amplitude: 179.6, frequencia: 60 }, nomeCustom: '127 Vef 60Hz' },
      { ref: 'trafo', tipo: 'TRANSFORMADOR', x: 170, y: 182, propriedades: { espirasPrimario: 100, espirasSecundario: 10 }, nomeCustom: 'Trafo 10:1' },
      { ref: 'noS1', tipo: 'NO', x: 470, y: 130 },
      { ref: 'noS2', tipo: 'NO', x: 470, y: 310 },
      { ref: 'noNeg', tipo: 'NO', x: 380, y: 220, nomeCustom: 'V−' },
      { ref: 'noPos', tipo: 'NO', x: 560, y: 220, nomeCustom: 'V+' },
      { ref: 'd1', tipo: 'DIODO', x: 505, y: 172, rotacao: 45, nomeCustom: 'D1' },
      { ref: 'd2', tipo: 'DIODO', x: 505, y: 262, rotacao: 315, nomeCustom: 'D2' },
      { ref: 'd3', tipo: 'DIODO', x: 415, y: 172, rotacao: 315, nomeCustom: 'D3' },
      { ref: 'd4', tipo: 'DIODO', x: 415, y: 262, rotacao: 45, nomeCustom: 'D4' },
      { ref: 'sw', tipo: 'CHAVE', x: 640, y: 213, propriedades: { fechada: true }, nomeCustom: 'Chave' },
      { ref: 'rCarga', tipo: 'RESISTOR', x: 740, y: 215, propriedades: { resistencia: 1000 }, nomeCustom: '1 kΩ' },
      { ref: 'led', tipo: 'LED', x: 860, y: 280, rotacao: 90, propriedades: { cor: '#34C759' }, nomeCustom: 'Carga LED' },
      { ref: 'noRet', tipo: 'NO', x: 650, y: 370 },
      {
        ref: 'med',
        tipo: 'MEDIDOR',
        x: 640,
        y: 36,
        propriedades: {
          pontaVermelha: { x: 570, y: 230 },
          pontaPreta: { x: 660, y: 380 },
        },
        nomeCustom: 'Saída Ponte',
      },
    ],
    ligacoes: [
      ['ac.p1', 'trafo.p1', '#e05a5a', [{ x: 80, y: 206 }]],
      ['ac.p2', 'trafo.p2', '#2b2b2b', [{ x: 80, y: 254 }]],
      ['trafo.s1', 'noS1.p', '#e05a5a', [{ x: 340, y: 206 }, { x: 340, y: 140 }]],
      ['trafo.s2', 'noS2.p', '#2b2b2b', [{ x: 340, y: 254 }, { x: 340, y: 320 }]],
      ['noS1.p', 'd1.p1', '#2b2b2b'],
      ['d1.p2', 'noPos.p', '#e05a5a'],
      ['noS2.p', 'd2.p1', '#2b2b2b'],
      ['d2.p2', 'noPos.p', '#e05a5a'],
      ['noNeg.p', 'd3.p1', '#2b2b2b'],
      ['d3.p2', 'noS1.p', '#2b2b2b'],
      ['noNeg.p', 'd4.p1', '#2b2b2b'],
      ['d4.p2', 'noS2.p', '#2b2b2b'],
      ['noPos.p', 'sw.p1', '#e05a5a'],
      ['sw.p2', 'rCarga.p1', '#e05a5a'],
      ['rCarga.p2', 'led.p1', '#34C759', [{ x: 880, y: 230 }]],
      ['led.p2', 'noRet.p', '#2b2b2b', [{ x: 880, y: 380 }]],
      ['noRet.p', 'noNeg.p', '#2b2b2b', [{ x: 390, y: 380 }]],
    ],
  },

  {
    id: 'fonte-dc-filtrada',
    categoria: 'comuns',
    titulo: 'Fonte DC Filtrada (Ponte + Capacitor)',
    badge: 'Fonte Linear Completa',
    descricao:
      'Fonte de alimentação completa com transformador 10:1, ponte de diodos e capacitor eletrolítico de 470 µF em paralelo com a saída para filtrar o ripple e entregar tensão contínua estável ao LED.',
    componentes: [
      { ref: 'ac', tipo: 'FONTE_AC', x: 60, y: 215, rotacao: 90, propriedades: { amplitude: 179.6, frequencia: 60 }, nomeCustom: '127 Vef 60Hz' },
      { ref: 'trafo', tipo: 'TRANSFORMADOR', x: 170, y: 182, propriedades: { espirasPrimario: 100, espirasSecundario: 10 }, nomeCustom: 'Trafo 10:1' },
      { ref: 'noS1', tipo: 'NO', x: 470, y: 130 },
      { ref: 'noS2', tipo: 'NO', x: 470, y: 310 },
      { ref: 'noNeg', tipo: 'NO', x: 380, y: 220, nomeCustom: 'V−' },
      { ref: 'noPos', tipo: 'NO', x: 560, y: 220, nomeCustom: 'V+' },
      { ref: 'd1', tipo: 'DIODO', x: 505, y: 172, rotacao: 45, nomeCustom: 'D1' },
      { ref: 'd2', tipo: 'DIODO', x: 505, y: 262, rotacao: 315, nomeCustom: 'D2' },
      { ref: 'd3', tipo: 'DIODO', x: 415, y: 172, rotacao: 315, nomeCustom: 'D3' },
      { ref: 'd4', tipo: 'DIODO', x: 415, y: 262, rotacao: 45, nomeCustom: 'D4' },
      { ref: 'noCapPos', tipo: 'NO', x: 650, y: 220 },
      { ref: 'cap', tipo: 'CAPACITOR', x: 642, y: 290, rotacao: 90, propriedades: { capacitancia: 470e-6, tensaoInicial: 0 }, nomeCustom: '470 µF' },
      { ref: 'noCapNeg', tipo: 'NO', x: 650, y: 370 },
      { ref: 'rCarga', tipo: 'RESISTOR', x: 740, y: 215, propriedades: { resistencia: 1000 }, nomeCustom: '1 kΩ' },
      { ref: 'led', tipo: 'LED', x: 860, y: 280, rotacao: 90, propriedades: { cor: '#34C759' }, nomeCustom: 'Carga LED' },
      {
        ref: 'med',
        tipo: 'MEDIDOR',
        x: 640,
        y: 36,
        propriedades: {
          pontaVermelha: { x: 660, y: 230 },
          pontaPreta: { x: 660, y: 380 },
        },
        nomeCustom: 'Saída Filtrada',
      },
    ],
    ligacoes: [
      ['ac.p1', 'trafo.p1', '#e05a5a', [{ x: 80, y: 206 }]],
      ['ac.p2', 'trafo.p2', '#2b2b2b', [{ x: 80, y: 254 }]],
      ['trafo.s1', 'noS1.p', '#e05a5a', [{ x: 340, y: 206 }, { x: 340, y: 140 }]],
      ['trafo.s2', 'noS2.p', '#2b2b2b', [{ x: 340, y: 254 }, { x: 340, y: 320 }]],
      ['noS1.p', 'd1.p1', '#2b2b2b'],
      ['d1.p2', 'noPos.p', '#e05a5a'],
      ['noS2.p', 'd2.p1', '#2b2b2b'],
      ['d2.p2', 'noPos.p', '#e05a5a'],
      ['noNeg.p', 'd3.p1', '#2b2b2b'],
      ['d3.p2', 'noS1.p', '#2b2b2b'],
      ['noNeg.p', 'd4.p1', '#2b2b2b'],
      ['d4.p2', 'noS2.p', '#2b2b2b'],
      ['noPos.p', 'noCapPos.p', '#e05a5a'],
      ['noCapPos.p', 'cap.p1', '#e05a5a'],
      ['cap.p2', 'noCapNeg.p', '#2b2b2b'],
      ['noCapPos.p', 'rCarga.p1', '#e05a5a'],
      ['rCarga.p2', 'led.p1', '#34C759', [{ x: 880, y: 230 }]],
      ['led.p2', 'noCapNeg.p', '#2b2b2b', [{ x: 880, y: 380 }]],
      ['noCapNeg.p', 'noNeg.p', '#2b2b2b', [{ x: 390, y: 380 }]],
    ],
  },

  {
    id: 'fonte-center-tap-12v',
    categoria: 'comuns',
    titulo: 'Fonte 12-0-12 V com Derivação Central (2 Diodos)',
    badge: 'Transformador 127/220 V',
    descricao:
      'Usa o transformador 127/220 V · 12-0-12 V com derivação central (Center-Tap) e apenas 2 diodos para retificação de onda completa, mais capacitor de 470 µF para estabilizar a saída DC.',
    componentes: [
      { ref: 'ac', tipo: 'FONTE_AC', x: 70, y: 205, rotacao: 90, propriedades: { amplitude: 179.6, frequencia: 60 }, nomeCustom: '127 Vef 60Hz' },
      { ref: 'trafo', tipo: 'TRANSFORMADOR_TOMADA', x: 190, y: 184, nomeCustom: 'Trafo 12-0-12V' },
      { ref: 'd1', tipo: 'DIODO', x: 400, y: 187, nomeCustom: 'D1' },
      { ref: 'd2', tipo: 'DIODO', x: 400, y: 267, nomeCustom: 'D2' },
      { ref: 'noPos', tipo: 'NO', x: 500, y: 190, nomeCustom: 'V+' },
      { ref: 'cap', tipo: 'CAPACITOR', x: 492, y: 245, rotacao: 90, propriedades: { capacitancia: 470e-6, tensaoInicial: 0 }, nomeCustom: '470 µF' },
      { ref: 'noGnd', tipo: 'NO', x: 500, y: 310, nomeCustom: '0 V' },
      { ref: 'rCarga', tipo: 'RESISTOR', x: 580, y: 185, propriedades: { resistencia: 1000 }, nomeCustom: '1 kΩ' },
      { ref: 'led', tipo: 'LED', x: 700, y: 245, rotacao: 90, propriedades: { cor: '#34C759' }, nomeCustom: 'Carga LED' },
      {
        ref: 'med',
        tipo: 'MEDIDOR',
        x: 470,
        y: 26,
        propriedades: {
          pontaVermelha: { x: 510, y: 200 },
          pontaPreta: { x: 510, y: 320 },
        },
        nomeCustom: 'Saída 12V DC',
      },
    ],
    ligacoes: [
      ['ac.p1', 'trafo.p127', '#e05a5a', [{ x: 90, y: 240 }]],
      ['ac.p2', 'trafo.p0', '#2b2b2b', [{ x: 90, y: 200 }]],
      ['trafo.s12a', 'd1.p1', '#e05a5a'],
      ['trafo.s12b', 'd2.p1', '#e05a5a'],
      ['d1.p2', 'noPos.p', '#e05a5a'],
      ['d2.p2', 'noPos.p', '#e05a5a', [{ x: 470, y: 280 }, { x: 470, y: 200 }]],
      ['noPos.p', 'cap.p1', '#e05a5a'],
      ['cap.p2', 'noGnd.p', '#2b2b2b'],
      ['trafo.s0', 'noGnd.p', '#2b2b2b', [{ x: 360, y: 240 }, { x: 360, y: 320 }]],
      ['noPos.p', 'rCarga.p1', '#e05a5a'],
      ['rCarga.p2', 'led.p1', '#34C759', [{ x: 720, y: 200 }]],
      ['led.p2', 'noGnd.p', '#2b2b2b', [{ x: 720, y: 320 }]],
    ],
  },

  /* ================= SOMAS DE PORTAS LÓGICAS ================= */
  {
    id: 'meio-somador',
    categoria: 'somas',
    titulo: 'Meio-Somador (Half Adder)',
    badge: 'Aritmética Binária',
    descricao:
      'Soma dois bits (A e B). A porta XOR produz a Soma (S) no LED Verde e a porta AND gera o Vai-um (Cout) no LED Amarelo. Teste 1+1 = 10₂ (Soma 0, Cout 1). Layout conciso e harmonioso.',
    tabela: [
      { a: '0', b: '0', s: '0', c: '0' },
      { a: '0', b: '1', s: '1', c: '0' },
      { a: '1', b: '0', s: '1', c: '0' },
      { a: '1', b: '1', s: '0', c: '1' },
    ],
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 320, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 380, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'xorGate', tipo: 'XOR', x: 640, y: 160, nomeCustom: 'XOR (Soma)' },
      { ref: 'andGate', tipo: 'AND', x: 640, y: 320, nomeCustom: 'AND (Vai-um)' },
      { ref: 'rLedS', tipo: 'RESISTOR', x: 820, y: 160, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'ledS', tipo: 'LED', x: 960, y: 160, propriedades: { cor: '#34C759' }, nomeCustom: 'Soma (S)' },
      { ref: 'rLedC', tipo: 'RESISTOR', x: 820, y: 320, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'ledC', tipo: 'LED', x: 960, y: 320, propriedades: { cor: '#FFCC00' }, nomeCustom: 'Vai-um (C)' },
    ],
    ligacoes: [
      // VCC
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      // Entrada A
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'xorGate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swA.p2', 'andGate.a', '#007AFF', [{ x: 480, y: 120 }, { x: 480, y: 311 }]],
      // Entrada B
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 380 }]],
      ['swB.p2', 'andGate.b', '#00C7BE', [{ x: 608, y: 329 }]],
      ['swB.p2', 'xorGate.b', '#00C7BE', [{ x: 520, y: 320 }, { x: 520, y: 169 }]],
      // Saída Soma
      ['xorGate.y', 'rLedS.p1', '#34C759'],
      ['rLedS.p2', 'ledS.p1', '#34C759'],
      // Saída Vai-um
      ['andGate.y', 'rLedC.p1', '#FFCC00'],
      ['rLedC.p2', 'ledC.p1', '#FFCC00'],
      // GND
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 430 }, { x: 90, y: 430 }, { x: 90, y: 260 }]],
      ['ledS.p2', 'ledC.p2', '#111827'],
      ['ledC.p2', 'bat.p2', '#111827', [{ x: 984, y: 460 }, { x: 80, y: 460 }]],
    ],
  },

  {
    id: 'somador-completo',
    categoria: 'somas',
    titulo: 'Somador Completo (Full Adder)',
    badge: 'Aritmética 3 Bits',
    descricao:
      'Soma 3 entradas: Bit A, Bit B e Vem-um (Cin). Gera Saída Soma (S) no LED Verde e Saída Vai-um (Cout) no LED Vermelho utilizando cascateamento limpo e bem alinhado.',
    tabela: [
      { a: '0', b: '0', c: '0', s: '0', cout: '0' },
      { a: '1', b: '1', c: '0', s: '0', cout: '1' },
      { a: '1', b: '1', c: '1', s: '1', cout: '1' },
    ],
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 260, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 220, y: 100, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 320, y: 160, propriedades: { resistencia: 10000 }, nomeCustom: 'Pull A' },
      { ref: 'swB', tipo: 'CHAVE', x: 220, y: 240, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 320, y: 300, propriedades: { resistencia: 10000 }, nomeCustom: 'Pull B' },
      { ref: 'swCin', tipo: 'CHAVE', x: 220, y: 380, propriedades: { fechada: false }, nomeCustom: 'Vem-um (Cin)' },
      { ref: 'rPullCin', tipo: 'RESISTOR', x: 320, y: 440, propriedades: { resistencia: 10000 }, nomeCustom: 'Pull Cin' },
      { ref: 'xor1', tipo: 'XOR', x: 520, y: 140, nomeCustom: 'XOR 1' },
      { ref: 'xor2', tipo: 'XOR', x: 740, y: 180, nomeCustom: 'XOR 2 (Soma)' },
      { ref: 'and1', tipo: 'AND', x: 520, y: 280, nomeCustom: 'AND 1' },
      { ref: 'and2', tipo: 'AND', x: 740, y: 320, nomeCustom: 'AND 2' },
      { ref: 'or1', tipo: 'OR', x: 960, y: 340, nomeCustom: 'OR (Cout)' },
      { ref: 'rLedS', tipo: 'RESISTOR', x: 960, y: 180, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'ledS', tipo: 'LED', x: 1100, y: 180, propriedades: { cor: '#34C759' }, nomeCustom: 'Soma (S)' },
      { ref: 'rLedC', tipo: 'RESISTOR', x: 1120, y: 340, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'ledC', tipo: 'LED', x: 1260, y: 340, propriedades: { cor: '#FF3B30' }, nomeCustom: 'Cout (Vai-um)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 100 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swB.p1', 'swCin.p1', '#FF3B30'],
      // Sinais de entrada
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 244, y: 160 }]],
      ['swA.p2', 'xor1.a', '#007AFF', [{ x: 488, y: 100 }]],
      ['swA.p2', 'and1.a', '#007AFF', [{ x: 420, y: 100 }, { x: 420, y: 271 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 244, y: 300 }]],
      ['swB.p2', 'xor1.b', '#00C7BE', [{ x: 488, y: 240 }, { x: 488, y: 149 }]],
      ['swB.p2', 'and1.b', '#00C7BE', [{ x: 450, y: 240 }, { x: 450, y: 289 }]],
      ['swCin.p2', 'rPullCin.p1', '#AF52DE', [{ x: 244, y: 440 }]],
      ['swCin.p2', 'xor2.b', '#AF52DE', [{ x: 680, y: 380 }, { x: 680, y: 189 }]],
      ['swCin.p2', 'and2.b', '#AF52DE', [{ x: 708, y: 380 }, { x: 708, y: 329 }]],
      // Intermediários
      ['xor1.y', 'xor2.a', '#34C759'],
      ['xor1.y', 'and2.a', '#34C759', [{ x: 620, y: 140 }, { x: 620, y: 311 }]],
      ['and1.y', 'or1.a', '#FF9500'],
      ['and2.y', 'or1.b', '#FF9500'],
      // Saídas
      ['xor2.y', 'rLedS.p1', '#34C759'],
      ['rLedS.p2', 'ledS.p1', '#34C759'],
      ['or1.y', 'rLedC.p1', '#FF3B30'],
      ['rLedC.p2', 'ledC.p1', '#FF3B30'],
      // Barramento de Terra
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'rPullCin.p2', '#111827'],
      ['rPullCin.p2', 'bat.p2', '#111827', [{ x: 352, y: 490 }, { x: 90, y: 490 }, { x: 90, y: 280 }]],
      ['ledS.p2', 'bat.p2', '#111827', [{ x: 1124, y: 520 }, { x: 80, y: 520 }]],
      ['ledC.p2', 'bat.p2', '#111827', [{ x: 1284, y: 550 }, { x: 80, y: 550 }]],
    ],
  },

  {
    id: 'xor-combinacional',
    categoria: 'somas',
    titulo: 'XOR por Soma de Produtos',
    badge: 'Lógica Combinacional',
    descricao:
      'Construção da função Ou-Exclusivo a partir da forma canônica: Y = (A · B̄) + (Ā · B). Utiliza inversores NOT, portas AND e porta OR com disposição ampla e clara.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 360, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 420, propriedades: { resistencia: 10000 } },
      { ref: 'notA', tipo: 'NOT', x: 480, y: 200, nomeCustom: 'NOT A' },
      { ref: 'notB', tipo: 'NOT', x: 480, y: 280, nomeCustom: 'NOT B' },
      { ref: 'and1', tipo: 'AND', x: 680, y: 140, nomeCustom: 'A · B̄' },
      { ref: 'and2', tipo: 'AND', x: 680, y: 340, nomeCustom: 'Ā · B' },
      { ref: 'orGate', tipo: 'OR', x: 880, y: 240, nomeCustom: 'OR' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 1040, y: 240, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 1180, y: 240, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída XOR' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'and1.a', '#007AFF', [{ x: 648, y: 120 }, { x: 648, y: 131 }]],
      ['swA.p2', 'notA.a', '#007AFF', [{ x: 420, y: 120 }, { x: 420, y: 200 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 420 }]],
      ['swB.p2', 'and2.b', '#00C7BE', [{ x: 648, y: 360 }, { x: 648, y: 349 }]],
      ['swB.p2', 'notB.a', '#00C7BE', [{ x: 450, y: 360 }, { x: 450, y: 280 }]],
      ['notB.y', 'and1.b', '#AF52DE'],
      ['notA.y', 'and2.a', '#AF52DE'],
      ['and1.y', 'orGate.a', '#34C759'],
      ['and2.y', 'orGate.b', '#34C759'],
      ['orGate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 470 }, { x: 90, y: 470 }, { x: 90, y: 260 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 1204, y: 500 }, { x: 80, y: 500 }]],
    ],
  },

  /* ================= CONSTRUÇÃO INDUSTRIAL (TRANSISTORES BJT) ================= */
  // Esquemas desenhados pelo usuário (montagem industrial AND / OR) aplicados a um circuito de entrada
  exemploIndustrialPorta('AND'),
  exemploIndustrialPorta('OR'),

  {
    id: 'not-industrial',
    categoria: 'industrial',
    titulo: 'NOT Industrial (Inversor BJT com Pull-up)',
    badge: 'Lógica RTL / Transistor',
    descricao:
      'Inversor RTL clássico: chave aberta (0) deixa o transistor cortado e o resistor pull-up acende o LED (1). Ao fechar a chave (1), o transistor satura e aterra o coletor, apagando o LED (0).',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 200, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 280, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'rBase', tipo: 'RESISTOR', x: 480, y: 200, propriedades: { resistencia: 1000 }, nomeCustom: '1 kΩ' },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 620, y: 90, propriedades: { resistencia: 1000 }, nomeCustom: 'Pull-up 1 kΩ' },
      { ref: 'q1', tipo: 'TRANSISTOR_NPN', x: 620, y: 200, nomeCustom: 'Q1 (NPN)' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 150 }, { x: 216, y: 150 }]],
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 60 }, { x: 588, y: 60 }, { x: 588, y: 90 }]],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 280 }]],
      ['swA.p2', 'rBase.p1', '#007AFF'],
      ['rBase.p2', 'q1.b', '#007AFF'],
      ['rPullUp.p2', 'q1.c', '#34C759'],
      ['q1.c', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'bat.p2', '#111827', [{ x: 372, y: 360 }, { x: 80, y: 360 }]],
      ['q1.e', 'bat.p2', '#111827', [{ x: 652, y: 360 }, { x: 372, y: 360 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 400 }, { x: 80, y: 400 }]],
    ],
  },

  {
    id: 'nand-industrial',
    categoria: 'industrial',
    titulo: 'NAND Industrial (RTL Série com Pull-up)',
    badge: 'Lógica RTL / Transistor',
    descricao:
      'Porta Não-E (NAND) industrial com dois transistores NPN em série até o terra e resistor pull-up. O LED só apaga quando ambas as entradas estiverem em 1.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 } },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 560, y: 30, propriedades: { resistencia: 1000 }, nomeCustom: 'Pull-up 1 kΩ' },
      { ref: 'q1', tipo: 'TRANSISTOR_NPN', x: 560, y: 120, nomeCustom: 'Q1 (NPN)' },
      { ref: 'q2', tipo: 'TRANSISTOR_NPN', x: 560, y: 260, nomeCustom: 'Q2 (NPN)' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 780, y: 120, propriedades: { resistencia: 220 } },
      { ref: 'led', tipo: 'LED', x: 940, y: 120, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 30 }, { x: 528, y: 30 }]],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['rPullA.p1', 'q1.b', '#007AFF'],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['rPullB.p1', 'q2.b', '#00C7BE'],
      ['rPullUp.p2', 'q1.c', '#34C759'],
      ['q1.c', 'rLed.p1', '#34C759'],
      ['q1.e', 'q2.c', '#FF9500'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['q2.e', 'bat.p2', '#111827', [{ x: 592, y: 390 }, { x: 372, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  {
    id: 'nor-industrial',
    categoria: 'industrial',
    titulo: 'NOR Industrial (RTL Paralelo com Pull-up)',
    badge: 'Lógica RTL / Transistor',
    descricao:
      'Porta Não-OU (NOR) industrial com dois transistores NPN em paralelo aterrando a saída com resistor pull-up. O LED só acende quando ambas as entradas forem 0.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 } },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 420, y: 40, propriedades: { resistencia: 1000 }, nomeCustom: 'Pull-up 1 kΩ' },
      { ref: 'q1', tipo: 'TRANSISTOR_NPN', x: 540, y: 120, nomeCustom: 'Q1 (NPN)' },
      { ref: 'q2', tipo: 'TRANSISTOR_NPN', x: 700, y: 120, nomeCustom: 'Q2 (NPN)' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 860, y: 120, propriedades: { resistencia: 220 } },
      { ref: 'led', tipo: 'LED', x: 1000, y: 120, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 40 }, { x: 388, y: 40 }]],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['rPullA.p1', 'q1.b', '#007AFF'],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['rPullB.p1', 'q2.b', '#00C7BE', [{ x: 640, y: 340 }, { x: 640, y: 120 }]],
      ['rPullUp.p2', 'q1.c', '#34C759'],
      ['q1.c', 'q2.c', '#34C759'],
      ['q2.c', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['q1.e', 'bat.p2', '#111827', [{ x: 572, y: 390 }, { x: 372, y: 390 }]],
      ['q2.e', 'bat.p2', '#111827', [{ x: 732, y: 390 }, { x: 572, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 1024, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  /* ================= DEMONSTRAÇÃO DIDÁTICA (CHAVES DISCRETAS) ================= */
  {
    id: 'and-didatica',
    categoria: 'didatica',
    titulo: 'AND Didática (Chaves em Série)',
    badge: 'Contatos Mecânicos',
    descricao:
      'Demonstração puramente discreta da função E (AND). O LED só recebe corrente quando ambas as chaves mecânicas estão fechadas simultaneamente.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 200, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 260, y: 200, propriedades: { fechada: false }, nomeCustom: 'Chave A' },
      { ref: 'swB', tipo: 'CHAVE', x: 440, y: 200, propriedades: { fechada: false }, nomeCustom: 'Chave B' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 640, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 800, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 150 }, { x: 236, y: 150 }, { x: 236, y: 200 }]],
      ['swA.p2', 'swB.p1', '#007AFF'],
      ['swB.p2', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'bat.p2', '#111827', [{ x: 824, y: 340 }, { x: 80, y: 340 }]],
    ],
  },

  {
    id: 'or-didatica',
    categoria: 'didatica',
    titulo: 'OR Didática (Chaves em Paralelo)',
    badge: 'Contatos Mecânicos',
    descricao:
      'Demonstração puramente discreta da função OU (OR). As duas chaves formam caminhos paralelos: se qualquer uma for fechada, o LED acende.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 200, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 280, y: 120, propriedades: { fechada: false }, nomeCustom: 'Chave A' },
      { ref: 'swB', tipo: 'CHAVE', x: 280, y: 280, propriedades: { fechada: false }, nomeCustom: 'Chave B' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 520, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 680, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rLed.p1', '#34C759', [{ x: 380, y: 120 }, { x: 440, y: 120 }, { x: 440, y: 200 }]],
      ['swB.p2', 'rLed.p1', '#34C759', [{ x: 380, y: 280 }, { x: 440, y: 280 }, { x: 440, y: 200 }]],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'bat.p2', '#111827', [{ x: 704, y: 360 }, { x: 80, y: 360 }]],
    ],
  },

  {
    id: 'not-didatica',
    categoria: 'didatica',
    titulo: 'NOT Didática (Inversão com Pull-up)',
    badge: 'Contatos Mecânicos',
    descricao:
      'Chave inversora com resistor pull-up. Com a chave aberta (0), o resistor alimenta o LED (1). Ao fechar a chave (1), a corrente é desviada para o terra e o LED apaga (0).',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 200, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 300, y: 90, propriedades: { resistencia: 330 }, nomeCustom: 'Pull-up 330 Ω' },
      { ref: 'swA', tipo: 'CHAVE', x: 300, y: 270, propriedades: { fechada: false }, nomeCustom: 'Chave A' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 540, y: 180, propriedades: { resistencia: 100 }, nomeCustom: '100 Ω' },
      { ref: 'led', tipo: 'LED', x: 700, y: 180, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 90 }]],
      ['rPullUp.p2', 'swA.p1', '#34C759', [{ x: 332, y: 180 }, { x: 276, y: 180 }, { x: 276, y: 270 }]],
      ['rPullUp.p2', 'rLed.p1', '#34C759', [{ x: 332, y: 180 }, { x: 508, y: 180 }]],
      ['swA.p2', 'bat.p2', '#111827', [{ x: 324, y: 360 }, { x: 80, y: 360 }]],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'bat.p2', '#111827', [{ x: 724, y: 390 }, { x: 80, y: 390 }]],
    ],
  },

  {
    id: 'nand-didatica',
    categoria: 'didatica',
    titulo: 'NAND Didática (Série com Pull-up)',
    badge: 'Contatos Mecânicos',
    descricao:
      'Duas chaves em série ligadas para o terra. O LED permanece aceso por pull-up, e só apaga quando AMBAS as chaves forem fechadas simultaneamente.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 200, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 300, y: 70, propriedades: { resistencia: 330 }, nomeCustom: 'Pull-up 330 Ω' },
      { ref: 'swA', tipo: 'CHAVE', x: 300, y: 180, propriedades: { fechada: false }, nomeCustom: 'Chave A' },
      { ref: 'swB', tipo: 'CHAVE', x: 300, y: 290, propriedades: { fechada: false }, nomeCustom: 'Chave B' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 560, y: 130, propriedades: { resistencia: 100 } },
      { ref: 'led', tipo: 'LED', x: 720, y: 130, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 70 }]],
      ['rPullUp.p2', 'swA.p1', '#34C759', [{ x: 332, y: 130 }, { x: 276, y: 130 }, { x: 276, y: 180 }]],
      ['rPullUp.p2', 'rLed.p1', '#34C759', [{ x: 332, y: 130 }, { x: 528, y: 130 }]],
      ['swA.p2', 'swB.p1', '#007AFF', [{ x: 324, y: 235 }, { x: 276, y: 235 }, { x: 276, y: 290 }]],
      ['swB.p2', 'bat.p2', '#111827', [{ x: 324, y: 380 }, { x: 80, y: 380 }]],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'bat.p2', '#111827', [{ x: 744, y: 410 }, { x: 80, y: 410 }]],
    ],
  },

  {
    id: 'nor-didatica',
    categoria: 'didatica',
    titulo: 'NOR Didática (Paralelo com Pull-up)',
    badge: 'Contatos Mecânicos',
    descricao:
      'Duas chaves em paralelo para o terra. O LED só acende quando nenhuma chave estiver fechada (ambas em 0).',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 200, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'rPullUp', tipo: 'RESISTOR', x: 300, y: 70, propriedades: { resistencia: 330 }, nomeCustom: 'Pull-up 330 Ω' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 250, propriedades: { fechada: false }, nomeCustom: 'Chave A' },
      { ref: 'swB', tipo: 'CHAVE', x: 400, y: 250, propriedades: { fechada: false }, nomeCustom: 'Chave B' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 600, y: 160, propriedades: { resistencia: 100 } },
      { ref: 'led', tipo: 'LED', x: 760, y: 160, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída Y' },
    ],
    ligacoes: [
      ['bat.p1', 'rPullUp.p1', '#FF3B30', [{ x: 80, y: 70 }]],
      ['rPullUp.p2', 'swA.p1', '#34C759', [{ x: 332, y: 160 }, { x: 216, y: 160 }, { x: 216, y: 250 }]],
      ['swA.p1', 'swB.p1', '#34C759', [{ x: 216, y: 160 }, { x: 376, y: 160 }, { x: 376, y: 250 }]],
      ['rPullUp.p2', 'rLed.p1', '#34C759', [{ x: 332, y: 160 }, { x: 568, y: 160 }]],
      ['swA.p2', 'bat.p2', '#111827', [{ x: 264, y: 360 }, { x: 80, y: 360 }]],
      ['swB.p2', 'bat.p2', '#111827', [{ x: 424, y: 360 }, { x: 264, y: 360 }]],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'bat.p2', '#111827', [{ x: 784, y: 390 }, { x: 80, y: 390 }]],
    ],
  },

  /* ================= APLICAÇÕES BÁSICAS (PORTAS LÓGICAS) ================= */
  {
    id: 'led-fonte-positiva',
    categoria: 'basica',
    titulo: 'LED com Fonte Positiva e GND',
    badge: 'Alimentação DC',
    descricao:
      'Demonstra a fonte positiva de 5 V referida ao GND global. O resistor limita a corrente do LED; conecte o terminal de retorno ao símbolo GND.',
    componentes: [
      { ref: 'vcc', tipo: 'FONTE_POSITIVA', x: 80, y: 180, propriedades: { tensao: 5 }, nomeCustom: '+5 V' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 250, y: 188, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 400, y: 190, propriedades: { cor: '#34C759' }, nomeCustom: 'LED' },
      { ref: 'gnd', tipo: 'GND', x: 540, y: 170, nomeCustom: 'GND' },
    ],
    ligacoes: [
      ['vcc.p', 'rLed.p1', '#FF3B30'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'gnd.p', '#111827'],
    ],
  },

  {
    id: 'chave-fonte-positiva',
    categoria: 'basica',
    titulo: 'Chave e LED com GND',
    badge: 'Alimentação DC',
    descricao:
      'A fonte positiva alimenta o LED através de uma chave e de um resistor limitador. A chave aberta interrompe a corrente; o GND fornece a referência e o retorno.',
    componentes: [
      { ref: 'vcc', tipo: 'FONTE_POSITIVA', x: 80, y: 180, propriedades: { tensao: 5 }, nomeCustom: '+5 V' },
      { ref: 'swA', tipo: 'CHAVE', x: 230, y: 187, propriedades: { fechada: false }, nomeCustom: 'Chave' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 350, y: 188, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 500, y: 190, propriedades: { cor: '#34C759' }, nomeCustom: 'LED' },
      { ref: 'gnd', tipo: 'GND', x: 640, y: 170, nomeCustom: 'GND' },
    ],
    ligacoes: [
      ['vcc.p', 'swA.p1', '#FF3B30'],
      ['swA.p2', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'gnd.p', '#111827'],
    ],
  },

  {
    id: 'transistor-fonte-positiva',
    categoria: 'basica',
    titulo: 'Transistor NPN como Chave',
    badge: 'Alimentação DC',
    descricao:
      'Uma chave polariza a base do transistor NPN e controla o LED. O resistor entre base e GND mantém o transistor desligado quando a chave está aberta.',
    componentes: [
      { ref: 'vcc', tipo: 'FONTE_POSITIVA', x: 60, y: 170, propriedades: { tensao: 5 }, nomeCustom: '+5 V' },
      { ref: 'swA', tipo: 'CHAVE', x: 220, y: 110, propriedades: { fechada: false }, nomeCustom: 'Entrada' },
      { ref: 'rBase', tipo: 'RESISTOR', x: 340, y: 110, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'rPull', tipo: 'RESISTOR', x: 440, y: 230, propriedades: { resistencia: 100000 }, nomeCustom: '100 kΩ' },
      { ref: 'q1', tipo: 'TRANSISTOR_NPN', x: 600, y: 180, nomeCustom: 'Q1 (NPN)' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 760, y: 90, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 900, y: 92, propriedades: { cor: '#34C759' }, nomeCustom: 'LED' },
      { ref: 'gnd', tipo: 'GND', x: 760, y: 270, nomeCustom: 'GND' },
    ],
    ligacoes: [
      ['vcc.p', 'swA.p1', '#FF3B30'],
      ['swA.p2', 'rBase.p1', '#007AFF'],
      ['rBase.p2', 'q1.b', '#007AFF'],
      ['rPull.p1', 'q1.b', '#007AFF'],
      ['rPull.p2', 'gnd.p', '#111827'],
      ['vcc.p', 'rLed.p1', '#FF3B30'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['led.p2', 'q1.c', '#34C759'],
      ['q1.e', 'gnd.p', '#111827'],
    ],
  },

  {
    id: 'and-basica',
    categoria: 'basica',
    titulo: 'Porta AND com Chaves e LED',
    badge: 'Lógica Digital',
    descricao:
      'Aplicação direta da porta lógica E (AND). Permite ao usuário clicar nas Chaves A e B para alternar entre nível alto (1) e baixo (0) e ver o LED acender quando ambas forem 1. Layout limpo e perfeitamente ortogonal.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'gate', tipo: 'AND', x: 640, y: 200, nomeCustom: 'AND' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'gate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['swB.p2', 'gate.b', '#00C7BE', [{ x: 608, y: 280 }]],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  {
    id: 'or-basica',
    categoria: 'basica',
    titulo: 'Porta OR com Chaves e LED',
    badge: 'Lógica Digital',
    descricao:
      'Aplicação direta da porta lógica OU (OR). Chave aberta = 0 e fechada = 1: com ambas abertas (00), o LED fica apagado; feche qualquer uma para acendê-lo. Layout idêntico ao modelo de referência do usuário.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'gate', tipo: 'OR', x: 640, y: 200, nomeCustom: 'OR' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'gate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['swB.p2', 'gate.b', '#00C7BE', [{ x: 608, y: 280 }]],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  {
    id: 'not-basica',
    categoria: 'basica',
    titulo: 'Porta NOT (Inversor) com Chave e LED',
    badge: 'Lógica Digital',
    descricao:
      'Aplicação direta do Inversor (NOT). A saída inverte o estado da entrada: chave aberta (0) acende o LED (1); chave fechada (1) apaga o LED (0). Disposição alinhada e concisa.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 200, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 280, propriedades: { resistencia: 10000 }, nomeCustom: '10 kΩ' },
      { ref: 'gate', tipo: 'NOT', x: 640, y: 200, nomeCustom: 'NOT' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 }, nomeCustom: '220 Ω' },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 150 }, { x: 216, y: 150 }]],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 280 }]],
      ['swA.p2', 'gate.a', '#007AFF'],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'bat.p2', '#111827', [{ x: 372, y: 360 }, { x: 80, y: 360 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 400 }, { x: 80, y: 400 }]],
    ],
  },

  {
    id: 'nand-basica',
    categoria: 'basica',
    titulo: 'Porta NAND com Chaves e LED',
    badge: 'Lógica Digital',
    descricao:
      'Porta Não-E (NAND): O LED permanece ligado a menos que AMBAS as chaves sejam fechadas (nível 1). Disposição concisa e perfeitamente ortogonal.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 } },
      { ref: 'gate', tipo: 'NAND', x: 640, y: 200, nomeCustom: 'NAND' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 } },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'gate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['swB.p2', 'gate.b', '#00C7BE', [{ x: 608, y: 280 }]],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  {
    id: 'nor-basica',
    categoria: 'basica',
    titulo: 'Porta NOR com Chaves e LED',
    badge: 'Lógica Digital',
    descricao:
      'Porta Não-OU (NOR): O LED acende exclusivamente quando ambas as chaves estiverem abertas (nível 0). Disposição concisa e perfeitamente ortogonal.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 } },
      { ref: 'gate', tipo: 'NOR', x: 640, y: 200, nomeCustom: 'NOR' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 } },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'gate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['swB.p2', 'gate.b', '#00C7BE', [{ x: 608, y: 280 }]],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },

  {
    id: 'xor-basica',
    categoria: 'basica',
    titulo: 'Porta XOR com Chaves e LED',
    badge: 'Lógica Digital',
    descricao:
      'Porta Ou-Exclusivo (XOR): O LED acende quando as entradas forem diferentes (uma em 1 e a outra em 0). Disposição concisa e perfeitamente ortogonal.',
    componentes: [
      { ref: 'bat', tipo: 'BATERIA', x: 80, y: 240, rotacao: 90, propriedades: { tensao: 5 }, nomeCustom: 'Vcc 5V' },
      { ref: 'swA', tipo: 'CHAVE', x: 240, y: 120, propriedades: { fechada: false }, nomeCustom: 'Entrada A' },
      { ref: 'rPullA', tipo: 'RESISTOR', x: 340, y: 180, propriedades: { resistencia: 10000 } },
      { ref: 'swB', tipo: 'CHAVE', x: 240, y: 280, propriedades: { fechada: false }, nomeCustom: 'Entrada B' },
      { ref: 'rPullB', tipo: 'RESISTOR', x: 340, y: 340, propriedades: { resistencia: 10000 } },
      { ref: 'gate', tipo: 'XOR', x: 640, y: 200, nomeCustom: 'XOR' },
      { ref: 'rLed', tipo: 'RESISTOR', x: 800, y: 200, propriedades: { resistencia: 220 } },
      { ref: 'led', tipo: 'LED', x: 940, y: 200, propriedades: { cor: '#34C759' }, nomeCustom: 'Saída (Y)' },
    ],
    ligacoes: [
      ['bat.p1', 'swA.p1', '#FF3B30', [{ x: 80, y: 120 }]],
      ['swA.p1', 'swB.p1', '#FF3B30'],
      ['swA.p2', 'rPullA.p1', '#007AFF', [{ x: 264, y: 180 }]],
      ['swA.p2', 'gate.a', '#007AFF', [{ x: 608, y: 120 }]],
      ['swB.p2', 'rPullB.p1', '#00C7BE', [{ x: 264, y: 340 }]],
      ['swB.p2', 'gate.b', '#00C7BE', [{ x: 608, y: 280 }]],
      ['gate.y', 'rLed.p1', '#34C759'],
      ['rLed.p2', 'led.p1', '#34C759'],
      ['rPullA.p2', 'rPullB.p2', '#111827'],
      ['rPullB.p2', 'bat.p2', '#111827', [{ x: 372, y: 390 }, { x: 80, y: 390 }]],
      ['led.p2', 'bat.p2', '#111827', [{ x: 964, y: 420 }, { x: 80, y: 420 }]],
    ],
  },
];

/**
 * Carrega um circuito de exemplo no circuito atual com enquadramento e espaçamento otimizados.
 */
export function carregarExemploCircuito(exemploId, estado, aoFinalizar, avisarToast) {
  if (!estado?.circuito) return false;
  const exemplo = EXEMPLOS_CIRCUITOS.find((e) => e.id === exemploId);
  if (!exemplo) return false;

  const circuito = estado.circuito;
  const limitesXExistentes = circuito.componentes.map((comp) => {
    const dimensao = CATALOGO[comp.tipo]?.dimensoes || { w: 0 };
    return comp.x + dimensao.w;
  });
  for (const fio of circuito.fios) {
    for (const dobra of fio.dobras || []) limitesXExistentes.push(dobra.x);
  }
  const limiteXExistente = limitesXExistentes.length
    ? Math.max(...limitesXExistentes)
    : null;
  const menorXExemplo = Math.min(...exemplo.componentes.map((comp) => comp.x));
  const deslocamentoX = limiteXExistente === null
    ? 0
    : Math.ceil((limiteXExistente + 100 - menorXExemplo) / 10) * 10;

  // Dicionário de mapeamento ref -> novoComponente
  const compsMapeados = {};

  for (const cDef of exemplo.componentes) {
    const comp = adicionarComponente(circuito, cDef.tipo, cDef.x + deslocamentoX, cDef.y);
    if (!comp) continue;

    if (cDef.rotacao) comp.rotacao = cDef.rotacao;
    if (cDef.nomeCustom) comp.nomeCustom = cDef.nomeCustom;
    if (cDef.propriedades) {
      const props = { ...cDef.propriedades };
      if (comp.tipo === 'MEDIDOR') {
        if (props.pontaPreta) {
          props.pontaPreta = {
            x: props.pontaPreta.x + deslocamentoX,
            y: props.pontaPreta.y,
          };
        }
        if (props.pontaVermelha) {
          props.pontaVermelha = {
            x: props.pontaVermelha.x + deslocamentoX,
            y: props.pontaVermelha.y,
          };
        }
      }
      Object.assign(comp.propriedades, props);
    }
    compsMapeados[cDef.ref] = comp;
  }

  // Adiciona fios com dobras dedicadas para evitar sobreposições
  for (const lig of exemplo.ligacoes) {
    const [pA, pB, corCustom, dobrasCustom] = lig;
    const [refA, pinoA] = pA.split('.');
    const [refB, pinoB] = pB.split('.');
    const compA = compsMapeados[refA];
    const compB = compsMapeados[refB];

    if (compA && compB) {
      circuito.fios.push({
        id: `fio-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        origem: { componente: compA.id, pino: pinoA },
        destino: { componente: compB.id, pino: pinoB },
        dobras: Array.isArray(dobrasCustom)
          ? dobrasCustom.map((d) => ({ x: d.x + deslocamentoX, y: d.y }))
          : [],
        cor: corCustom || CORES_FIO[0],
        espessura: 2,
      });
    }
  }

  rotearFios(circuito);

  // Limpa seleções e popups
  estado.selecionados = [];
  estado.popupAtivo = null;
  estado.popups = {};

  // Enquadra a visão no circuito com margens confortáveis
  if (estado.view && estado.canvasElemento) {
    const el = estado.canvasElemento;
    const limitesX = [];
    const limitesY = [];
    for (const comp of circuito.componentes) {
      const dimensao = CATALOGO[comp.tipo]?.dimensoes || { w: 0, h: 0 };
      limitesX.push(comp.x, comp.x + dimensao.w);
      limitesY.push(comp.y, comp.y + dimensao.h);
    }
    for (const fio of circuito.fios) {
      for (const dobra of fio.dobras || []) {
        limitesX.push(dobra.x);
        limitesY.push(dobra.y);
      }
    }
    const minX = Math.min(...limitesX) - 40;
    const maxX = Math.max(...limitesX) + 40;
    const minY = Math.min(...limitesY) - 40;
    const maxY = Math.max(...limitesY) + 40;

    const largCircuito = maxX - minX;
    const altCircuito = maxY - minY;
    const margemX = 70;
    const margemY = 50;

    const zoomX = (el.clientWidth - margemX * 2) / Math.max(largCircuito, 200);
    const zoomY = (el.clientHeight - margemY * 2) / Math.max(altCircuito, 200);
    const novoZoom = Math.min(1.0, Math.max(0.2, Math.min(zoomX, zoomY)));

    estado.view.zoom = novoZoom;
    const centroX = (minX + maxX) / 2;
    const centroY = (minY + maxY) / 2;
    estado.view.panX = el.clientWidth / 2 - centroX * novoZoom;
    estado.view.panY = el.clientHeight / 2 - centroY * novoZoom;
  }

  // Registra no histórico de undo
  registrar(circuito, 'carregar-exemplo', true);

  // Atualiza apenas uma simulação que já foi iniciada pelo botão.
  if (estado.simulando && typeof estado.recalcular === 'function') {
    estado.recalcular();
  }

  if (typeof avisarToast === 'function') {
    const dica = exemplo.categoria === 'comuns'
      ? 'Clique em "Simular" e abra o osciloscópio do medidor para acompanhar o circuito.'
      : 'Clique nas chaves para testar 0 e 1.';
    avisarToast(`Exemplo "${exemplo.titulo}" carregado! ${dica}`);
  }

  if (typeof aoFinalizar === 'function') {
    aoFinalizar();
  }

  return true;
}

const CHAVE_FAVORITOS_EXEMPLOS = 'eletronica:exemplos-favoritos';

function normalizarBusca(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function carregarFavoritosExemplos() {
  try {
    const bruto = localStorage.getItem(CHAVE_FAVORITOS_EXEMPLOS);
    if (!bruto) return new Set();
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? new Set(lista.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function salvarFavoritosExemplos(favoritos) {
  try {
    localStorage.setItem(CHAVE_FAVORITOS_EXEMPLOS, JSON.stringify([...favoritos]));
  } catch {
    // silencioso em ambientes sem localStorage
  }
}

export function filtrarExemplosPorTermo(termo) {
  const busca = normalizarBusca(termo).trim();
  if (!busca) return [...EXEMPLOS_CIRCUITOS];
  return EXEMPLOS_CIRCUITOS.filter((ex) => {
    const alvo = normalizarBusca(`${ex.titulo} ${ex.badge || ''} ${ex.descricao || ''}`);
    return alvo.includes(busca);
  });
}

function iconeEstrelaSvg(preenchida) {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24"
         fill="${preenchida ? 'currentColor' : 'none'}"
         stroke="currentColor" stroke-width="2"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  `;
}

/**
 * Cria ou abre a modal de exemplos de circuitos eletrônicos.
 */
export function abrirModalExemplos(estado, aoFinalizar) {
  let modalExistente = document.getElementById('modal-exemplos-overlay');
  if (modalExistente) modalExistente.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-exemplos-overlay';
  overlay.className = 'modal-exemplos-overlay';

  const modal = document.createElement('div');
  modal.className = 'modal-exemplos';

  const favoritos = carregarFavoritosExemplos();
  let categoriaAtiva = CATEGORIAS_EXEMPLOS[0].id;
  let modoFavoritos = false;
  let termoBusca = '';

  // Cabeçalho com título, barra de pesquisa e botão de favoritos (estrela)
  const cabecalho = document.createElement('div');
  cabecalho.className = 'modal-exemplos-cabecalho';
  cabecalho.innerHTML = `
    <div class="modal-exemplos-titulo-wrap">
      <h2 class="modal-exemplos-titulo">Exemplos de Circuitos Eletrônicos</h2>
      <p class="modal-exemplos-subtitulo">
        Escolha um circuito de exemplo completo, com componentes e alimentação para explorar a simulação.
      </p>
    </div>
    <div class="modal-exemplos-acoes-topo">
      <div class="modal-exemplos-busca-wrap">
        <svg class="modal-exemplos-busca-icone" width="14" height="14" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input type="search" class="modal-exemplos-busca"
               placeholder="Pesquisar exemplo..."
               aria-label="Pesquisar exemplo"
               autocomplete="off">
      </div>
      <button type="button" class="modal-exemplos-btn-favoritos"
              title="Abrir favoritos" aria-label="Abrir favoritos" aria-pressed="false">
        ${iconeEstrelaSvg(false)}
      </button>
    </div>
    <button type="button" class="modal-exemplos-fechar" title="Fechar (Esc)">&times;</button>
  `;

  const inputBusca = cabecalho.querySelector('.modal-exemplos-busca');
  const btnFavoritosTopo = cabecalho.querySelector('.modal-exemplos-btn-favoritos');

  // Barra de Categorias / Abas com setas laterais (sem scrollbar horizontal)
  const abasWrap = document.createElement('div');
  abasWrap.className = 'modal-exemplos-abas-wrap';

  const btnSetaEsq = document.createElement('button');
  btnSetaEsq.type = 'button';
  btnSetaEsq.className = 'modal-exemplos-seta esquerda';
  btnSetaEsq.title = 'Seleção anterior';
  btnSetaEsq.setAttribute('aria-label', 'Seleção anterior');
  btnSetaEsq.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  `;

  const abasNav = document.createElement('div');
  abasNav.className = 'modal-exemplos-abas';

  const btnSetaDir = document.createElement('button');
  btnSetaDir.type = 'button';
  btnSetaDir.className = 'modal-exemplos-seta direita';
  btnSetaDir.title = 'Próxima seleção';
  btnSetaDir.setAttribute('aria-label', 'Próxima seleção');
  btnSetaDir.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  `;

  abasWrap.appendChild(btnSetaEsq);
  abasWrap.appendChild(abasNav);
  abasWrap.appendChild(btnSetaDir);

  const containerCards = document.createElement('div');
  containerCards.className = 'modal-exemplos-cards-container';

  function atualizarBotaoFavoritosTopo() {
    btnFavoritosTopo.classList.toggle('ativo', modoFavoritos);
    btnFavoritosTopo.setAttribute('aria-pressed', String(modoFavoritos));
    btnFavoritosTopo.title = modoFavoritos ? 'Voltar para categorias' : 'Abrir favoritos';
    btnFavoritosTopo.innerHTML = iconeEstrelaSvg(modoFavoritos);
  }

  function atualizarSetas() {
    const indice = CATEGORIAS_EXEMPLOS.findIndex((c) => c.id === categoriaAtiva);
    btnSetaEsq.hidden = indice <= 0;
    btnSetaDir.hidden = indice < 0 || indice >= CATEGORIAS_EXEMPLOS.length - 1;
  }

  function renderizarCards() {
    containerCards.innerHTML = '';
    const buscaLimpa = termoBusca.trim();
    let filtrados;

    if (buscaLimpa) {
      filtrados = filtrarExemplosPorTermo(buscaLimpa);
    } else if (modoFavoritos) {
      filtrados = EXEMPLOS_CIRCUITOS.filter((e) => favoritos.has(e.id));
    } else {
      filtrados = EXEMPLOS_CIRCUITOS.filter((e) => e.categoria === categoriaAtiva);
    }

    if (filtrados.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'modal-exemplos-vazio';
      if (buscaLimpa) {
        vazio.textContent = `Nenhum exemplo encontrado para "${buscaLimpa}".`;
      } else if (modoFavoritos) {
        vazio.textContent = 'Nenhum exemplo favoritado ainda. Clique na estrela em qualquer card para adicioná-lo aos favoritos.';
      } else {
        vazio.textContent = 'Nenhum exemplo disponível nesta categoria.';
      }
      containerCards.appendChild(vazio);
      return;
    }

    for (const ex of filtrados) {
      const card = document.createElement('div');
      card.className = 'modal-exemplo-card';
      const ehFavorito = favoritos.has(ex.id);

      let tabelaHtml = '';
      if (ex.tabela) {
        const colunas = Object.keys(ex.tabela[0]);
        tabelaHtml = `
          <div class="modal-exemplo-tabela-wrap">
            <span class="modal-exemplo-tabela-label">Tabela Verdade:</span>
            <table class="modal-exemplo-tabela">
              <thead>
                <tr>${colunas.map((c) => `<th>${c.toUpperCase()}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${ex.tabela
                  .map(
                    (row) =>
                      `<tr>${colunas
                        .map((c) => `<td><strong>${row[c]}</strong></td>`)
                        .join('')}</tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="modal-exemplo-card-topo">
          <div class="modal-exemplo-card-cabecalho">
            <span class="modal-exemplo-badge">${ex.badge || 'Circuito'}</span>
            <button type="button" class="modal-exemplo-btn-favorito ${ehFavorito ? 'ativo' : ''}"
                    title="${ehFavorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
                    aria-label="${ehFavorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
                    aria-pressed="${ehFavorito}">
              ${iconeEstrelaSvg(ehFavorito)}
            </button>
          </div>
          <h3 class="modal-exemplo-card-titulo">${ex.titulo}</h3>
        </div>
        <p class="modal-exemplo-card-desc">${ex.descricao}</p>
        ${tabelaHtml}
        <div class="modal-exemplo-card-rodape">
          <span class="modal-exemplo-pecas-count">${ex.componentes.length} componentes</span>
          <button type="button" class="btn-carregar-exemplo" data-id="${ex.id}">
            Carregar no Canvas
          </button>
        </div>
      `;

      const btnFavCard = card.querySelector('.modal-exemplo-btn-favorito');
      btnFavCard.addEventListener('click', (e) => {
        e.stopPropagation();
        if (favoritos.has(ex.id)) {
          favoritos.delete(ex.id);
        } else {
          favoritos.add(ex.id);
        }
        salvarFavoritosExemplos(favoritos);
        renderizarCards();
      });

      const btnCarregar = card.querySelector('.btn-carregar-exemplo');
      btnCarregar.addEventListener('click', () => {
        carregarExemploCircuito(
          ex.id,
          estado,
          () => {
            overlay.remove();
            if (aoFinalizar) aoFinalizar();
          },
          (msg) => {
            if (typeof estado?.mostrarToast === 'function') {
              estado.mostrarToast(msg);
            }
          }
        );
      });

      containerCards.appendChild(card);
    }
  }

  function atualizarAbas(rolarParaAtiva = false) {
    abasNav.innerHTML = '';
    const emBusca = termoBusca.trim().length > 0;
    let botaoAtivo = null;

    for (const cat of CATEGORIAS_EXEMPLOS) {
      const ativa = !modoFavoritos && !emBusca && cat.id === categoriaAtiva;
      const btnAba = document.createElement('button');
      btnAba.type = 'button';
      btnAba.className = 'modal-exemplos-aba' + (ativa ? ' ativa' : '');
      btnAba.innerHTML = `<span class="aba-icone">${cat.icone}</span> <span>${cat.rotulo}</span>`;
      btnAba.addEventListener('click', () => {
        categoriaAtiva = cat.id;
        modoFavoritos = false;
        termoBusca = '';
        inputBusca.value = '';
        atualizarBotaoFavoritosTopo();
        atualizarAbas(true);
        renderizarCards();
      });
      if (ativa) botaoAtivo = btnAba;
      abasNav.appendChild(btnAba);
    }

    atualizarSetas();
    if (rolarParaAtiva && botaoAtivo) {
      requestAnimationFrame(() => {
        botaoAtivo.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
    }
  }

  btnSetaEsq.addEventListener('click', () => {
    const indice = CATEGORIAS_EXEMPLOS.findIndex((c) => c.id === categoriaAtiva);
    if (indice > 0) {
      categoriaAtiva = CATEGORIAS_EXEMPLOS[indice - 1].id;
      modoFavoritos = false;
      termoBusca = '';
      inputBusca.value = '';
      atualizarBotaoFavoritosTopo();
      atualizarAbas(true);
      renderizarCards();
    }
  });

  btnSetaDir.addEventListener('click', () => {
    const indice = CATEGORIAS_EXEMPLOS.findIndex((c) => c.id === categoriaAtiva);
    if (indice >= 0 && indice < CATEGORIAS_EXEMPLOS.length - 1) {
      categoriaAtiva = CATEGORIAS_EXEMPLOS[indice + 1].id;
      modoFavoritos = false;
      termoBusca = '';
      inputBusca.value = '';
      atualizarBotaoFavoritosTopo();
      atualizarAbas(true);
      renderizarCards();
    }
  });

  inputBusca.addEventListener('input', () => {
    termoBusca = inputBusca.value;
    atualizarAbas(false);
    renderizarCards();
  });

  btnFavoritosTopo.addEventListener('click', () => {
    modoFavoritos = !modoFavoritos;
    if (modoFavoritos && termoBusca) {
      termoBusca = '';
      inputBusca.value = '';
    }
    atualizarBotaoFavoritosTopo();
    atualizarAbas(false);
    renderizarCards();
  });

  atualizarBotaoFavoritosTopo();
  atualizarAbas(false);
  renderizarCards();

  modal.appendChild(cabecalho);
  modal.appendChild(abasWrap);
  modal.appendChild(containerCards);
  overlay.appendChild(modal);

  // Ações de fechamento
  const fechar = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKey);
  };
  cabecalho.querySelector('.modal-exemplos-fechar').addEventListener('click', fechar);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) fechar();
  });

  const onKey = (e) => {
    if (e.key === 'Escape') {
      fechar();
    }
  };
  window.addEventListener('keydown', onKey);

  document.body.appendChild(overlay);
}
