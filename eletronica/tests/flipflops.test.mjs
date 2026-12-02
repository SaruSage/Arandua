import test from 'node:test';
import assert from 'node:assert/strict';

import { CATALOGO, CATEGORIAS } from '../assets/js/catalogo.js';
import { adicionarComponente, criarCircuito } from '../assets/js/circuito.js';
import { criarFio } from '../assets/js/fios.js';
import {
  CATEGORIAS_EXEMPLOS,
  EXEMPLOS_CIRCUITOS,
  carregarExemploCircuito,
} from '../assets/js/exemplos.js';
import { executarTrazerAoProjeto, gerarMontagem } from '../assets/js/montagem.js';
import { simular } from '../assets/js/solver.js';

function carregar(id) {
  const estado = { circuito: criarCircuito(), selecionados: [], popups: {} };
  assert.equal(carregarExemploCircuito(id, estado), true, `Falha ao carregar ${id}`);
  simular(estado.circuito);
  return estado.circuito;
}

function porNome(circuito, nome) {
  const comp = circuito.componentes.find((c) => c.nomeCustom === nome);
  assert.ok(comp, `Componente "${nome}" não encontrado`);
  return comp;
}

/** Fecha e reabre uma chave: gera borda de subida e depois de descida. */
function pulso(circuito, chave) {
  chave.propriedades.fechada = true;
  simular(circuito);
  chave.propriedades.fechada = false;
  simular(circuito);
}

function fechar(circuito, chave, fechada) {
  chave.propriedades.fechada = fechada;
  simular(circuito);
}

test('flip-flops existem no catálogo com categoria própria e pinos esperados', () => {
  assert.ok(CATEGORIAS.includes('Flip-Flops'));
  for (const tipo of ['FF_D', 'FF_T', 'FF_JK', 'FF_SR']) {
    assert.equal(CATALOGO[tipo].modelo, 'flipflop');
    assert.equal(CATALOGO[tipo].categoria, 'Flip-Flops');
    const ids = CATALOGO[tipo].pinos.map((p) => p.id);
    for (const obrigatorio of ['clk', 'q', 'qn']) assert.ok(ids.includes(obrigatorio), `${tipo} sem ${obrigatorio}`);
  }
  assert.ok(CATEGORIAS_EXEMPLOS.some((c) => c.id === 'flipflops'));
  assert.ok(EXEMPLOS_CIRCUITOS.filter((e) => e.categoria === 'flipflops').length >= 6);
});

test('Flip-Flop D memoriza o dado apenas na borda de subida do clock', () => {
  const c = carregar('ff-d-memoria');
  const ff = porNome(c, 'Flip-Flop D');
  const dado = porNome(c, 'Dado (D)');
  const clk = porNome(c, 'CLK');
  const ledQ = porNome(c, 'Saída Q');
  const ledQn = porNome(c, 'Saída /Q');

  assert.equal(ff.estado.q, 0);
  assert.equal(ledQ.estado.aceso, false);
  assert.equal(ledQn.estado.aceso, true);

  fechar(c, dado, true);          // D=1 sem clock: nada acontece
  assert.equal(ff.estado.q, 0);

  pulso(c, clk);                  // borda de subida captura D=1
  assert.equal(ff.estado.q, 1);
  assert.equal(ledQ.estado.aceso, true);
  assert.equal(ledQn.estado.aceso, false);

  fechar(c, dado, false);         // D volta a 0 sem clock: Q mantém
  assert.equal(ff.estado.q, 1);

  pulso(c, clk);                  // nova borda captura D=0
  assert.equal(ff.estado.q, 0);
});

test('Flip-Flop T inverte Q a cada borda quando T=1 e mantém quando T=0', () => {
  const c = carregar('ff-t-toggle');
  const ff = porNome(c, 'Flip-Flop T');
  const t = porNome(c, 'Toggle (T)');
  const clk = porNome(c, 'CLK');

  pulso(c, clk);
  assert.equal(ff.estado.q, 0, 'T=0 deve manter');

  fechar(c, t, true);
  pulso(c, clk);
  assert.equal(ff.estado.q, 1);
  pulso(c, clk);
  assert.equal(ff.estado.q, 0);
  pulso(c, clk);
  assert.equal(ff.estado.q, 1);
});

test('Flip-Flop JK segue a tabela verdade completa', () => {
  const c = carregar('ff-jk');
  const ff = porNome(c, 'Flip-Flop JK');
  const j = porNome(c, 'J');
  const k = porNome(c, 'K');
  const clk = porNome(c, 'CLK');

  const aplicar = (jv, kv) => {
    j.propriedades.fechada = jv;
    k.propriedades.fechada = kv;
    pulso(c, clk);
    return ff.estado.q;
  };

  assert.equal(aplicar(true, false), 1, 'J=1,K=0 → set');
  assert.equal(aplicar(false, false), 1, 'J=0,K=0 → mantém');
  assert.equal(aplicar(false, true), 0, 'J=0,K=1 → reset');
  assert.equal(aplicar(true, true), 1, 'J=1,K=1 → inverte (0→1)');
  assert.equal(aplicar(true, true), 0, 'J=1,K=1 → inverte (1→0)');
});

test('Flip-Flop SR faz set, reset e mantém o estado em S=R=1 (proibido)', () => {
  const c = carregar('ff-sr');
  const ff = porNome(c, 'Flip-Flop SR');
  const s = porNome(c, 'Set (S)');
  const r = porNome(c, 'Reset (R)');
  const clk = porNome(c, 'CLK');

  const aplicar = (sv, rv) => {
    s.propriedades.fechada = sv;
    r.propriedades.fechada = rv;
    pulso(c, clk);
    return ff.estado.q;
  };

  assert.equal(aplicar(true, false), 1);
  assert.equal(aplicar(false, false), 1);
  assert.equal(aplicar(true, true), 1, 'estado proibido mantém');
  assert.equal(aplicar(false, true), 0);
});

test('Contador assíncrono de 3 bits conta de 0 a 7 e reinicia', () => {
  const c = carregar('contador-assincrono-3bits');
  const clk = porNome(c, 'CLK');
  const bits = [porNome(c, 'Bit Q0'), porNome(c, 'Bit Q1'), porNome(c, 'Bit Q2')];
  const valor = () => bits.reduce((soma, ff, i) => soma + ff.estado.q * (1 << i), 0);

  assert.equal(valor(), 0);
  for (let contagem = 1; contagem <= 9; contagem++) {
    pulso(c, clk);
    assert.equal(valor(), contagem % 8, `após ${contagem} pulsos`);
  }
});

test('Registrador de deslocamento move o bit um estágio por pulso de clock', () => {
  const c = carregar('registrador-deslocamento-3bits');
  const clk = porNome(c, 'CLK');
  const dado = porNome(c, 'Dado (D)');
  const estagios = [porNome(c, 'Estágio 1'), porNome(c, 'Estágio 2'), porNome(c, 'Estágio 3')];
  const estado = () => estagios.map((ff) => ff.estado.q);

  assert.deepEqual(estado(), [0, 0, 0]);
  fechar(c, dado, true);
  pulso(c, clk);
  assert.deepEqual(estado(), [1, 0, 0]);
  fechar(c, dado, false);
  pulso(c, clk);
  assert.deepEqual(estado(), [0, 1, 0], 'amostragem simultânea: o bit avança só um estágio');
  pulso(c, clk);
  assert.deepEqual(estado(), [0, 0, 1]);
  pulso(c, clk);
  assert.deepEqual(estado(), [0, 0, 0]);
});

test('disparo na borda de descida e SET/RST assíncronos', () => {
  const circuito = criarCircuito();
  const bat = adicionarComponente(circuito, 'BATERIA', 0, 0);
  bat.propriedades.tensao = 5;
  const ff = adicionarComponente(circuito, 'FF_D', 200, 0);
  const chaveD = adicionarComponente(circuito, 'CHAVE', 100, 0);
  const chaveClk = adicionarComponente(circuito, 'CHAVE', 100, 100);
  const chaveSet = adicionarComponente(circuito, 'CHAVE', 100, 200);
  const chaveRst = adicionarComponente(circuito, 'CHAVE', 100, 300);
  const ligar = (a, pa, b, pb) => criarFio(circuito, { componente: a.id, pino: pa }, { componente: b.id, pino: pb });

  for (const chave of [chaveD, chaveClk, chaveSet, chaveRst]) ligar(bat, 'p1', chave, 'p1');
  ligar(chaveD, 'p2', ff, 'd');
  ligar(chaveClk, 'p2', ff, 'clk');
  ligar(chaveSet, 'p2', ff, 'set');
  ligar(chaveRst, 'p2', ff, 'rst');
  ligar(ff, 'qn', bat, 'p2'); // referência de terra comum (carga leve)

  ff.propriedades.borda = 'Descida';
  simular(circuito);
  fechar(circuito, chaveD, true);

  fechar(circuito, chaveClk, true);   // subida: ignorada
  assert.equal(ff.estado.q, 0);
  fechar(circuito, chaveClk, false);  // descida: captura D=1
  assert.equal(ff.estado.q, 1);

  fechar(circuito, chaveRst, true);   // RST assíncrono zera sem clock
  assert.equal(ff.estado.q, 0);
  fechar(circuito, chaveRst, false);
  fechar(circuito, chaveSet, true);   // SET assíncrono liga sem clock
  assert.equal(ff.estado.q, 1);
});

test('Mostrar montagem de todos os Flip-Flops oferece Portas Lógicas e Transistores BJT e substitui no circuito', () => {
  const exemplosPorTipo = {
    FF_D: 'ff-d-memoria',
    FF_T: 'ff-t-toggle',
    FF_JK: 'ff-jk',
    FF_SR: 'ff-sr',
  };

  for (const [tipo, idExemplo] of Object.entries(exemplosPorTipo)) {
    for (const modo of ['didatica', 'industrial']) {
      const estado = { circuito: criarCircuito(), selecionados: [], popups: {} };
      carregarExemploCircuito(idExemplo, estado);
      const ff = estado.circuito.componentes.find((c) => c.tipo === tipo);
      assert.ok(ff, `${tipo} deve existir no exemplo ${idExemplo}`);

      const montagem = gerarMontagem(ff);
      assert.equal(montagem.disponivel, true, `${tipo} deve ter montagem disponível`);
      assert.equal(montagem.didatica.titulo, 'Estrutura em Portas Lógicas');
      assert.equal(montagem.industrial.titulo, 'Estrutura em Transistores (BJT)');

      const ok = executarTrazerAoProjeto(ff, modo, estado);
      assert.equal(ok, true, `Falha ao substituir ${tipo} no modo ${modo}`);
      assert.equal(
        estado.circuito.componentes.some((c) => c.id === ff.id),
        false,
        `${tipo} original deve ser substituído`
      );

      if (modo === 'didatica') {
        assert.ok(
          estado.circuito.componentes.some((c) => c.tipo === 'NAND'),
          `${tipo} (portas) deve criar portas NAND`
        );
      } else {
        assert.ok(
          estado.circuito.componentes.filter((c) => c.tipo === 'TRANSISTOR_NPN').length >= 2,
          `${tipo} (transistores) deve criar ao menos 2 transistores NPN`
        );
      }

      const resultado = simular(estado.circuito);
      assert.equal(resultado.convergiu, true, `Simulação pós-substituição de ${tipo} (${modo}) deve convergir`);
    }
  }
});


