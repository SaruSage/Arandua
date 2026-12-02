/**
 * medidor.js — Componente Medidor (Multímetro + Osciloscópio).
 *
 * Funcionalidades:
 * - Monitora Tensão (V), Corrente (I) e Resistência (R) sem alterar o circuito.
 * - Dois cabos flexíveis (preto e vermelho) com pontas de prova soltas em
 *   coordenadas absolutas de mundo: mover o medidor NÃO move as pontas.
 * - Pontas detectam contato ao ficarem acima de pinos, fios ou componentes
 *   e exibem miolo branco quando conectadas.
 * - Botão de expansão no canto inferior direito abre um pop-up de osciloscópio
 *   com gráficos em tempo real das grandezas monitoradas.
 */

import { CATALOGO, obterDimensoesComponente, obterPinosAtivosComponente } from './catalogo.js';
import { componenteEm } from './circuito.js';
import { fioEm, pinoEm } from './fios.js';
import { registrar } from './historico.js';
import { correnteEm, tensaoEm } from './solver.js';

export const DIMENSOES_MEDIDOR = { w: 144, h: 110 };

const RAIO_PONTA = 6;
const RAIO_HIT_PONTA = 12;
const TOLERANCIA_FIO_PONTA = 10;
const MAX_AMOSTRAS = 120;

const COR_PONTA_VERMELHA = '#e03e36';
const COR_PONTA_PRETA = '#222222';

/** Histórico transitório de amostras por id de medidor. */
const historicoOsciloscopio = new Map();

/** Preferências transitórias de visualização por id de medidor. */
const configOsciloscopio = new Map();

/* ===== UTILITÁRIOS DE FORMATAÇÃO ===== */

export function formatarTensao(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '--- V';
  const abs = Math.abs(v);
  if (abs > 0 && abs < 1e-3) return `${(v * 1e6).toFixed(1)} µV`;
  if (abs > 0 && abs < 1) return `${(v * 1e3).toFixed(1)} mV`;
  if (abs >= 1000) return `${(v / 1e3).toFixed(2)} kV`;
  return `${v.toFixed(2)} V`;
}

export function formatarCorrente(i) {
  if (i === null || i === undefined || !Number.isFinite(i)) return '--- A';
  const abs = Math.abs(i);
  if (abs === 0) return '0.00 mA';
  if (abs < 1e-6) return `${(i * 1e9).toFixed(1)} nA`;
  if (abs < 1e-3) return `${(i * 1e6).toFixed(1)} µA`;
  if (abs < 1) return `${(i * 1e3).toFixed(2)} mA`;
  return `${i.toFixed(3)} A`;
}

export function formatarResistencia(r) {
  if (r === null || r === undefined) return '--- Ω';
  if (r === Infinity || r >= 1e9) return '∞ Ω';
  if (!Number.isFinite(r) || r < 0) return '--- Ω';
  if (r >= 1e6) return `${(r / 1e6).toFixed(2)} MΩ`;
  if (r >= 1e3) return `${(r / 1e3).toFixed(2)} kΩ`;
  if (r < 0.01) return '< 0.01 Ω';
  return `${r.toFixed(r < 10 ? 2 : 1)} Ω`;
}

/* ===== GEOMETRIA DO MEDIDOR E PONTAS ===== */

export function garantirPontasMedidor(comp) {
  if (!comp || comp.tipo !== 'MEDIDOR') return null;
  if (!comp.propriedades) comp.propriedades = {};
  const dim = comp.dimensoes || DIMENSOES_MEDIDOR;

  if (!comp.propriedades.pontaPreta
    || !Number.isFinite(comp.propriedades.pontaPreta.x)
    || !Number.isFinite(comp.propriedades.pontaPreta.y)) {
    comp.propriedades.pontaPreta = {
      x: Math.round(comp.x + dim.w * 0.26),
      y: Math.round(comp.y + dim.h + 44),
    };
  }
  if (!comp.propriedades.pontaVermelha
    || !Number.isFinite(comp.propriedades.pontaVermelha.x)
    || !Number.isFinite(comp.propriedades.pontaVermelha.y)) {
    comp.propriedades.pontaVermelha = {
      x: Math.round(comp.x + dim.w * 0.74),
      y: Math.round(comp.y + dim.h + 44),
    };
  }
  return {
    preta: comp.propriedades.pontaPreta,
    vermelha: comp.propriedades.pontaVermelha,
  };
}

function localParaMundo(comp, lx, ly) {
  const dim = comp.dimensoes || DIMENSOES_MEDIDOR;
  const cx = comp.x + dim.w / 2;
  const cy = comp.y + dim.h / 2;
  const rad = ((comp.rotacao || 0) * Math.PI) / 180;
  const dx = lx - dim.w / 2;
  const dy = ly - dim.h / 2;
  return {
    x: cx + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: cy + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

function mundoParaLocal(comp, x, y) {
  const dim = comp.dimensoes || DIMENSOES_MEDIDOR;
  const cx = comp.x + dim.w / 2;
  const cy = comp.y + dim.h / 2;
  const rad = -((comp.rotacao || 0) * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  return {
    x: dim.w / 2 + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: dim.h / 2 + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

export function obterBornesMedidor(comp) {
  const dim = comp.dimensoes || DIMENSOES_MEDIDOR;
  const yBorne = dim.h - 14;
  return {
    preta: localParaMundo(comp, dim.w * 0.28, yBorne),
    vermelha: localParaMundo(comp, dim.w * 0.54, yBorne),
  };
}

export function obterRetanguloBotaoExpansao(dim = DIMENSOES_MEDIDOR) {
  const tamanho = 20;
  const margem = 6;
  return {
    x: dim.w - tamanho - margem,
    y: dim.h - tamanho - margem,
    w: tamanho,
    h: tamanho,
  };
}

export function pontoNoBotaoExpansaoMedidor(comp, x, y) {
  if (!comp || comp.tipo !== 'MEDIDOR') return false;
  const dim = comp.dimensoes || DIMENSOES_MEDIDOR;
  const local = mundoParaLocal(comp, x, y);
  const btn = obterRetanguloBotaoExpansao(dim);
  const pad = 3;
  return (
    local.x >= btn.x - pad
    && local.x <= btn.x + btn.w + pad
    && local.y >= btn.y - pad
    && local.y <= btn.y + btn.h + pad
  );
}

export function botaoExpansaoMedidorEm(circuito, x, y) {
  if (!circuito?.componentes) return null;
  for (let i = circuito.componentes.length - 1; i >= 0; i--) {
    const comp = circuito.componentes[i];
    if (comp.tipo !== 'MEDIDOR') continue;
    if (pontoNoBotaoExpansaoMedidor(comp, x, y)) return comp;
  }
  return null;
}

export function pontaMedidorEm(circuito, x, y, raio = RAIO_HIT_PONTA) {
  if (!circuito?.componentes) return null;
  for (let i = circuito.componentes.length - 1; i >= 0; i--) {
    const comp = circuito.componentes[i];
    if (comp.tipo !== 'MEDIDOR') continue;
    const pontas = garantirPontasMedidor(comp);
    if (!pontas) continue;

    // Verifica ponta vermelha primeiro, depois preta
    if (Math.hypot(x - pontas.vermelha.x, y - pontas.vermelha.y) <= raio) {
      return { componente: comp, ponta: 'vermelha', pos: pontas.vermelha };
    }
    if (Math.hypot(x - pontas.preta.x, y - pontas.preta.y) <= raio) {
      return { componente: comp, ponta: 'preta', pos: pontas.preta };
    }
  }
  return null;
}

/* ===== DETECÇÃO DE CONTATO ===== */

function circuitoSemMedidores(circuito) {
  return {
    ...circuito,
    componentes: (circuito.componentes || []).filter((c) => c.tipo !== 'MEDIDOR'),
  };
}

function pinoMaisProximoDoPonto(comp, x, y) {
  const pinos = obterPinosAtivosComponente(comp);
  if (!pinos.length) return null;
  const dim = comp.dimensoes || obterDimensoesComponente(comp.tipo, comp.propriedades);
  const cx = comp.x + dim.w / 2;
  const cy = comp.y + dim.h / 2;
  const rad = ((comp.rotacao || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  let melhor = pinos[0];
  let menorDist = Infinity;
  for (const pino of pinos) {
    const px = cx + pino.x * cos - pino.y * sin;
    const py = cy + pino.x * sin + pino.y * cos;
    const d = Math.hypot(x - px, y - py);
    if (d < menorDist) {
      menorDist = d;
      melhor = pino;
    }
  }
  return melhor;
}

/**
 * Detecta se uma ponta de prova em (x, y) está acima de um pino, fio ou componente.
 */
export function detectarAlvoPonta(circuito, x, y) {
  if (!circuito) return { conectado: false };
  const filtrado = circuitoSemMedidores(circuito);

  // 1. Pino de componente
  const pinoHit = pinoEm(filtrado, x, y);
  if (pinoHit) {
    return {
      conectado: true,
      tipo: 'pino',
      componente: pinoHit.componente,
      pino: pinoHit.pino,
      chaveNo: `${pinoHit.componente.id}:${pinoHit.pino.id}`,
    };
  }

  // 2. Fio
  const fioHit = fioEm(filtrado, x, y);
  if (fioHit) {
    const compOrigem = filtrado.componentes.find((c) => c.id === fioHit.origem.componente) || null;
    const compDestino = filtrado.componentes.find((c) => c.id === fioHit.destino.componente) || null;
    return {
      conectado: true,
      tipo: 'fio',
      fio: fioHit,
      componenteOrigem: compOrigem,
      componenteDestino: compDestino,
      chaveNo: `${fioHit.origem.componente}:${fioHit.origem.pino}`,
    };
  }

  // 3. Corpo de componente
  const compHit = componenteEm(filtrado, x, y);
  if (compHit) {
    const pinoProx = pinoMaisProximoDoPonto(compHit, x, y);
    return {
      conectado: true,
      tipo: 'componente',
      componente: compHit,
      pino: pinoProx,
      chaveNo: pinoProx ? `${compHit.id}:${pinoProx.id}` : null,
    };
  }

  return { conectado: false };
}

/* ===== CÁLCULO ELÉTRICO ===== */

function resistenciaPropriaComponente(comp, pinoAId = null, pinoBId = null) {
  if (!comp) return null;
  if (comp.tipo === 'RESISTOR') {
    const r = Number(comp.propriedades?.resistencia ?? comp.propriedades?.valor ?? 1000);
    return Number.isFinite(r) && r > 0 ? r : 1000;
  }
  if (comp.tipo === 'FUSIVEL') {
    return comp.propriedades?.queimado === true
      ? Infinity
      : Math.max(Number(comp.propriedades?.resistencia ?? 0.01), 0.001);
  }
  if (comp.tipo === 'POTENCIOMETRO') {
    const total = Math.max(Number(comp.propriedades?.resistencia ?? 10000), 1);
    const pos = Math.max(0, Math.min(1, Number(comp.propriedades?.posicao ?? 0.5)));
    if ((pinoAId === 'p1' && pinoBId === 'p3') || (pinoAId === 'p3' && pinoBId === 'p1')) {
      return Math.max(total * pos, 0.01);
    }
    if ((pinoAId === 'p2' && pinoBId === 'p3') || (pinoAId === 'p3' && pinoBId === 'p2')) {
      return Math.max(total * (1 - pos), 0.01);
    }
    return total;
  }
  if (comp.tipo === 'LDR') {
    const luz = Number(comp.propriedades?.luzAmbiente ?? 0.5);
    const rClaro = Number(comp.propriedades?.resistenciaClaro ?? 1000);
    const rEscuro = Number(comp.propriedades?.resistenciaEscuro ?? 1000000);
    return rEscuro + (rClaro - rEscuro) * luz;
  }
  if (comp.tipo === 'TERMISTOR') {
    const temp = Number(comp.propriedades?.temperatura ?? 25);
    const rNom = Number(comp.propriedades?.resistenciaNominal ?? 10000);
    const b = Number(comp.propriedades?.coeficiente ?? 3950);
    const tK = temp + 273.15;
    const t0 = 298.15;
    return rNom * Math.exp(b * (1 / tK - 1 / t0));
  }
  if (comp.tipo === 'CHAVE' || comp.tipo === 'CHAVE_SIMPLES') {
    return comp.propriedades?.fechada === true ? 0.001 : Infinity;
  }
  if (comp.tipo === 'BOTAO') {
    return comp.propriedades?.pressionado === true ? 0.001 : Infinity;
  }
  if (comp.tipo === 'CHAVE_CONTROLADA') {
    return comp.estado?.condutora === true ? 0.001 : Infinity;
  }
  return null;
}

function obterTensaoNo(resultado, chaveNo) {
  if (!resultado?.tensoes || !chaveNo) return null;
  const valor = resultado.tensoes[chaveNo];
  return valor !== null && valor !== undefined && Number.isFinite(valor) ? valor : null;
}

function componentesConectadosAoAlvo(circuito, alvo) {
  if (!alvo?.conectado) return [];
  if (alvo.tipo === 'pino' || alvo.tipo === 'componente') {
    const lista = alvo.componente ? [alvo.componente] : [];
    // Também inclui componentes ligados por fio a esse pino
    if (alvo.pino && alvo.componente) {
      for (const fio of circuito.fios || []) {
        if (fio.origem.componente === alvo.componente.id && fio.origem.pino === alvo.pino.id) {
          const outro = circuito.componentes.find((c) => c.id === fio.destino.componente);
          if (outro && outro.tipo !== 'NO' && outro.tipo !== 'GND' && outro.tipo !== 'MEDIDOR') lista.push(outro);
        } else if (fio.destino.componente === alvo.componente.id && fio.destino.pino === alvo.pino.id) {
          const outro = circuito.componentes.find((c) => c.id === fio.origem.componente);
          if (outro && outro.tipo !== 'NO' && outro.tipo !== 'GND' && outro.tipo !== 'MEDIDOR') lista.push(outro);
        }
      }
    }
    return lista;
  }
  if (alvo.tipo === 'fio') {
    return [alvo.componenteOrigem, alvo.componenteDestino].filter(
      (c) => c && c.tipo !== 'NO' && c.tipo !== 'GND' && c.tipo !== 'MEDIDOR'
    );
  }
  return [];
}

function encontrarComponenteComum(circuito, alvoV, alvoP) {
  // Caso direto: ambas as pontas estão diretamente sobre o mesmo componente
  if (alvoV.componente && alvoP.componente && alvoV.componente.id === alvoP.componente.id) {
    return alvoV.componente;
  }
  // Caso por fios/pinos: ambas as pontas tocam terminais (ou fios ligados aos terminais) de um mesmo componente
  const compsV = componentesConectadosAoAlvo(circuito, alvoV);
  const compsP = componentesConectadosAoAlvo(circuito, alvoP);
  for (const cV of compsV) {
    if (cV.tipo === 'NO' || cV.tipo === 'GND') continue;
    if (compsP.some((cP) => cP.id === cV.id)) {
      return cV;
    }
  }
  return null;
}

function correnteDoAlvo(circuito, alvo, resultado) {
  if (!resultado || !alvo?.conectado) return null;
  if (alvo.componente && alvo.componente.tipo !== 'NO' && alvo.componente.tipo !== 'GND') {
    const i = correnteEm(resultado, alvo.componente.id);
    if (Number.isFinite(i)) return i;
  }
  if (alvo.tipo === 'fio') {
    for (const c of [alvo.componenteOrigem, alvo.componenteDestino]) {
      if (!c || c.tipo === 'NO' || c.tipo === 'GND') continue;
      const i = correnteEm(resultado, c.id);
      if (Number.isFinite(i) && Math.abs(i) > 1e-12) return i;
    }
    // Se ambos forem 0 mas válidos
    for (const c of [alvo.componenteOrigem, alvo.componenteDestino]) {
      if (!c || c.tipo === 'NO' || c.tipo === 'GND') continue;
      return correnteEm(resultado, c.id);
    }
  }
  return null;
}

function calcularResistenciaPorOhm(tensao, corrente, medidor, chaveAlvos) {
  if (tensao === null || corrente === null) return null;
  if (Math.abs(corrente) > 1e-9) {
    const r = Math.abs(tensao / corrente);
    if (medidor && Number.isFinite(r)) {
      medidor._ultimaResistencia = { chave: chaveAlvos, valor: r };
    }
    return r;
  }
  // Cruzamento por zero em AC (0 V / 0 A): mantém a última resistência válida do mesmo par de pontos
  if (Math.abs(tensao) < 1e-3 && medidor?._ultimaResistencia?.chave === chaveAlvos) {
    return medidor._ultimaResistencia.valor;
  }
  return Infinity;
}

/**
 * Calcula as leituras de V, I e R para um medidor com base na posição atual
 * das suas duas pontas de prova e no resultado da simulação.
 */
export function calcularLeituraMedidor(circuito, medidor, resultado, simulando) {
  const pontas = garantirPontasMedidor(medidor);
  if (!pontas) {
    return {
      tensao: null,
      corrente: null,
      resistencia: null,
      contatoVermelho: false,
      contatoPreto: false,
      alvoVermelho: { conectado: false },
      alvoPreto: { conectado: false },
    };
  }

  const alvoV = detectarAlvoPonta(circuito, pontas.vermelha.x, pontas.vermelha.y);
  const alvoP = detectarAlvoPonta(circuito, pontas.preta.x, pontas.preta.y);

  const contatoVermelho = alvoV.conectado;
  const contatoPreto = alvoP.conectado;
  const chaveAlvos = `${alvoV.chaveNo || ''}|${alvoP.chaveNo || ''}`;
  if (!contatoVermelho || !contatoPreto) {
    delete medidor._ultimaResistencia;
  }

  let tensao = null;
  let corrente = null;
  let resistencia = null;

  const compComum = (contatoVermelho && contatoPreto)
    ? encontrarComponenteComum(circuito, alvoV, alvoP)
    : null;

  if (simulando && resultado) {
    if (contatoVermelho && contatoPreto) {
      // Caso especial: ambas as pontas sobre o corpo do mesmo componente de 2 pinos
      if (
        compComum
        && compComum.pinos?.length >= 2
        && alvoV.tipo === 'componente'
        && alvoP.tipo === 'componente'
        && alvoV.pino?.id === alvoP.pino?.id
      ) {
        const v1 = obterTensaoNo(resultado, `${compComum.id}:${compComum.pinos[0].id}`);
        const v2 = obterTensaoNo(resultado, `${compComum.id}:${compComum.pinos[1].id}`);
        if (v1 !== null && v2 !== null) tensao = v1 - v2;
      } else {
        const vPos = obterTensaoNo(resultado, alvoV.chaveNo);
        const vNeg = obterTensaoNo(resultado, alvoP.chaveNo);
        if (vPos !== null && vNeg !== null) {
          tensao = vPos - vNeg;
        }
      }

      if (compComum) {
        corrente = correnteEm(resultado, compComum.id);
        const rProp = resistenciaPropriaComponente(
          compComum,
          alvoV.componente?.id === compComum.id ? alvoV.pino?.id : null,
          alvoP.componente?.id === compComum.id ? alvoP.pino?.id : null
        );
        if (rProp !== null) {
          resistencia = rProp;
        } else if (tensao !== null && corrente !== null) {
          resistencia = calcularResistenciaPorOhm(tensao, corrente, medidor, chaveAlvos);
        }
      } else {
        // Pontas em nós diferentes do circuito
        const iV = correnteDoAlvo(circuito, alvoV, resultado);
        const iP = correnteDoAlvo(circuito, alvoP, resultado);
        corrente = iV !== null && Math.abs(iV) > 1e-12 ? iV : (iP ?? iV);

        if (tensao !== null && corrente !== null) {
          resistencia = calcularResistenciaPorOhm(tensao, corrente, medidor, chaveAlvos);
        }
      }
    } else if (contatoVermelho || contatoPreto) {
      // Apenas uma ponta encostada: mostra referência útil em relação ao GND ou do componente
      const alvoUnico = contatoVermelho ? alvoV : alvoP;
      const sinal = contatoVermelho ? 1 : -1;

      if (alvoUnico.tipo === 'componente' && alvoUnico.componente?.pinos?.length >= 2) {
        const c = alvoUnico.componente;
        const v1 = obterTensaoNo(resultado, `${c.id}:${c.pinos[0].id}`);
        const v2 = obterTensaoNo(resultado, `${c.id}:${c.pinos[1].id}`);
        if (v1 !== null && v2 !== null) tensao = (v1 - v2) * sinal;
        corrente = correnteEm(resultado, c.id);
        const rProp = resistenciaPropriaComponente(c);
        resistencia = rProp !== null
          ? rProp
          : (tensao !== null && Math.abs(corrente) > 1e-12 ? Math.abs(tensao / corrente) : null);
      } else {
        const vNo = obterTensaoNo(resultado, alvoUnico.chaveNo);
        if (vNo !== null) tensao = vNo * sinal;
        corrente = correnteDoAlvo(circuito, alvoUnico, resultado);
        if (alvoUnico.componente) {
          resistencia = resistenciaPropriaComponente(alvoUnico.componente);
        }
      }
    }
  } else {
    // Circuito não está simulando: ohmímetro passivo quando medindo componente passivo
    if (compComum) {
      resistencia = resistenciaPropriaComponente(
        compComum,
        alvoV.componente?.id === compComum.id ? alvoV.pino?.id : null,
        alvoP.componente?.id === compComum.id ? alvoP.pino?.id : null
      );
    } else if (contatoVermelho && !contatoPreto && alvoV.componente) {
      resistencia = resistenciaPropriaComponente(alvoV.componente);
    } else if (contatoPreto && !contatoVermelho && alvoP.componente) {
      resistencia = resistenciaPropriaComponente(alvoP.componente);
    }
  }

  return {
    tensao,
    corrente,
    resistencia,
    contatoVermelho,
    contatoPreto,
    alvoVermelho: alvoV,
    alvoPreto: alvoP,
    componenteMedido: compComum || (contatoVermelho ? alvoV.componente : alvoP.componente) || null,
  };
}

/* ===== RENDERIZAÇÃO DO COMPONENTE NO CANVAS ===== */

/**
 * Desenha o corpo do Medidor em coordenadas locais (0..w, 0..h).
 */
export function desenharMEDIDOR(ctx, comp, x, y, w, h) {
  const leitura = comp._leituraMedidor || {
    tensao: null,
    corrente: null,
    resistencia: null,
    contatoVermelho: false,
    contatoPreto: false,
  };

  ctx.save();
  ctx.translate(x, y);

  // Carcaça externa estilo multímetro técnico
  const r = 10;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.fillStyle = '#2d333b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1c2128';
  ctx.stroke();

  // Faixa superior decorativa (amarelo-âmbar técnico)
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, 15, [8, 8, 2, 2]);
  ctx.fillStyle = '#eab308';
  ctx.fill();

  ctx.fillStyle = '#1c2128';
  ctx.font = '800 8px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MEDIDOR', 8, 10);

  // Indicadores de contato das pontas no topo direito
  const yInd = 9.5;
  // Bolinha preta
  ctx.beginPath();
  ctx.arc(w - 22, yInd, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#1f2328';
  ctx.fill();
  if (leitura.contatoPreto) {
    ctx.beginPath();
    ctx.arc(w - 22, yInd, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  // Bolinha vermelha
  ctx.beginPath();
  ctx.arc(w - 11, yInd, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = COR_PONTA_VERMELHA;
  ctx.fill();
  if (leitura.contatoVermelho) {
    ctx.beginPath();
    ctx.arc(w - 11, yInd, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  // Visor LCD escuro
  const lcdX = 7;
  const lcdY = 21;
  const lcdW = w - 14;
  const lcdH = 58;
  ctx.beginPath();
  ctx.roundRect(lcdX, lcdY, lcdW, lcdH, 6);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#374151';
  ctx.stroke();

  // Linhas de leitura direta: V, I, R
  const linhas = [
    { rotulo: 'V', valor: formatarTensao(leitura.tensao), cor: '#facc15' },
    { rotulo: 'I', valor: formatarCorrente(leitura.corrente), cor: '#38bdf8' },
    { rotulo: 'R', valor: formatarResistencia(leitura.resistencia), cor: '#4ade80' },
  ];

  const passoY = lcdH / 3;
  linhas.forEach((linha, idx) => {
    const cy = lcdY + passoY * idx + passoY / 2;

    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(lcdX + 5, lcdY + passoY * idx);
      ctx.lineTo(lcdX + lcdW - 5, lcdY + passoY * idx);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = linha.cor;
    ctx.fillText(linha.rotulo, lcdX + 7, cy);

    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(linha.valor, lcdX + lcdW - 7, cy);
  });

  // Bornes inferiores (preto − e vermelho +)
  const yBorne = h - 14;
  const xPreto = w * 0.28;
  const xVermelho = w * 0.54;

  // Borne preto (−)
  ctx.beginPath();
  ctx.arc(xPreto, yBorne, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#111317';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#6e7681';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(xPreto, yBorne, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#9ca3af';
  ctx.fill();

  ctx.font = '700 8px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('−', xPreto - 9, yBorne);

  // Borne vermelho (+)
  ctx.beginPath();
  ctx.arc(xVermelho, yBorne, 6, 0, Math.PI * 2);
  ctx.fillStyle = COR_PONTA_VERMELHA;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fca5a5';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(xVermelho, yBorne, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#fee2e2';
  ctx.fill();

  ctx.font = '700 8px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('+', xVermelho - 9, yBorne);

  // Pequeno botão de expansão no canto inferior direito (abre o osciloscópio)
  const btn = obterRetanguloBotaoExpansao({ w, h });
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 5);
  ctx.fillStyle = '#3b424c';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#53b588';
  ctx.stroke();

  // Ícone de expansão (setas diagonais ⤢)
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const bx1 = btn.x + 4.5;
  const by1 = btn.y + 4.5;
  const bx2 = btn.x + btn.w - 4.5;
  const by2 = btn.y + btn.h - 4.5;

  // Seta superior direita
  ctx.beginPath();
  ctx.moveTo(bx2 - 4, by1);
  ctx.lineTo(bx2, by1);
  ctx.lineTo(bx2, by1 + 4);
  ctx.moveTo(bx2, by1);
  ctx.lineTo(bx2 - 4.5, by1 + 4.5);
  ctx.stroke();

  // Seta inferior esquerda
  ctx.beginPath();
  ctx.moveTo(bx1 + 4, by2);
  ctx.lineTo(bx1, by2);
  ctx.lineTo(bx1, by2 - 4);
  ctx.moveTo(bx1, by2);
  ctx.lineTo(bx1 + 4.5, by2 - 4.5);
  ctx.stroke();

  ctx.restore();
}

/**
 * Desenha os cabos flexíveis e as duas pontas de prova de todos os medidores.
 * As pontas ficam com miolo branco quando acima de um fio/pino/componente.
 */
export function desenharCabosMedidores(ctx, circuito, view, resultado, simulando) {
  if (!circuito?.componentes?.length) return;
  const offX = view.offsetOrigemX || 0;
  const tela = (p) => ({
    x: p.x * view.zoom + view.panX + offX,
    y: p.y * view.zoom + view.panY,
  });

  for (const comp of circuito.componentes) {
    if (comp.tipo !== 'MEDIDOR') continue;
    const pontas = garantirPontasMedidor(comp);
    if (!pontas) continue;

    const leitura = comp._leituraMedidor || calcularLeituraMedidor(circuito, comp, resultado, simulando);
    const bornes = obterBornesMedidor(comp);

    const pares = [
      {
        origem: bornes.preta,
        destino: pontas.preta,
        cor: COR_PONTA_PRETA,
        conectado: leitura.contatoPreto,
      },
      {
        origem: bornes.vermelha,
        destino: pontas.vermelha,
        cor: COR_PONTA_VERMELHA,
        conectado: leitura.contatoVermelho,
      },
    ];

    for (const par of pares) {
      const p1 = tela(par.origem);
      const p2 = tela(par.destino);
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const caimento = Math.min(60 * view.zoom, Math.max(18 * view.zoom, dist * 0.25));

      const cp1 = { x: p1.x, y: p1.y + caimento };
      const cp2 = { x: p2.x, y: p2.y + caimento * 0.45 };

      // Sombra sutil no cabo
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, p2.x, p2.y);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = Math.max(2, 3.2 * view.zoom);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Cabo colorido
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, p2.x, p2.y);
      ctx.strokeStyle = par.cor;
      ctx.lineWidth = Math.max(1.5, 2.2 * view.zoom);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Pontinha da ponta de prova (como um nó; miolo branco quando conectada)
      const raio = RAIO_PONTA * view.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, raio, 0, Math.PI * 2);
      ctx.fillStyle = par.cor;
      ctx.fill();
      ctx.lineWidth = Math.max(1, 1.5 * view.zoom);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      if (par.conectado) {
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, raio * 0.48, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/* ===== INTERAÇÃO DAS PONTAS E BOTÃO DE EXPANSÃO ===== */

export function configurarMedidores(canvas, estado, aoMudar) {
  const el = canvas.elemento;
  let pontaArrastando = null; // { comp, ponta: 'vermelha' | 'preta', posInicial }

  function telaParaMundo(e) {
    const rect = el.getBoundingClientRect();
    return canvas.telaParaMundo(e.clientX - rect.left, e.clientY - rect.top);
  }

  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.shiftKey) return;
    const mundo = telaParaMundo(e);

    // 1. Ponta de prova sob o cursor → arrastar ponta livremente
    const hitPonta = pontaMedidorEm(estado.circuito, mundo.x, mundo.y);
    if (hitPonta) {
      pontaArrastando = {
        comp: hitPonta.componente,
        ponta: hitPonta.ponta,
        posInicial: { x: hitPonta.pos.x, y: hitPonta.pos.y },
        moveu: false,
      };
      el.style.cursor = 'grabbing';
      e.stopPropagation();
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }

    // 2. Botão de expansão no canto inferior direito do medidor → abre osciloscópio
    const medidorBotao = botaoExpansaoMedidorEm(estado.circuito, mundo.x, mundo.y);
    if (medidorBotao) {
      estado.abrirPopupEntidade?.('osciloscopio', medidorBotao.id);
      e.stopPropagation();
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
  }, true);

  function moverPonta(e) {
    const mundo = telaParaMundo(e);
    if (pontaArrastando) {
      const chave = pontaArrastando.ponta === 'vermelha' ? 'pontaVermelha' : 'pontaPreta';
      pontaArrastando.comp.propriedades[chave] = {
        x: Math.round(mundo.x),
        y: Math.round(mundo.y),
      };
      if (Math.hypot(
        mundo.x - pontaArrastando.posInicial.x,
        mundo.y - pontaArrastando.posInicial.y
      ) > 2) {
        pontaArrastando.moveu = true;
      }
      aoMudar();
      return;
    }

    // Feedback de cursor quando paira sobre ponta ou botão de expansão
    if (pontaMedidorEm(estado.circuito, mundo.x, mundo.y)) {
      el.style.cursor = 'grab';
    } else if (botaoExpansaoMedidorEm(estado.circuito, mundo.x, mundo.y)) {
      el.style.cursor = 'pointer';
    }
  }

  function soltarPonta() {
    if (!pontaArrastando) return;
    const moveu = pontaArrastando.moveu;
    pontaArrastando = null;
    el.style.cursor = 'default';
    if (moveu) {
      registrar(estado.circuito, 'mover ponta', true);
      aoMudar();
    }
  }

  el.addEventListener('mousemove', moverPonta);
  window.addEventListener('mousemove', (e) => {
    if (pontaArrastando && e.target !== el) moverPonta(e);
  });
  window.addEventListener('mouseup', soltarPonta);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pontaArrastando) {
      const chave = pontaArrastando.ponta === 'vermelha' ? 'pontaVermelha' : 'pontaPreta';
      pontaArrastando.comp.propriedades[chave] = { ...pontaArrastando.posInicial };
      pontaArrastando = null;
      el.style.cursor = 'default';
      aoMudar();
    }
  });
}

/* ===== OSCILOSCÓPIO: AMOSTRAGEM E POP-UP ===== */

export function obterConfigOsciloscopio(compId) {
  if (!configOsciloscopio.has(compId)) {
    configOsciloscopio.set(compId, {
      mostrarV: true,
      mostrarI: true,
      mostrarR: true,
      pausado: false,
    });
  }
  return configOsciloscopio.get(compId);
}

export function limparHistoricoOsciloscopio(compId) {
  if (compId) {
    historicoOsciloscopio.delete(compId);
  } else {
    historicoOsciloscopio.clear();
  }
}

export function obterAmostrasOsciloscopio(compId) {
  return historicoOsciloscopio.get(compId) || [];
}

/**
 * Registra uma amostra atual das leituras para cada medidor do circuito.
 */
export function registrarAmostrasMedidores(circuito, resultado, simulando) {
  if (!circuito?.componentes) return;
  const agora = Date.now();

  for (const comp of circuito.componentes) {
    if (comp.tipo !== 'MEDIDOR') continue;
    const leitura = calcularLeituraMedidor(circuito, comp, resultado, simulando);
    comp._leituraMedidor = leitura;

    const cfg = obterConfigOsciloscopio(comp.id);
    if (cfg.pausado) continue;

    let lista = historicoOsciloscopio.get(comp.id);
    if (!lista) {
      lista = [];
      historicoOsciloscopio.set(comp.id, lista);
    }

    lista.push({
      t: agora,
      v: leitura.tensao,
      i: leitura.corrente,
      r: Number.isFinite(leitura.resistencia) ? leitura.resistencia : null,
    });
    if (lista.length > MAX_AMOSTRAS) {
      lista.splice(0, lista.length - MAX_AMOSTRAS);
    }
  }
}

function desenharGraficoOsciloscopio(canvasEl, amostras, cfg, leitura) {
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const largura = canvasEl.clientWidth || 440;
  const altura = canvasEl.clientHeight || 240;
  if (canvasEl.width !== Math.round(largura * dpr) || canvasEl.height !== Math.round(altura * dpr)) {
    canvasEl.width = Math.round(largura * dpr);
    canvasEl.height = Math.round(altura * dpr);
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Fundo escuro estilo osciloscópio
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, largura, altura);

  const canais = [];
  if (cfg.mostrarV) {
    canais.push({
      chave: 'v',
      rotulo: 'Tensão',
      cor: '#facc15',
      glow: 'rgba(250, 204, 21, 0.35)',
      formatar: formatarTensao,
      atual: leitura?.tensao,
    });
  }
  if (cfg.mostrarI) {
    canais.push({
      chave: 'i',
      rotulo: 'Corrente',
      cor: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.35)',
      formatar: formatarCorrente,
      atual: leitura?.corrente,
    });
  }
  if (cfg.mostrarR) {
    canais.push({
      chave: 'r',
      rotulo: 'Resistência',
      cor: '#4ade80',
      glow: 'rgba(74, 222, 128, 0.35)',
      formatar: formatarResistencia,
      atual: leitura?.resistencia,
    });
  }

  if (canais.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ative pelo menos um canal (V, I ou R) acima.', largura / 2, altura / 2);
    ctx.restore();
    return;
  }

  const margemEsq = 66;
  const margemDir = 10;
  const plotW = Math.max(40, largura - margemEsq - margemDir);
  const faixaH = altura / canais.length;

  canais.forEach((canal, idx) => {
    const top = idx * faixaH;
    const padTop = 18;
    const padBot = 10;
    const hUtil = Math.max(24, faixaH - padTop - padBot);

    // Separador entre trilhas
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.lineTo(largura, top);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Grade do osciloscópio (vertical e horizontal)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    const cols = 8;
    for (let c = 0; c <= cols; c++) {
      const gx = margemEsq + (plotW * c) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, top + padTop);
      ctx.lineTo(gx, top + padTop + hUtil);
      ctx.stroke();
    }
    for (let r = 0; r <= 2; r++) {
      const gy = top + padTop + (hUtil * r) / 2;
      ctx.beginPath();
      ctx.moveTo(margemEsq, gy);
      ctx.lineTo(margemEsq + plotW, gy);
      ctx.stroke();
    }

    // Calcula escala automática da faixa
    const valores = amostras
      .map((a) => a[canal.chave])
      .filter((val) => val !== null && val !== undefined && Number.isFinite(val));

    let minVal = 0;
    let maxVal = 1;
    if (valores.length > 0) {
      const minA = Math.min(...valores);
      const maxA = Math.max(...valores);
      const limiarConstante = Math.max(1e-6, Math.max(Math.abs(minA), Math.abs(maxA)) * 0.005);
      if (Math.abs(maxA - minA) <= limiarConstante) {
        const centro = (minA + maxA) / 2;
        const span = Math.max(Math.abs(centro) * 0.25, canal.chave === 'i' ? 1e-3 : 1);
        minVal = canal.chave === 'r' ? Math.max(0, centro - span) : centro - span;
        maxVal = centro + span;
      } else {
        const margem = (maxA - minA) * 0.15;
        minVal = canal.chave === 'r' ? Math.max(0, minA - margem) : minA - margem;
        maxVal = maxA + margem;
      }
    }

    // Rótulo do canal e escala Y
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = canal.cor;
    ctx.fillText(canal.rotulo, 8, top + 4);

    ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(canal.formatar(maxVal), margemEsq - 5, top + padTop - 2);

    ctx.textBaseline = 'bottom';
    ctx.fillText(canal.formatar(minVal), margemEsq - 5, top + padTop + hUtil + 2);

    // Linha de zero se estiver dentro do intervalo
    if (minVal < 0 && maxVal > 0) {
      const yZero = top + padTop + hUtil * (1 - (0 - minVal) / (maxVal - minVal));
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.moveTo(margemEsq, yZero);
      ctx.lineTo(margemEsq + plotW, yZero);
      ctx.stroke();
      ctx.restore();
    }

    // Traçado da onda
    if (amostras.length > 0) {
      ctx.save();
      ctx.strokeStyle = canal.cor;
      ctx.lineWidth = 2;
      ctx.shadowColor = canal.glow;
      ctx.shadowBlur = 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      let iniciou = false;
      const denom = Math.max(MAX_AMOSTRAS - 1, 1);
      const offsetX = MAX_AMOSTRAS - amostras.length;

      for (let k = 0; k < amostras.length; k++) {
        const val = amostras[k][canal.chave];
        if (val === null || val === undefined || !Number.isFinite(val)) {
          iniciou = false;
          continue;
        }
        const px = margemEsq + ((offsetX + k) / denom) * plotW;
        const norm = (val - minVal) / Math.max(maxVal - minVal, 1e-12);
        const py = top + padTop + hUtil * (1 - Math.max(0, Math.min(1, norm)));
        if (!iniciou) {
          ctx.moveTo(px, py);
          iniciou = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  });

  ctx.restore();
}

/**
 * Monta o conteúdo do pop-up de osciloscópio para um medidor específico.
 */
export function montarCorpoOsciloscopio(corpo, comp, estado) {
  corpo.innerHTML = '';
  const cfg = obterConfigOsciloscopio(comp.id);
  const leitura = calcularLeituraMedidor(
    estado.circuito,
    comp,
    estado.resultado,
    estado.simulando
  );
  comp._leituraMedidor = leitura;

  const wrap = document.createElement('div');
  wrap.className = 'osc-wrap';
  wrap.dataset.medidorId = comp.id;

  // Status das pontas + modo
  const barraStatus = document.createElement('div');
  barraStatus.className = 'osc-status';
  barraStatus.innerHTML = `
    <span class="osc-probe-pill" data-role="probe-preta">
      <span class="osc-probe-dot preta ${leitura.contatoPreto ? 'conectado' : ''}"></span>
      Preta (−)
    </span>
    <span class="osc-probe-pill" data-role="probe-vermelha">
      <span class="osc-probe-dot vermelha ${leitura.contatoVermelho ? 'conectado' : ''}"></span>
      Vermelha (+)
    </span>
    <span class="osc-sim-badge ${estado.simulando ? 'ativo' : ''}" data-role="sim-badge">
      ${estado.simulando ? 'Monitorando' : 'Simulação parada'}
    </span>
  `;
  wrap.appendChild(barraStatus);

  // Cards de leituras diretas
  const cards = document.createElement('div');
  cards.className = 'osc-leituras';
  cards.innerHTML = `
    <div class="osc-card osc-card-v">
      <span class="osc-card-label">Tensão (V)</span>
      <strong class="osc-card-valor" data-role="val-v">${formatarTensao(leitura.tensao)}</strong>
    </div>
    <div class="osc-card osc-card-i">
      <span class="osc-card-label">Corrente (I)</span>
      <strong class="osc-card-valor" data-role="val-i">${formatarCorrente(leitura.corrente)}</strong>
    </div>
    <div class="osc-card osc-card-r">
      <span class="osc-card-label">Resistência (R)</span>
      <strong class="osc-card-valor" data-role="val-r">${formatarResistencia(leitura.resistencia)}</strong>
    </div>
  `;
  wrap.appendChild(cards);

  // Barra de controles dos canais
  const controles = document.createElement('div');
  controles.className = 'osc-controles';

  const criarToggle = (texto, chaveCfg, classeCor) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `osc-btn-canal ${classeCor} ${cfg[chaveCfg] ? 'ativo' : ''}`;
    btn.textContent = texto;
    btn.addEventListener('click', () => {
      cfg[chaveCfg] = !cfg[chaveCfg];
      btn.classList.toggle('ativo', cfg[chaveCfg]);
      desenharGraficoOsciloscopio(
        canvasOsc,
        obterAmostrasOsciloscopio(comp.id),
        cfg,
        comp._leituraMedidor
      );
    });
    return btn;
  };

  controles.appendChild(criarToggle('V', 'mostrarV', 'canal-v'));
  controles.appendChild(criarToggle('I', 'mostrarI', 'canal-i'));
  controles.appendChild(criarToggle('R', 'mostrarR', 'canal-r'));

  const espacador = document.createElement('span');
  espacador.className = 'osc-espacador';
  controles.appendChild(espacador);

  const btnPausar = document.createElement('button');
  btnPausar.type = 'button';
  btnPausar.className = `osc-btn-acao ${cfg.pausado ? 'ativo' : ''}`;
  btnPausar.textContent = cfg.pausado ? 'Retomar' : 'Pausar';
  btnPausar.addEventListener('click', () => {
    cfg.pausado = !cfg.pausado;
    btnPausar.classList.toggle('ativo', cfg.pausado);
    btnPausar.textContent = cfg.pausado ? 'Retomar' : 'Pausar';
  });
  controles.appendChild(btnPausar);

  const btnLimpar = document.createElement('button');
  btnLimpar.type = 'button';
  btnLimpar.className = 'osc-btn-acao';
  btnLimpar.textContent = 'Limpar';
  btnLimpar.addEventListener('click', () => {
    limparHistoricoOsciloscopio(comp.id);
    desenharGraficoOsciloscopio(canvasOsc, [], cfg, comp._leituraMedidor);
  });
  controles.appendChild(btnLimpar);

  wrap.appendChild(controles);

  // Canvas do osciloscópio
  const canvasOsc = document.createElement('canvas');
  canvasOsc.className = 'osc-canvas';
  canvasOsc.width = 440;
  canvasOsc.height = 240;
  wrap.appendChild(canvasOsc);

  corpo.appendChild(wrap);

  requestAnimationFrame(() => {
    desenharGraficoOsciloscopio(
      canvasOsc,
      obterAmostrasOsciloscopio(comp.id),
      cfg,
      comp._leituraMedidor
    );
  });
}

/**
 * Atualiza todos os pop-ups de osciloscópio abertos sem recriar o DOM.
 */
export function atualizarOsciloscopiosAbertos(estado) {
  const container = document.getElementById('popups-container');
  if (!container) return;

  const wraps = container.querySelectorAll('.osc-wrap[data-medidor-id]');
  for (const wrap of wraps) {
    const compId = wrap.dataset.medidorId;
    const comp = estado.circuito?.componentes?.find((c) => c.id === compId);
    if (!comp) continue;

    const leitura = calcularLeituraMedidor(
      estado.circuito,
      comp,
      estado.resultado,
      estado.simulando
    );
    comp._leituraMedidor = leitura;

    const elV = wrap.querySelector('[data-role="val-v"]');
    const elI = wrap.querySelector('[data-role="val-i"]');
    const elR = wrap.querySelector('[data-role="val-r"]');
    if (elV) elV.textContent = formatarTensao(leitura.tensao);
    if (elI) elI.textContent = formatarCorrente(leitura.corrente);
    if (elR) elR.textContent = formatarResistencia(leitura.resistencia);

    const dotP = wrap.querySelector('.osc-probe-dot.preta');
    const dotV = wrap.querySelector('.osc-probe-dot.vermelha');
    if (dotP) dotP.classList.toggle('conectado', leitura.contatoPreto);
    if (dotV) dotV.classList.toggle('conectado', leitura.contatoVermelho);

    const badge = wrap.querySelector('[data-role="sim-badge"]');
    if (badge) {
      badge.classList.toggle('ativo', Boolean(estado.simulando));
      badge.textContent = estado.simulando ? 'Monitorando' : 'Simulação parada';
    }

    const canvasOsc = wrap.querySelector('.osc-canvas');
    const cfg = obterConfigOsciloscopio(comp.id);
    desenharGraficoOsciloscopio(
      canvasOsc,
      obterAmostrasOsciloscopio(comp.id),
      cfg,
      leitura
    );
  }
}
