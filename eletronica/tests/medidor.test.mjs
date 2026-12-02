import test from 'node:test';
import assert from 'node:assert/strict';

import { CATALOGO } from '../assets/js/catalogo.js';
import { adicionarComponente, criarCircuito } from '../assets/js/circuito.js';
import { configurarFios, criarFio } from '../assets/js/fios.js';
import { desfazer, inicializar, refazer, registrar } from '../assets/js/historico.js';
import {
  botaoExpansaoMedidorEm,
  calcularLeituraMedidor,
  configurarMedidores,
  detectarAlvoPonta,
  obterRetanguloBotaoExpansao,
  pontaMedidorEm,
  registrarAmostrasMedidores,
  obterAmostrasOsciloscopio,
  limparHistoricoOsciloscopio,
} from '../assets/js/medidor.js';
import { reconstruir, serializar } from '../assets/js/persistencia.js';
import { configurarInteracao } from '../assets/js/selecao.js';
import { posicaoPino } from '../assets/js/simbolos.js';
import { simular, tensaoInstantaneaFonteAC } from '../assets/js/solver.js';
import {
  CATEGORIAS_EXEMPLOS,
  EXEMPLOS_CIRCUITOS,
  carregarExemploCircuito,
  filtrarExemplosPorTermo,
} from '../assets/js/exemplos.js';
import {
  diagnosticarCircuitoLocal,
  resumirCircuitoParaIA,
} from '../assets/js/assistente-ia.js';

function criarAlvoEvento() {
  const listeners = new Map();
  return {
    style: {},
    addEventListener(tipo, fn, captura) {
      const lista = listeners.get(tipo) || [];
      lista.push({ fn, captura: captura === true });
      listeners.set(tipo, lista);
    },
    removeEventListener(tipo, fn) {
      listeners.set(tipo, (listeners.get(tipo) || []).filter((item) => item.fn !== fn));
    },
    emitir(tipo, dados = {}) {
      const e = {
        target: this,
        button: 0,
        clientX: 0,
        clientY: 0,
        preventDefault() {},
        stopPropagation() { this.propagacaoParada = true; },
        stopImmediatePropagation() { this.parou = true; },
        ...dados,
      };
      const lista = [...(listeners.get(tipo) || [])].sort((a, b) => Number(b.captura) - Number(a.captura));
      for (const { fn, captura } of lista) {
        if (e.propagacaoParada && !captura) break;
        fn(e);
        if (e.parou) break;
      }
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
  };
}

function criarEditorTeste(circuito) {
  const elemento = criarAlvoEvento();
  elemento.parentElement = {
    appendChild() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
  };
  const janela = criarAlvoEvento();
  const canvas = {
    elemento,
    view: { zoom: 1, panX: 0, panY: 0 },
    telaParaMundo: (x, y) => ({ x, y }),
    mundoParaTela: (x, y) => ({ x, y }),
  };
  const popupsAbertos = [];
  const estado = {
    circuito,
    selecionados: [],
    simulando: true,
    recalcular() {},
    abrirPopupEntidade(tipo, id) {
      popupsAbertos.push({ tipo, id });
    },
  };
  globalThis.window = janela;
  globalThis.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, hidden: false }),
  };
  inicializar(circuito);
  configurarMedidores(canvas, estado, () => {});
  configurarFios(canvas, estado, () => {});
  configurarInteracao(canvas, estado, () => {});
  return { elemento, janela, estado, popupsAbertos };
}

test('medidor monitora tensão, corrente e resistência sem alterar a simulação do circuito', () => {
  const circuito = criarCircuito();
  const bateria = adicionarComponente(circuito, 'BATERIA', 100, 100);
  bateria.propriedades.tensao = 10;
  const resistor = adicionarComponente(circuito, 'RESISTOR', 260, 100);
  resistor.propriedades.resistencia = 1000;

  criarFio(circuito, { componente: bateria.id, pino: 'p1' }, { componente: resistor.id, pino: 'p1' });
  criarFio(circuito, { componente: resistor.id, pino: 'p2' }, { componente: bateria.id, pino: 'p2' });

  const resultadoSemMedidor = simular(circuito);

  // Adiciona dois medidores simultâneos
  const m1 = adicionarComponente(circuito, 'MEDIDOR', 100, 260);
  const m2 = adicionarComponente(circuito, 'MEDIDOR', 300, 260);
  assert.equal(circuito.componentes.filter((c) => c.tipo === 'MEDIDOR').length, 2);

  const resultadoComMedidores = simular(circuito);
  assert.equal(resultadoComMedidores.convergiu, true);
  assert.ok(Math.abs(resultadoComMedidores.correntes[resistor.id] - resultadoSemMedidor.correntes[resistor.id]) < 1e-9);

  // Posiciona pontas do medidor 1 nos dois pinos do resistor
  const p1 = posicaoPino(resistor, 'p1');
  const p2 = posicaoPino(resistor, 'p2');
  m1.propriedades.pontaVermelha = { x: p1.x, y: p1.y };
  m1.propriedades.pontaPreta = { x: p2.x, y: p2.y };

  const leitura1 = calcularLeituraMedidor(circuito, m1, resultadoComMedidores, true);
  assert.equal(leitura1.contatoVermelho, true);
  assert.equal(leitura1.contatoPreto, true);
  assert.ok(Math.abs(leitura1.tensao - 10) < 1e-2, `Esperado ~10V, obtido ${leitura1.tensao}`);
  assert.ok(Math.abs(leitura1.corrente - 0.01) < 1e-4, `Esperado ~0.01A, obtido ${leitura1.corrente}`);
  assert.equal(leitura1.resistencia, 1000);

  // Medidor 2 com pontas soltas no vazio não indica contato
  m2.propriedades.pontaVermelha = { x: 600, y: 500 };
  m2.propriedades.pontaPreta = { x: 650, y: 500 };
  const leitura2 = calcularLeituraMedidor(circuito, m2, resultadoComMedidores, true);
  assert.equal(leitura2.contatoVermelho, false);
  assert.equal(leitura2.contatoPreto, false);
  assert.equal(leitura2.tensao, null);

  // Fora da simulação, medidor 1 ainda lê a resistência passiva do resistor
  const leituraPassiva = calcularLeituraMedidor(circuito, m1, null, false);
  assert.equal(leituraPassiva.resistencia, 1000);
});

test('pontas detectam contato sobre fio e sobre corpo de componente', () => {
  const circuito = criarCircuito();
  const r1 = adicionarComponente(circuito, 'RESISTOR', 100, 100);
  const r2 = adicionarComponente(circuito, 'RESISTOR', 300, 100);
  criarFio(circuito, { componente: r1.id, pino: 'p2' }, { componente: r2.id, pino: 'p1' });

  const pOrigem = posicaoPino(r1, 'p2');
  const pDestino = posicaoPino(r2, 'p1');
  const meioFio = { x: (pOrigem.x + pDestino.x) / 2, y: (pOrigem.y + pDestino.y) / 2 };

  const alvoFio = detectarAlvoPonta(circuito, meioFio.x, meioFio.y);
  assert.equal(alvoFio.conectado, true);
  assert.equal(alvoFio.tipo, 'fio');

  const centroR1 = { x: r1.x + r1.dimensoes.w / 2, y: r1.y + r1.dimensoes.h / 2 };
  const alvoComp = detectarAlvoPonta(circuito, centroR1.x, centroR1.y);
  assert.equal(alvoComp.conectado, true);
  assert.equal(alvoComp.tipo, 'componente');
  assert.equal(alvoComp.componente.id, r1.id);
});

test('mover o medidor mantém as pontas fixas nas mesmas coordenadas', () => {
  const circuito = criarCircuito();
  const medidor = adicionarComponente(circuito, 'MEDIDOR', 120, 120);
  const pontaPretaOriginal = { ...medidor.propriedades.pontaPreta };
  const pontaVermelhaOriginal = { ...medidor.propriedades.pontaVermelha };

  const { elemento, janela } = criarEditorTeste(circuito);

  // Arrasta o corpo do medidor (pelo centro)
  const cx = medidor.x + medidor.dimensoes.w / 2;
  const cy = medidor.y + medidor.dimensoes.h / 2;
  elemento.emitir('mousedown', { clientX: cx, clientY: cy, button: 0 });
  elemento.emitir('mousemove', { clientX: cx + 100, clientY: cy + 60, button: 0 });
  janela.emitir('mouseup', { clientX: cx + 100, clientY: cy + 60, button: 0 });

  assert.equal(medidor.x, 220);
  assert.equal(medidor.y, 180);
  assert.deepEqual(medidor.propriedades.pontaPreta, pontaPretaOriginal);
  assert.deepEqual(medidor.propriedades.pontaVermelha, pontaVermelhaOriginal);
});

test('arrastar ponta de prova move apenas a ponta e botão de expansão abre o osciloscópio', () => {
  const circuito = criarCircuito();
  const medidor = adicionarComponente(circuito, 'MEDIDOR', 100, 100);
  const xInicialMedidor = medidor.x;
  const yInicialMedidor = medidor.y;
  const { elemento, janela, popupsAbertos } = criarEditorTeste(circuito);

  // Arrasta a ponta vermelha
  const pv = medidor.propriedades.pontaVermelha;
  assert.equal(pontaMedidorEm(circuito, pv.x, pv.y)?.ponta, 'vermelha');
  elemento.emitir('mousedown', { clientX: pv.x, clientY: pv.y, button: 0 });
  elemento.emitir('mousemove', { clientX: 410, clientY: 220, button: 0 });
  janela.emitir('mouseup', { clientX: 410, clientY: 220, button: 0 });

  assert.equal(medidor.x, xInicialMedidor);
  assert.equal(medidor.y, yInicialMedidor);
  assert.deepEqual(medidor.propriedades.pontaVermelha, { x: 410, y: 220 });

  // Clica no botão de expansão no canto inferior direito do medidor
  const btn = obterRetanguloBotaoExpansao(medidor.dimensoes);
  const bx = medidor.x + btn.x + btn.w / 2;
  const by = medidor.y + btn.y + btn.h / 2;
  assert.equal(botaoExpansaoMedidorEm(circuito, bx, by)?.id, medidor.id);

  elemento.emitir('mousedown', { clientX: bx, clientY: by, button: 0 });
  assert.ok(
    popupsAbertos.some((p) => p.tipo === 'osciloscopio' && p.id === medidor.id),
    'Esperava abrir popup de osciloscópio ao clicar no botão de expansão'
  );
});

test('amostragem do osciloscópio, serialização e histórico preservam o medidor e suas pontas', () => {
  const circuito = criarCircuito();
  const medidor = adicionarComponente(circuito, 'MEDIDOR', 80, 90);
  medidor.propriedades.pontaPreta = { x: 20, y: 30 };
  medidor.propriedades.pontaVermelha = { x: 240, y: 250 };

  limparHistoricoOsciloscopio(medidor.id);
  registrarAmostrasMedidores(circuito, { tensoes: {}, correntes: {} }, true);
  assert.equal(obterAmostrasOsciloscopio(medidor.id).length, 1);

  // Persistência
  const salvo = serializar({ circuito, view: { zoom: 1, panX: 0, panY: 0 } });
  const restaurado = reconstruir(salvo);
  const mRestaurado = restaurado.circuito.componentes.find((c) => c.tipo === 'MEDIDOR');
  assert.deepEqual(mRestaurado.propriedades.pontaPreta, { x: 20, y: 30 });
  assert.deepEqual(mRestaurado.propriedades.pontaVermelha, { x: 240, y: 250 });

  // Histórico undo/redo
  inicializar(circuito);
  medidor.propriedades.pontaVermelha = { x: 300, y: 310 };
  registrar(circuito, 'mover ponta', true);
  const desfeito = desfazer(CATALOGO);
  assert.deepEqual(desfeito.componentes[0].propriedades.pontaVermelha, { x: 240, y: 250 });
  const refeito = refazer(CATALOGO);
  assert.deepEqual(refeito.componentes[0].propriedades.pontaVermelha, { x: 300, y: 310 });
});

test('fonte AC oscila senoidalmente e produz retificação de meia onda em LED + resistor', () => {
  const circuito = criarCircuito();
  const ac = adicionarComponente(circuito, 'FONTE_AC', 100, 100);
  ac.propriedades.amplitude = 10;   // 10 Vp (7.07 Vef)
  ac.propriedades.frequencia = 50;  // T = 0.02 s
  const resistor = adicionarComponente(circuito, 'RESISTOR', 260, 100);
  resistor.propriedades.resistencia = 1000;
  const led = adicionarComponente(circuito, 'LED', 420, 100);

  criarFio(circuito, { componente: ac.id, pino: 'p1' }, { componente: resistor.id, pino: 'p1' });
  criarFio(circuito, { componente: resistor.id, pino: 'p2' }, { componente: led.id, pino: 'p1' });
  criarFio(circuito, { componente: led.id, pino: 'p2' }, { componente: ac.id, pino: 'p2' });

  const T = 1 / 50;

  // t = 0 → senoide em 0 V
  assert.ok(Math.abs(tensaoInstantaneaFonteAC(ac, 0)) < 1e-9);

  // t = T/4 → pico positivo (+10 V): LED acende e conduz
  const resPos = simular(circuito, { tempo: T / 4, dt: T / 40 });
  assert.equal(resPos.convergiu, true);
  assert.ok(Math.abs(ac.estado.tensaoInstantanea - 10) < 1e-6);
  assert.ok(Math.abs(ac.estado.tensaoEficaz - 10 / Math.SQRT2) < 1e-6);
  assert.equal(led.estado.aceso, true);
  assert.ok(resPos.correntes[resistor.id] > 0.005, 'Esperava corrente positiva no semiciclo positivo');

  // t = 3T/4 → pico negativo (-10 V): LED bloqueia e apaga
  const resNeg = simular(circuito, { tempo: (3 * T) / 4, dt: T / 40 });
  assert.equal(resNeg.convergiu, true);
  assert.ok(Math.abs(ac.estado.tensaoInstantanea + 10) < 1e-6);
  assert.equal(led.estado.aceso, false);
  assert.ok(Math.abs(resNeg.correntes[resistor.id]) < 1e-4, 'Esperava corrente bloqueada no semiciclo negativo');
});

test('fonte AC + transformador 100:10 + ponte de diodos alimenta o secundário e retifica onda completa', () => {
  const circuito = criarCircuito();
  const ac = adicionarComponente(circuito, 'FONTE_AC', 50, 100);
  ac.propriedades.amplitude = 180; // ~127 Vef
  ac.propriedades.frequencia = 60;

  const trafo = adicionarComponente(circuito, 'TRANSFORMADOR', 200, 100);
  trafo.propriedades.espirasPrimario = 100;
  trafo.propriedades.espirasSecundario = 10; // relação 10:1 → ~18 Vp no secundário

  const d1 = adicionarComponente(circuito, 'DIODO', 380, 60);  // s1 → pos
  const d2 = adicionarComponente(circuito, 'DIODO', 380, 140); // s2 → pos
  const d3 = adicionarComponente(circuito, 'DIODO', 320, 60);  // neg → s1
  const d4 = adicionarComponente(circuito, 'DIODO', 320, 140); // neg → s2

  const noS1 = adicionarComponente(circuito, 'NO', 350, 40);
  const noS2 = adicionarComponente(circuito, 'NO', 350, 180);
  const noPos = adicionarComponente(circuito, 'NO', 440, 100);
  const noNeg = adicionarComponente(circuito, 'NO', 280, 100);

  const resistor = adicionarComponente(circuito, 'RESISTOR', 520, 100);
  resistor.propriedades.resistencia = 1000;
  const led = adicionarComponente(circuito, 'LED', 640, 100);

  // Primário
  criarFio(circuito, { componente: ac.id, pino: 'p1' }, { componente: trafo.id, pino: 'p1' });
  criarFio(circuito, { componente: ac.id, pino: 'p2' }, { componente: trafo.id, pino: 'p2' });

  // Secundário → ponte
  criarFio(circuito, { componente: trafo.id, pino: 's1' }, { componente: noS1.id, pino: 'p' });
  criarFio(circuito, { componente: trafo.id, pino: 's2' }, { componente: noS2.id, pino: 'p' });

  // Diodos da ponte de Graetz (p1 = anodo, p2 = catodo)
  criarFio(circuito, { componente: noS1.id, pino: 'p' }, { componente: d1.id, pino: 'p1' });
  criarFio(circuito, { componente: d1.id, pino: 'p2' }, { componente: noPos.id, pino: 'p' });
  criarFio(circuito, { componente: noS2.id, pino: 'p' }, { componente: d2.id, pino: 'p1' });
  criarFio(circuito, { componente: d2.id, pino: 'p2' }, { componente: noPos.id, pino: 'p' });

  criarFio(circuito, { componente: noNeg.id, pino: 'p' }, { componente: d3.id, pino: 'p1' });
  criarFio(circuito, { componente: d3.id, pino: 'p2' }, { componente: noS1.id, pino: 'p' });
  criarFio(circuito, { componente: noNeg.id, pino: 'p' }, { componente: d4.id, pino: 'p1' });
  criarFio(circuito, { componente: d4.id, pino: 'p2' }, { componente: noS2.id, pino: 'p' });

  // Carga: pos → resistor → LED → neg
  criarFio(circuito, { componente: noPos.id, pino: 'p' }, { componente: resistor.id, pino: 'p1' });
  criarFio(circuito, { componente: resistor.id, pino: 'p2' }, { componente: led.id, pino: 'p1' });
  criarFio(circuito, { componente: led.id, pino: 'p2' }, { componente: noNeg.id, pino: 'p' });

  const T = 1 / 60;

  // Semiciclo positivo (+180 V primário → +18 V secundário)
  const resPos = simular(circuito, { tempo: T / 4, dt: T / 40 });
  const vSecPos = resPos.tensoes[`${trafo.id}:s1`] - resPos.tensoes[`${trafo.id}:s2`];
  assert.ok(Number.isFinite(vSecPos), 'Secundário deve estar alimentado (não null)');
  assert.ok(Math.abs(vSecPos - 18) < 0.5, `Esperava ~18 V no secundário, obtido ${vSecPos}`);
  assert.equal(led.estado.aceso, true, 'LED deve acender no semiciclo positivo');
  assert.ok(resPos.correntes[resistor.id] > 0.01, `Esperava corrente > 10 mA, obtido ${resPos.correntes[resistor.id]}`);

  // Semiciclo negativo (-180 V primário → -18 V secundário; ponte mantém carga positiva!)
  const resNeg = simular(circuito, { tempo: (3 * T) / 4, dt: T / 40 });
  const vSecNeg = resNeg.tensoes[`${trafo.id}:s1`] - resNeg.tensoes[`${trafo.id}:s2`];
  assert.ok(Math.abs(vSecNeg + 18) < 0.5, `Esperava ~-18 V no secundário, obtido ${vSecNeg}`);
  assert.equal(led.estado.aceso, true, 'LED também deve acender no semiciclo negativo (onda completa)');
  assert.ok(resNeg.correntes[resistor.id] > 0.01, `Esperava corrente positiva na carga no semiciclo negativo, obtido ${resNeg.correntes[resistor.id]}`);
});

test('seção Circuitos Comuns aparece primeiro nos Exemplos e todas as 4 fontes funcionam corretamente', () => {
  assert.equal(CATEGORIAS_EXEMPLOS[0].id, 'comuns');
  assert.equal(CATEGORIAS_EXEMPLOS[0].rotulo, 'Circuitos Comuns');

  const idsEsperados = [
    'fonte-meia-onda',
    'fonte-onda-completa',
    'fonte-dc-filtrada',
    'fonte-center-tap-12v',
  ];
  const comuns = EXEMPLOS_CIRCUITOS.filter((e) => e.categoria === 'comuns');
  assert.deepEqual(comuns.map((e) => e.id), idsEsperados);

  const T = 1 / 60;
  const dt = T / 40;

  for (const id of idsEsperados) {
    const estado = { circuito: criarCircuito(), selecionados: [], popups: {} };
    const carregou = carregarExemploCircuito(id, estado);
    assert.equal(carregou, true, `Falha ao carregar exemplo ${id}`);

    const medidor = estado.circuito.componentes.find((c) => c.tipo === 'MEDIDOR');
    const led = estado.circuito.componentes.find((c) => c.tipo === 'LED');
    assert.ok(medidor, `${id} deve incluir um medidor`);
    assert.ok(led, `${id} deve incluir um LED de carga`);

    // Simula 2 ciclos completos (80 passos) para estabilizar capacitores
    let tensoesSegundoCiclo = [];
    let ledAcesoPassos = 0;
    let ultimoResultado = null;

    for (let passo = 1; passo <= 80; passo++) {
      ultimoResultado = simular(estado.circuito, { tempo: passo * dt, dt });
      if (passo > 40) {
        const leitura = calcularLeituraMedidor(estado.circuito, medidor, ultimoResultado, true);
        assert.equal(leitura.contatoVermelho, true, `${id}: ponta vermelha deve estar conectada`);
        assert.equal(leitura.contatoPreto, true, `${id}: ponta preta deve estar conectada`);
        assert.ok(Number.isFinite(leitura.tensao), `${id}: tensão deve ser finita`);
        tensoesSegundoCiclo.push(leitura.tensao);
        if (led.estado?.aceso) ledAcesoPassos++;
      }
    }

    const vMax = Math.max(...tensoesSegundoCiclo);
    const vMin = Math.min(...tensoesSegundoCiclo);

    if (id === 'fonte-meia-onda') {
      assert.ok(vMax > 14, `${id}: pico esperado > 14V, obtido ${vMax}`);
      assert.ok(vMin < 0.5, `${id}: vale esperado ~0V, obtido ${vMin}`);
      assert.ok(ledAcesoPassos >= 12 && ledAcesoPassos <= 24, `${id}: LED deve acender apenas no semiciclo positivo (${ledAcesoPassos}/40)`);
    } else if (id === 'fonte-onda-completa') {
      assert.ok(vMax > 14, `${id}: pico esperado > 14V, obtido ${vMax}`);
      assert.ok(ledAcesoPassos >= 26, `${id}: LED deve acender nos dois semiciclos (${ledAcesoPassos}/40)`);
    } else if (id === 'fonte-dc-filtrada') {
      assert.ok(vMax > 14, `${id}: tensão filtrada máxima esperada > 14V, obtido ${vMax}`);
      assert.ok(vMin > 12, `${id}: capacitor de 470 µF deve manter vMin > 12V (ripple baixo), obtido ${vMin}`);
      assert.equal(ledAcesoPassos, 40, `${id}: LED deve ficar aceso continuamente (40/40)`);
    } else if (id === 'fonte-center-tap-12v') {
      assert.ok(vMax > 13, `${id}: tensão 12V DC filtrada esperada > 13V, obtido ${vMax}`);
      assert.ok(vMin > 11, `${id}: capacitor de 470 µF deve manter vMin > 11V, obtido ${vMin}`);
      assert.equal(ledAcesoPassos, 40, `${id}: LED deve ficar aceso continuamente (40/40)`);
    }
  }
});

test('assistente IA resume o circuito atual com medidores e diagnostica erros comuns', () => {
  const circuito = criarCircuito();
  const fonte = adicionarComponente(circuito, 'FONTE_POSITIVA', 80, 100);
  const chave = adicionarComponente(circuito, 'CHAVE', 180, 100);
  chave.propriedades.fechada = false;
  const med = adicionarComponente(circuito, 'MEDIDOR', 260, 100);
  criarFio(circuito, { componente: fonte.id, pino: 'p' }, { componente: chave.id, pino: 'p1' });

  const estado = { circuito, simulando: false, resultado: null };
  const resumo = resumirCircuitoParaIA(estado);
  assert.match(resumo, /FONTE_POSITIVA/);
  assert.match(resumo, /CHAVE.*aberta/);
  assert.match(resumo, /Leituras dos Medidores/);

  const achados = diagnosticarCircuitoLocal(estado);
  assert.ok(achados.some((a) => a.includes('simulação está parada')));
  assert.ok(achados.some((a) => a.includes('chave(s) aberta(s)')));
  assert.ok(achados.some((a) => a.includes('GND')));
});

test('busca de exemplos filtra por nome independente da categoria e sem sensibilidade a acentos', () => {
  const fontes = filtrarExemplosPorTermo('ponte');
  assert.ok(fontes.some((e) => e.id === 'fonte-onda-completa'));
  assert.ok(fontes.some((e) => e.id === 'fonte-dc-filtrada'));

  const somadores = filtrarExemplosPorTermo('somador');
  assert.ok(somadores.some((e) => e.id === 'meio-somador'));
  assert.ok(somadores.some((e) => e.id === 'somador-completo'));

  const semAcento = filtrarExemplosPorTermo('derivacao');
  assert.ok(semAcento.some((e) => e.id === 'fonte-center-tap-12v'));
});
