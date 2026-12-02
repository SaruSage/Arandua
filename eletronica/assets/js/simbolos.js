/**
 * simbolos.js — Desenho técnico de cada componente eletrônico.
 *
 * Regras:
 * - Desenho em coordenadas LOCAIS fixas (dim.w × dim.h)
 * - Letra/número único do pino: DENTRO do círculo
 * - Nome com mais de um caractere: FORA, acima ou abaixo do pino
 * - Haste do pino encosta no corpo, sem invadir o desenho
 * - Setas dos transistores: simétricas, na direção da linha
 */

import {
  CATALOGO,
  obterDimensoesComponente,
  obterPinosAtivosComponente,
} from './catalogo.js';
import {
  desenharDesignPersonalizado,
  obterDesignPersonalizado,
} from './designs-componentes.js';
import {
  ARTES_REALISTAS,
  definirProgressoEstiloRealista,
  obterArteRealista,
  obterArteRealistaQueimada,
  obterProgressoEstiloRealista,
  MARGEM_FUROS_BARRAMENTO,
  RAIO_CONEXAO_REALISTA,
} from './visual.js';
import { desenharMEDIDOR } from './medidor.js';

export { definirProgressoEstiloRealista, obterProgressoEstiloRealista };

export const CORES = {
  traco: '#2b2b2b',
  tracoFino: '#6b6b6b',
  preenchimento: '#ffffff',
  preenchimentoSuave: '#f5f6f7',
  primaria: '#53b588',
  acento: '#ffb340',
  erro: '#e05a5a',
  texto: '#2b2b2b',
  pino: '#2b2b2b',
  pinoAtivo: '#53b588',
  pinoIndefinido: '#b8b8b8',
  displayFundo: '#1a1d27',
  displaySegApagado: '#2a2f3e',
};

const TRACO = 2;
const RAIO_PINO = 4;

/* ===== UTILITÁRIOS ===== */

function preparar(ctx) {
  ctx.lineWidth = TRACO;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = CORES.traco;
  ctx.fillStyle = CORES.preenchimento;
}

function dimensoesDoComponente(comp) {
  if (ARTES_REALISTAS[comp.tipo] && obterProgressoEstiloRealista() > 0) {
    return obterDimensoesComponente(comp.tipo, comp.propriedades);
  }
  if (comp.tipo === 'LED' && comp.propriedades?.estilo === 'Alternativo') {
    return obterDimensoesComponente(comp.tipo, comp.propriedades);
  }
  return comp.dimensoes || CATALOGO[comp.tipo]?.dimensoes || { w: 80, h: 60 };
}

function corComOpacidade(cor, opacidade) {
  const hex = /^#([0-9a-f]{6})$/i.exec(cor);
  if (!hex) return cor;
  const valor = hex[1];
  const r = parseInt(valor.slice(0, 2), 16);
  const g = parseInt(valor.slice(2, 4), 16);
  const b = parseInt(valor.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacidade})`;
}

function matizDaCor(cor) {
  const hex = /^#([0-9a-f]{6})$/i.exec(cor || '');
  if (!hex) return 0;
  const [r, g, b] = [0, 2, 4].map((inicio) => parseInt(hex[1].slice(inicio, inicio + 2), 16) / 255);
  const maior = Math.max(r, g, b);
  const menor = Math.min(r, g, b);
  const diferenca = maior - menor;
  if (diferenca === 0) return 0;
  let matiz;
  if (maior === r) matiz = ((g - b) / diferenca) % 6;
  else if (maior === g) matiz = (b - r) / diferenca + 2;
  else matiz = (r - g) / diferenca + 4;
  return ((matiz * 60) + 360) % 360;
}

function faixasResistor(ohms) {
  const valor = Number(ohms);
  if (!Number.isFinite(valor) || valor <= 0) return null;
  const digitos = ['#000000', '#964b00', '#ff0000', '#ff7f00', '#ffff00', '#008000', '#0000ff', '#800080', '#808080', '#ffffff'];
  const multiplicadores = {
    '-2': '#c0c0c0',
    '-1': '#d4af37',
    ...Object.fromEntries(digitos.map((cor, expoente) => [String(expoente), cor])),
  };
  let expoente = Math.floor(Math.log10(valor)) - 1;
  let significativo = Math.round(valor / (10 ** expoente));
  if (significativo >= 100) {
    significativo = Math.round(significativo / 10);
    expoente += 1;
  }
  if (significativo < 10) significativo *= 10;
  const primeiro = Math.floor(significativo / 10);
  const segundo = significativo % 10;
  const multiplicador = multiplicadores[String(expoente)];
  if (!multiplicador || !digitos[primeiro] || !digitos[segundo]) return null;
  return [digitos[primeiro], digitos[segundo], multiplicador, '#c9a227'];
}

function desenharFaixasResistor(ctx, comp, dim, imagem) {
  const faixas = faixasResistor(comp.propriedades?.resistencia);
  if (!faixas) return;

  ctx.save();
  ctx.scale(dim.w / imagem.width, dim.h / imagem.height);
  ctx.beginPath();
  ctx.moveTo(131, 122);
  ctx.bezierCurveTo(95, 122, 88, 147, 96, 177);
  ctx.bezierCurveTo(100, 193, 103, 205, 103, 228);
  ctx.bezierCurveTo(103, 251, 100, 264, 96, 280);
  ctx.bezierCurveTo(88, 310, 95, 335, 131, 335);
  ctx.bezierCurveTo(167, 335, 174, 310, 166, 280);
  ctx.bezierCurveTo(162, 264, 159, 251, 159, 228);
  ctx.bezierCurveTo(159, 205, 162, 193, 166, 177);
  ctx.bezierCurveTo(174, 147, 167, 122, 131, 122);
  ctx.closePath();
  ctx.clip();

  const posicoesY = [154, 180, 206, 292];
  const alturas = [14, 14, 14, 14];
  for (let indice = 0; indice < faixas.length; indice++) {
    ctx.fillStyle = faixas[indice];
    ctx.fillRect(88, posicoesY[indice], 86, alturas[indice]);
    ctx.strokeStyle = indice === faixas.length - 1 ? '#704400' : 'rgba(55, 39, 20, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(88.75, posicoesY[indice] + 0.75, 84.5, alturas[indice] - 1.5);
  }
  ctx.restore();
}

function misturarCor(cor, corDestino, proporcao) {
  const origem = /^#([0-9a-f]{6})$/i.exec(cor);
  const destino = /^#([0-9a-f]{6})$/i.exec(corDestino);
  if (!origem || !destino) return cor;
  const t = Math.max(0, Math.min(1, proporcao));
  const canais = [0, 2, 4].map((inicio) => {
    const a = parseInt(origem[1].slice(inicio, inicio + 2), 16);
    const b = parseInt(destino[1].slice(inicio, inicio + 2), 16);
    return Math.round(a + (b - a) * t).toString(16).padStart(2, '0');
  });
  return `#${canais.join('')}`;
}

function desenharBrilhoLED(ctx, cx, cy, cor, intensidade) {
  if (intensidade <= 0) return;
  const raio = 14 + 30 * intensidade;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, raio);
  grad.addColorStop(0, corComOpacidade(cor, 0.58 * intensidade));
  grad.addColorStop(0.55, corComOpacidade(cor, 0.26 * intensidade));
  grad.addColorStop(0.82, corComOpacidade(cor, 0.08 * intensidade));
  grad.addColorStop(1, corComOpacidade(cor, 0));
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharBrilhoLEDAlternativo(ctx, x, y, w, cor, intensidade) {
  if (intensidade <= 0) return;
  const cx = x + w / 2;
  const raio = (7 + 12 * intensidade) * 1.5;
  const pontos = [
    { x: cx, y: y + 6 },
    { x: cx - 10, y: y + 18 },
    { x: cx + 10, y: y + 18 },
  ];

  ctx.save();
  for (const ponto of pontos) {
    const grad = ctx.createRadialGradient(ponto.x, ponto.y, 1, ponto.x, ponto.y, raio);
    grad.addColorStop(0, corComOpacidade(cor, 0.87 * intensidade));
    grad.addColorStop(0.55, corComOpacidade(cor, 0.3 * intensidade));
    grad.addColorStop(1, corComOpacidade(cor, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ponto.x, ponto.y, raio, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function pinoLEDAlternativo(pino) {
  if (pino.id === 'p1') return { x: -6, y: 23 };
  if (pino.id === 'p2') return { x: 8, y: 18 };
  return { x: pino.x, y: pino.y };
}

function desenharLEDAlternativo(ctx, x, y, w, h, cor, intensidade, sobrecorrente) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const meiaLarguraCorpo = 11;
  const topo = y + 1;
  const base = y + 35;
  const fimAnodo = cy + 23;
  const fimCatodo = cy + 18;
  const corEscura = misturarCor(cor, '#000000', 0.58);
  const corClara = misturarCor(cor, '#ffffff', 0.5);
  const corIluminada = misturarCor(corEscura, corClara, intensidade);

  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#777f86';
  ctx.beginPath();
  ctx.moveTo(cx - 6, base);
  ctx.lineTo(cx - 6, fimAnodo);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 8, base);
  ctx.lineTo(cx + 8, fimCatodo);
  ctx.stroke();

  const contorno = sobrecorrente ? '#ff3b30' : CORES.traco;
  ctx.beginPath();
  ctx.moveTo(cx - meiaLarguraCorpo, base);
  ctx.lineTo(cx - meiaLarguraCorpo, topo + 12);
  ctx.bezierCurveTo(cx - meiaLarguraCorpo, topo + 4, cx - 7, topo, cx, topo);
  ctx.bezierCurveTo(cx + 7, topo, cx + meiaLarguraCorpo, topo + 4, cx + meiaLarguraCorpo, topo + 12);
  ctx.lineTo(cx + meiaLarguraCorpo, base);
  ctx.quadraticCurveTo(cx, base + 2, cx - meiaLarguraCorpo, base);
  ctx.closePath();
  ctx.fillStyle = corIluminada;
  ctx.fill();
  ctx.lineWidth = sobrecorrente ? 2.5 : 1.8;
  ctx.strokeStyle = sobrecorrente ? contorno : misturarCor(cor, '#000000', 0.45 + 0.2 * (1 - intensidade));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - meiaLarguraCorpo + 1, base - 5);
  ctx.lineTo(cx + meiaLarguraCorpo - 1, base - 5);
  ctx.lineTo(cx + meiaLarguraCorpo - 1, base - 2);
  ctx.quadraticCurveTo(cx, base + 1, cx - meiaLarguraCorpo + 1, base - 2);
  ctx.closePath();
  ctx.fillStyle = misturarCor(corIluminada, '#ffffff', 0.04 + 0.14 * intensidade);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - meiaLarguraCorpo + 2, topo + 10);
  ctx.quadraticCurveTo(cx - meiaLarguraCorpo + 3, topo + 2, cx, topo + 2);
  ctx.quadraticCurveTo(cx - 2, topo + 2, cx - 2, topo + 10);
  ctx.closePath();
  ctx.fillStyle = misturarCor(corIluminada, '#ffffff', 0.02 + 0.34 * intensidade);
  ctx.fill();
  ctx.restore();
}

/**
 * Desenha um pino com rótulo.
 * - Rótulo de 1 caractere: desenhado DENTRO do círculo
 * - Rótulo com 2+ caracteres: desenhado FORA, acima ou abaixo
 */
function desenharPinoComRotulo(ctx, x, y, valor, nome, posicaoRotulo) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, RAIO_PINO, 0, Math.PI * 2);
  if (valor === 1) ctx.fillStyle = CORES.pinoAtivo;
  else if (valor === 0) ctx.fillStyle = CORES.preenchimento;
  else ctx.fillStyle = CORES.pinoIndefinido;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.restore();

  if (!nome) return;

  const curto = nome.length <= 1;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (curto) {
    // Dentro do pino
    ctx.fillStyle = valor === 1 ? '#ffffff' : CORES.traco;
    ctx.font = '700 6px system-ui, sans-serif';
    ctx.fillText(nome, x, y + 0.5);
  } else {
    // Fora do pino, acima ou abaixo
    ctx.fillStyle = CORES.tracoFino;
    ctx.font = '600 7px system-ui, sans-serif';
    const offsetY = posicaoRotulo === 'baixo' ? RAIO_PINO + 7 : -(RAIO_PINO + 7);
    ctx.fillText(nome, x, y + offsetY);
  }

  ctx.restore();
}

/**
 * Desenha uma haste de pino: linha curta do círculo até o corpo.
 * x1,y1 = centro do pino; x2,y2 = ponto onde encosta no corpo.
 */
function haste(ctx, x1, y1, x2, y2) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function desenharRotulo(ctx, texto, cx, cy, tamanho = 10) {
  ctx.save();
  ctx.fillStyle = CORES.texto;
  ctx.font = `600 ${tamanho}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, cx, cy);
  ctx.restore();
}

/**
 * Desenha uma seta com geometria correta ao longo de uma linha.
 * A ponta é simétrica e apontada na direção (dx, dy).
 */
function desenharSeta(ctx, x, y, dx, dy, tamanho = 7, cor = CORES.traco) {
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;

  const pontaX = x + ux * tamanho;
  const pontaY = y + uy * tamanho;
  const largura = tamanho * 0.42;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pontaX, pontaY);
  ctx.lineTo(x + px * largura, y + py * largura);
  ctx.lineTo(x - px * largura, y - py * largura);
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = cor;
  ctx.stroke();
  ctx.restore();
}

/* ===== PASSIVOS ===== */

/**
 * Formata o valor de resistência para exibição.
 * Até 999 Ω, até 999,99 kΩ, acima disso MΩ.
 * Máximo 5 dígitos significativos.
 */
export function formatarResistencia(ohms) {
  if (!Number.isFinite(ohms) || ohms <= 0) return '—';

  const formatar = (valor) => {
    const arredondado = Math.round(valor * 100) / 100;
    if (arredondado >= 100) return String(Math.round(arredondado));
    if (arredondado >= 10) return arredondado.toFixed(1).replace(/\.0$/, '');
    return arredondado.toFixed(2).replace(/\.?0+$/, '');
  };

  if (ohms < 1000) return `${formatar(ohms)} Ω`;
  const kiloohms = ohms / 1000;
  if (Math.round(kiloohms * 100) / 100 < 1000) return `${formatar(kiloohms)} kΩ`;
  return `${formatar(ohms / 1e6)} MΩ`;
}

export function desenharRESISTOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const corpoW = CATALOGO.RESISTOR.dimensoes.w * 0.55;
  const corpoH = CATALOGO.RESISTOR.dimensoes.h * 0.42;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pinos = obterPinosAtivosComponente(comp);
  const pino1 = pinos.find((pino) => pino.id === 'p1');
  const pino2 = pinos.find((pino) => pino.id === 'p2');

  ctx.beginPath();
  ctx.moveTo(cx + (pino1?.x ?? -w / 2), cy + (pino1?.y ?? 0));
  ctx.lineTo(cx - corpoW / 2, cy);
  ctx.moveTo(cx + corpoW / 2, cy);
  ctx.lineTo(cx + (pino2?.x ?? w / 2), cy + (pino2?.y ?? 0));
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(cx - corpoW / 2, cy - corpoH / 2, corpoW, corpoH);
  ctx.fill();
  ctx.stroke();

  const valor = comp.propriedades?.resistencia;
  if (valor !== undefined) {
    ctx.save();
    ctx.fillStyle = CORES.texto;
    ctx.font = '700 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatarResistencia(valor), cx, cy);
    ctx.restore();
  }
}

/**
 * Fusível: retângulo (padrão IEC) com a linha condutora
 * atravessando o corpo de ponta a ponta.
 * Quando queimado, a linha é rompida com um vão visível e as
 * pontas ficam afastadas, em vermelho, com um X no centro.
 */
export function desenharFUSIVEL(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const corpoW = w * 0.55;
  const corpoH = h * 0.42;
  const queimado = comp.propriedades?.queimado === true;

  // Hastes horizontais até o corpo
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(cx - corpoW / 2, cy);
  ctx.moveTo(cx + corpoW / 2, cy);
  ctx.lineTo(x + w, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Corpo
  ctx.beginPath();
  ctx.rect(cx - corpoW / 2, cy - corpoH / 2, corpoW, corpoH);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Linha condutora horizontal atravessando o corpo
  ctx.beginPath();
  if (queimado) {
    // Rompimento: vão grande no meio, pontas afastadas
    const vao = corpoW * 0.25;
    ctx.moveTo(cx - corpoW / 2, cy);
    ctx.lineTo(cx - vao, cy);
    ctx.moveTo(cx + vao, cy);
    ctx.lineTo(cx + corpoW / 2, cy);
  } else {
    ctx.moveTo(cx - corpoW / 2, cy);
    ctx.lineTo(cx + corpoW / 2, cy);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = queimado ? '#c0392b' : CORES.traco;
  ctx.stroke();

  // Marca de queimado: pequeno X no vão
  if (queimado) {
    const r = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r);
    ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r);
    ctx.lineTo(cx - r, cy + r);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#c0392b';
    ctx.stroke();
  }
}

/**
 * Potenciômetro: resistor com corpo de cantos arredondados e seta
 * de cursor bem definida (haste + ponta triangular).
 */
export function desenharPOTENCIOMETRO(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const corpoW = w * 0.55;
  const corpoH = h * 0.42;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const raio = 4;

  // Hastes
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(cx - corpoW / 2, cy);
  ctx.moveTo(cx + corpoW / 2, cy);
  ctx.lineTo(x + w, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Corpo com cantos arredondados
  ctx.beginPath();
  ctx.roundRect(cx - corpoW / 2, cy - corpoH / 2, corpoW, corpoH, raio);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Seta do cursor: haste vertical + ponta triangular definida
  const topoSeta = cy - corpoH / 2 - 16;
  const baseSeta = cy - corpoH / 2 - 2;
  const larguraPonta = 4.5;
  const alturaPonta = 8;

  // Haste
  ctx.beginPath();
  ctx.moveTo(cx, topoSeta);
  ctx.lineTo(cx, baseSeta - alturaPonta);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Ponta triangular preenchida
  ctx.beginPath();
  ctx.moveTo(cx, baseSeta);
  ctx.lineTo(cx - larguraPonta, baseSeta - alturaPonta);
  ctx.lineTo(cx + larguraPonta, baseSeta - alturaPonta);
  ctx.closePath();
  ctx.fillStyle = CORES.traco;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  const valorPot = comp.propriedades?.resistencia;
  if (valorPot !== undefined) {
    ctx.save();
    ctx.fillStyle = CORES.texto;
    ctx.font = '700 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatarResistencia(valorPot), cx, cy);
    ctx.restore();
  }
}

export function desenharCAPACITOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const gap = 5;
  const placaH = h * 0.5;

  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(cx - gap, cy);
  ctx.moveTo(cx + gap, cy);
  ctx.lineTo(x + w, cy);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - gap, cy - placaH / 2);
  ctx.lineTo(cx - gap, cy + placaH / 2);
  ctx.moveTo(cx + gap, cy - placaH / 2);
  ctx.lineTo(cx + gap, cy + placaH / 2);
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function desenharINDUTOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;
  const inicio = x + w * 0.2;
  const fim = x + w * 0.8;
  const n = 4;
  const passo = (fim - inicio) / n;
  const raio = passo / 2;

  // Hastes: da borda do corpo até o início e o fim da espiral
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(inicio, cy);
  ctx.moveTo(fim, cy);
  ctx.lineTo(x + w, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Espiral contínua: cada arco começa onde o anterior termina
  ctx.beginPath();
  ctx.moveTo(inicio, cy);
  for (let i = 0; i < n; i++) {
    const cxArco = inicio + passo * i + raio;
    ctx.arc(cxArco, cy, raio, Math.PI, 0, false);
  }
  ctx.stroke();
}

/**
 * Transformador: dois enrolamentos com núcleo.
 * As hastes horizontais das bobinas ENCOSTAM nos pinos.
 */
export function desenharTRANSFORMADOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;

  const nucleoH = h * 0.62;
  ctx.beginPath();
  ctx.moveTo(cx - 3, cy - nucleoH / 2);
  ctx.lineTo(cx - 3, cy + nucleoH / 2);
  ctx.moveTo(cx + 3, cy - nucleoH / 2);
  ctx.lineTo(cx + 3, cy + nucleoH / 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  const n = 4;
  const alturaEnrol = 48; // de cy - 24 até cy + 24 (alinhado exatamente aos pinos)
  const passo = alturaEnrol / n;
  const raio = passo / 2;
  const yTopoBobina = cy - alturaEnrol / 2;
  const yBaseBobina = cy + alturaEnrol / 2;
  const xBobinaPrimario = cx - 16;
  const xBobinaSecundario = cx + 16;

  // Primário (esquerda): começa em (xBobinaPrimario, yTopoBobina) e termina em (xBobinaPrimario, yBaseBobina)
  ctx.beginPath();
  ctx.moveTo(xBobinaPrimario, yTopoBobina);
  for (let i = 0; i < n; i++) {
    const yy = yTopoBobina + passo * i + raio;
    ctx.arc(xBobinaPrimario, yy, raio, -Math.PI / 2, Math.PI / 2, true);
  }
  ctx.stroke();

  // Secundário (direita): começa em (xBobinaSecundario, yTopoBobina) e termina em (xBobinaSecundario, yBaseBobina)
  ctx.beginPath();
  ctx.moveTo(xBobinaSecundario, yTopoBobina);
  for (let i = 0; i < n; i++) {
    const yy = yTopoBobina + passo * i + raio;
    ctx.arc(xBobinaSecundario, yy, raio, -Math.PI / 2, Math.PI / 2, false);
  }
  ctx.stroke();

  // Pinos nas extremidades superior (yTopoBobina) e inferior (yBaseBobina) das bobinas
  const pinoP1 = { x: cx - w / 2, y: yTopoBobina };
  const pinoP2 = { x: cx - w / 2, y: yBaseBobina };
  const pinoS1 = { x: cx + w / 2, y: yTopoBobina };
  const pinoS2 = { x: cx + w / 2, y: yBaseBobina };

  // Mantém instâncias já existentes sincronizadas com as coordenadas das extremidades
  if (Array.isArray(comp.pinos)) {
    for (const p of comp.pinos) {
      if (p.id === 'p1') { p.x = -w / 2; p.y = -alturaEnrol / 2; }
      else if (p.id === 'p2') { p.x = -w / 2; p.y = alturaEnrol / 2; }
      else if (p.id === 's1') { p.x = w / 2; p.y = -alturaEnrol / 2; }
      else if (p.id === 's2') { p.x = w / 2; p.y = alturaEnrol / 2; }
    }
  }

  // Hastes do primário (esquerda): do pino até o ponto exato onde a bobina começa/termina
  ctx.beginPath();
  ctx.moveTo(pinoP1.x, pinoP1.y);
  ctx.lineTo(xBobinaPrimario, pinoP1.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pinoP2.x, pinoP2.y);
  ctx.lineTo(xBobinaPrimario, pinoP2.y);
  ctx.stroke();

  // Hastes do secundário (direita): do pino até o ponto exato onde a bobina começa/termina
  ctx.beginPath();
  ctx.moveTo(pinoS1.x, pinoS1.y);
  ctx.lineTo(xBobinaSecundario, pinoS1.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pinoS2.x, pinoS2.y);
  ctx.lineTo(xBobinaSecundario, pinoS2.y);
  ctx.stroke();
}

export function desenharTRANSFORMADOR_TOMADA(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;
  const xPrimario = x + w * 0.34;
  const xSecundario = x + w * 0.66;
  const topo = cy - 40;
  const meio = cy;
  const base = cy + 40;

  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 3, topo - 5);
  ctx.lineTo(x + w / 2 - 3, base + 5);
  ctx.moveTo(x + w / 2 + 3, topo - 5);
  ctx.lineTo(x + w / 2 + 3, base + 5);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  const desenharMeiaBobina = (centroX, yInicio, sentido) => {
    const quantidade = 4;
    const passo = (meio - topo) / quantidade;
    const raio = passo / 2;
    ctx.beginPath();
    ctx.moveTo(centroX, yInicio);
    for (let indice = 0; indice < quantidade; indice++) {
      const yArco = yInicio + passo * indice + raio;
      ctx.arc(centroX, yArco, raio, -Math.PI / 2, Math.PI / 2, sentido);
    }
    ctx.stroke();
  };
  desenharMeiaBobina(xPrimario, topo, true);
  desenharMeiaBobina(xPrimario, meio, true);
  desenharMeiaBobina(xSecundario, topo, false);
  desenharMeiaBobina(xSecundario, meio, false);

  ctx.beginPath();
  for (const yy of [topo, meio, base]) {
    ctx.moveTo(x, yy);
    ctx.lineTo(xPrimario, yy);
    ctx.moveTo(xSecundario, yy);
    ctx.lineTo(x + w, yy);
  }
  ctx.stroke();
}

/* ===== SENSORES ===== */

export function desenharLDR(ctx, comp, x, y, w, h) {
  desenharRESISTOR(ctx, comp, x, y, w, h);
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const corpoH = h * 0.42;

  for (let i = 0; i < 2; i++) {
    const ox = cx - 10 + i * 12;
    const inicioY = cy - corpoH / 2 - 14;
    const fimY = cy - corpoH / 2 - 3;

    ctx.beginPath();
    ctx.moveTo(ox - 4, inicioY);
    ctx.lineTo(ox, fimY);
    ctx.stroke();

    desenharSeta(ctx, ox - 1.5, fimY - 5, 1, 1.3, 5);
  }
}

export function desenharTERMISTOR(ctx, comp, x, y, w, h) {
  desenharRESISTOR(ctx, comp, x, y, w, h);
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const corpoH = h * 0.42;
  const corpoW = w * 0.55;

  ctx.beginPath();
  ctx.moveTo(cx - corpoW / 2 - 4, cy + corpoH / 2 + 4);
  ctx.lineTo(cx + corpoW / 2 + 4, cy - corpoH / 2 - 4);
  ctx.stroke();
}

export function desenharFOTODIODO(ctx, comp, x, y, w, h) {
  desenharDIODO(ctx, comp, x, y, w, h);
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const tam = h * 0.38;

  for (let i = 0; i < 2; i++) {
    const ox = cx - 8 + i * 10;
    const inicioY = cy - tam - 16;
    const fimY = cy - tam - 4;

    ctx.beginPath();
    ctx.moveTo(ox - 4, inicioY);
    ctx.lineTo(ox, fimY);
    ctx.stroke();

    desenharSeta(ctx, ox - 1.5, fimY - 5, 1, 1.3, 5);
  }
}

/* ===== SEMICONDUTORES ===== */

export function desenharDIODO(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const tam = h * 0.38;

  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(cx - tam, cy);
  ctx.moveTo(cx + tam, cy);
  ctx.lineTo(x + w, cy);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - tam, cy - tam);
  ctx.lineTo(cx + tam, cy);
  ctx.lineTo(cx - tam, cy + tam);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + tam, cy - tam);
  ctx.lineTo(cx + tam, cy + tam);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** LED com emissão proporcional à corrente direta. */
export function desenharLED(ctx, comp, x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const tam = h * 0.38;
  const cor = comp.propriedades?.cor || '#ff3b30';
  const intensidade = Math.max(0, Math.min(1, Number(comp.estado?.intensidade) || 0));
  const sobrecorrente = comp.estado?.sobrecorrente === true;

  if (comp.propriedades?.estilo === 'Alternativo') {
    desenharBrilhoLEDAlternativo(ctx, x, y, w, cor, intensidade);
    desenharLEDAlternativo(ctx, x, y, w, h, cor, intensidade, sobrecorrente);
    return;
  }

  desenharBrilhoLED(ctx, cx, cy, cor, intensidade);
  desenharDIODO(ctx, comp, x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - tam, cy - tam);
  ctx.lineTo(cx + tam, cy);
  ctx.lineTo(cx - tam, cy + tam);
  ctx.closePath();
  ctx.globalAlpha = 0.3 + 0.7 * intensidade;
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = sobrecorrente ? '#ff3b30' : CORES.traco;
  ctx.lineWidth = sobrecorrente ? 2.5 : TRACO;
  ctx.stroke();
  ctx.restore();

  const corSeta = misturarCor(CORES.tracoFino, cor, intensidade);
  ctx.save();
  ctx.globalAlpha = 0.6 + 0.4 * intensidade;
  ctx.strokeStyle = corSeta;
  ctx.fillStyle = corSeta;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  // Duas setas paralelas, 45°, saindo do topo do triângulo
  for (let i = 0; i < 2; i++) {
    const baseX = cx - 2 + i * 9;
    const baseY = cy - tam - 4;
    const pontaX = baseX + 9;
    const pontaY = baseY - 9;

    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(pontaX, pontaY);
    ctx.stroke();

    const dx = 1 / Math.SQRT2;
    const dy = -1 / Math.SQRT2;
    const t = 5;
    const px = -dy;
    const py = dx;
    const larg = 2.1;

    ctx.beginPath();
    ctx.moveTo(pontaX, pontaY);
    ctx.lineTo(pontaX - dx * t + px * larg, pontaY - dy * t + py * larg);
    ctx.lineTo(pontaX - dx * t - px * larg, pontaY - dy * t - py * larg);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Transistor NPN.
 * - Traços diagonais do coletor e emissor ENCOSTAM na borda do círculo
 * - Traço horizontal do pivô vertical até a borda esquerda (pino B)
 * - Seta do emissor simétrica na direção da linha
 */
export function desenharTRANSISTOR_NPN(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const escala = Math.min(w, h) / (72 * 5 / 7);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(escala * 0.75, escala * 0.75);
  ctx.translate(-cx, -cy);
  const raio = 72 * 0.40;
  const R = raio;

  // Ângulos das linhas internas onde encontram a circunferência
  const anguloBase    = Math.PI;        // 180° (esquerda)
  const anguloColetor = -Math.PI / 4;   // -45° (superior direita)
  const anguloEmissor =  Math.PI / 4;   //  45° (inferior direita)

  const pontoNaBorda = (ang) => ({
    x: cx + R * Math.cos(ang),
    y: cy + R * Math.sin(ang),
  });

  const pB = pontoNaBorda(anguloBase);
  const pC = pontoNaBorda(anguloColetor);
  const pE = pontoNaBorda(anguloEmissor);

  // Círculo do corpo
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Pivô vertical (base interna)
  const baseX = cx - R * 0.30;
  const baseTopo = cy - R * 0.52;
  const baseBase = cy + R * 0.52;

  ctx.beginPath();
  ctx.moveTo(baseX, baseTopo);
  ctx.lineTo(baseX, baseBase);
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Traço interno do pivô até o ponto exato na borda esquerda (pB)
  ctx.beginPath();
  ctx.moveTo(baseX, cy);
  ctx.lineTo(pB.x, pB.y);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Coletor interno: da base até o ponto exato na borda (pC)
  const colInicioX = baseX;
  const colInicioY = cy - R * 0.30;

  ctx.beginPath();
  ctx.moveTo(colInicioX, colInicioY);
  ctx.lineTo(pC.x, pC.y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Emissor interno: da base até o ponto exato na borda (pE)
  const emiInicioX = baseX;
  const emiInicioY = cy + R * 0.30;

  ctx.beginPath();
  ctx.moveTo(emiInicioX, emiInicioY);
  ctx.lineTo(pE.x, pE.y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Traços externos dos pinos: da borda exata (pB, pC, pE) até cada pino
  const comprimentoPinoB = 40 - R;
  const comprimentoPinoCE = 32 * Math.SQRT2 - R;
  ctx.lineWidth = 2 / (escala * 0.75);

  ctx.beginPath();
  ctx.moveTo(pB.x, pB.y);
  ctx.lineTo(pB.x - comprimentoPinoB, pB.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pC.x, pC.y);
  ctx.lineTo(pC.x + comprimentoPinoCE * Math.cos(anguloColetor),
             pC.y + comprimentoPinoCE * Math.sin(anguloColetor));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pE.x, pE.y);
  ctx.lineTo(pE.x + comprimentoPinoCE * Math.cos(anguloEmissor),
             pE.y + comprimentoPinoCE * Math.sin(anguloEmissor));
  ctx.stroke();
  ctx.lineWidth = 2;

  // Seta do emissor (NPN: aponta para fora, na direção da linha)
  const dirX = pE.x - emiInicioX;
  const dirY = pE.y - emiInicioY;
  const dist = Math.hypot(dirX, dirY);
  const ux = dirX / dist;
  const uy = dirY / dist;

  const setaX = emiInicioX + ux * dist * 0.62;
  const setaY = emiInicioY + uy * dist * 0.62;
  desenharSeta(ctx, setaX, setaY, ux, uy, 8);
  ctx.restore();
}

/**
 * Transistor PNP.
 * Emissor em cima (seta apontando para dentro), coletor embaixo.
 * Mesma geometria do NPN, com as diagonais invertidas.
 */
export function desenharTRANSISTOR_PNP(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const escala = Math.min(w, h) / (72 * 5 / 7);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(escala * 0.75, escala * 0.75);
  ctx.translate(-cx, -cy);
  const raio = 72 * 0.40;
  const R = raio;

  const anguloBase    = Math.PI;        // 180° (esquerda)
  const anguloEmissor = -Math.PI / 4;   // -45° (superior direita)
  const anguloColetor =  Math.PI / 4;   //  45° (inferior direita)

  const pontoNaBorda = (ang) => ({
    x: cx + R * Math.cos(ang),
    y: cy + R * Math.sin(ang),
  });

  const pB = pontoNaBorda(anguloBase);
  const pE = pontoNaBorda(anguloEmissor);
  const pC = pontoNaBorda(anguloColetor);

  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  const baseX = cx - R * 0.30;
  const baseTopo = cy - R * 0.52;
  const baseBase = cy + R * 0.52;

  ctx.beginPath();
  ctx.moveTo(baseX, baseTopo);
  ctx.lineTo(baseX, baseBase);
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Traço do pivô até o ponto exato na borda esquerda (pB)
  ctx.beginPath();
  ctx.moveTo(baseX, cy);
  ctx.lineTo(pB.x, pB.y);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Emissor: para cima-direita, até a borda (pE)
  const emiInicioX = baseX;
  const emiInicioY = cy - R * 0.30;

  ctx.beginPath();
  ctx.moveTo(emiInicioX, emiInicioY);
  ctx.lineTo(pE.x, pE.y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Coletor: para baixo-direita, até a borda (pC)
  const colInicioX = baseX;
  const colInicioY = cy + R * 0.30;

  ctx.beginPath();
  ctx.moveTo(colInicioX, colInicioY);
  ctx.lineTo(pC.x, pC.y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Traços externos dos pinos: da borda exata (pB, pC, pE) até cada pino
  const comprimentoPinoB = 40 - R;
  const comprimentoPinoCE = 32 * Math.SQRT2 - R;
  ctx.lineWidth = 2 / (escala * 0.75);

  ctx.beginPath();
  ctx.moveTo(pB.x, pB.y);
  ctx.lineTo(pB.x - comprimentoPinoB, pB.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pC.x, pC.y);
  ctx.lineTo(pC.x + comprimentoPinoCE * Math.cos(anguloColetor),
             pC.y + comprimentoPinoCE * Math.sin(anguloColetor));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pE.x, pE.y);
  ctx.lineTo(pE.x + comprimentoPinoCE * Math.cos(anguloEmissor),
             pE.y + comprimentoPinoCE * Math.sin(anguloEmissor));
  ctx.stroke();
  ctx.lineWidth = 2;

  // Seta do emissor (PNP: aponta para dentro)
  const dirX = emiInicioX - pE.x;
  const dirY = emiInicioY - pE.y;
  const dist = Math.hypot(dirX, dirY);
  const ux = dirX / dist;
  const uy = dirY / dist;

  const setaX = pE.x + ux * dist * 0.38;
  const setaY = pE.y + uy * dist * 0.38;
  desenharSeta(ctx, setaX, setaY, ux, uy, 8);
  ctx.restore();
}

/* ===== FONTES E CHAVES ===== */

/**
 * Bateria: quatro riscos (longo, curto, longo, curto).
 * Riscos maiores para melhor legibilidade.
 */
export function desenharBATERIA(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const longo = h * 0.46;
  const curto = h * 0.26;
  const espacamento = 5;

  const riscos = [
    { dx: -espacamento * 1.5, altura: longo },
    { dx: -espacamento * 0.5, altura: curto },
    { dx: espacamento * 0.5, altura: longo },
    { dx: espacamento * 1.5, altura: curto },
  ];

  const primeiro = cx + riscos[0].dx;
  const ultimo = cx + riscos[3].dx;

  // Hastes: da borda do corpo até o primeiro e do último até a borda
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(primeiro, cy);
  ctx.moveTo(ultimo, cy);
  ctx.lineTo(x + w, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Riscos verticais
  for (const r of riscos) {
    ctx.beginPath();
    ctx.moveTo(cx + r.dx, cy - r.altura / 2);
    ctx.lineTo(cx + r.dx, cy + r.altura / 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = CORES.traco;
    ctx.stroke();
  }
}

/**
 * Fonte AC: círculo com senoide.
 * As hastes de A e B terminam NA BORDA do círculo, sem atravessar.
 */
export function desenharFONTE_AC(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const raio = Math.min(w, h) * 0.34;

  // Hastes: da borda do corpo até a borda do círculo
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(cx - raio, cy);
  ctx.moveTo(cx + raio, cy);
  ctx.lineTo(x + w, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Círculo
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Senoide interna
  const amp = raio * 0.42;
  const larg = raio * 0.55;
  ctx.beginPath();
  ctx.moveTo(cx - larg, cy);
  ctx.quadraticCurveTo(cx - larg * 0.5, cy - amp, cx, cy);
  ctx.quadraticCurveTo(cx + larg * 0.5, cy + amp, cx + larg, cy);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

export function desenharFONTE_POSITIVA(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;
  const cx = x + w * 0.39;
  const raio = Math.min(h * 0.38, w * 0.27);

  ctx.beginPath();
  ctx.moveTo(cx + raio, cy);
  ctx.lineTo(x + w, cy);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + raio * 0.28, cy - raio * 0.68);
  ctx.lineTo(cx - raio * 0.36, cy + raio * 0.06);
  ctx.lineTo(cx + raio * 0.08, cy + raio * 0.06);
  ctx.lineTo(cx - raio * 0.28, cy + raio * 0.68);
  ctx.lineTo(cx + raio * 0.4, cy - raio * 0.12);
  ctx.lineTo(cx - raio * 0.04, cy - raio * 0.12);
  ctx.closePath();
  ctx.fillStyle = CORES.traco;
  ctx.fill();
}

export function desenharGND(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const yTopo = y + 6;

  ctx.beginPath();
  ctx.moveTo(cx, yTopo);
  ctx.lineTo(cx, y + h * 0.64);
  ctx.moveTo(x + w * 0.14, y + h * 0.64);
  ctx.lineTo(x + w * 0.86, y + h * 0.64);
  ctx.moveTo(x + w * 0.27, y + h * 0.78);
  ctx.lineTo(x + w * 0.73, y + h * 0.78);
  ctx.moveTo(x + w * 0.39, y + h * 0.92);
  ctx.lineTo(x + w * 0.61, y + h * 0.92);
  ctx.stroke();
}

export function desenharBARRAMENTO(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const pinos = comp.pinos || [];
  const centroX = x + w / 2;
  const yPrimeiro = y + h / 2 + (pinos[0]?.y || 0);
  const yUltimo = y + h / 2 + (pinos[pinos.length - 1]?.y || 0);
  const raioBorda = w / 2;

  ctx.beginPath();
  ctx.rect(centroX - raioBorda, y + h / 2 + (pinos[0]?.y || 0) - MARGEM_FUROS_BARRAMENTO, w, h);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  if (pinos.length > 1) {
    ctx.moveTo(centroX, yPrimeiro);
    ctx.lineTo(centroX, yUltimo);
  }
  ctx.stroke();

}

/**
 * Chave SPST (normalmente aberta).
 *
 * Geometria (coordenadas locais, cy = centro vertical):
 *   A (cinza) ──── ○ (branco, pivô)      ○ (branco, contato)  ──── B (cinza)
 *                    \  alavanca diagonal saindo do pivô
 *
 * Aberta: vão vazio entre os dois círculos brancos.
 * Fechada: a alavanca desce e une os dois círculos brancos.
 */
export function desenharCHAVE(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;
  const cx = x + w / 2;

  // Posições absolutas
  const pinoA = x + 6;
  const pinoB = x + w - 6;
  const contatoEsq = cx - 9;
  const contatoDir = cx + 9;

  const fechada = comp.propriedades?.fechada === true;

  // Haste A → contato esquerdo
  ctx.beginPath();
  ctx.moveTo(pinoA, cy);
  ctx.lineTo(contatoEsq, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Haste contato direito → B
  ctx.beginPath();
  ctx.moveTo(contatoDir, cy);
  ctx.lineTo(pinoB, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Contato esquerdo: círculo branco (pivô)
  ctx.beginPath();
  ctx.arc(contatoEsq, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Contato direito: círculo branco
  ctx.beginPath();
  ctx.arc(contatoDir, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Alavanca articulada no contato ESQUERDO
  // Aberta: sobe na diagonal até acima do contato direito
  // Fechada: desce e une os dois contatos
  ctx.beginPath();
  ctx.moveTo(contatoEsq, cy);
  if (fechada) {
    ctx.lineTo(contatoDir, cy);
  } else {
    ctx.lineTo(contatoDir, cy - 13);
  }
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.strokeStyle = fechada ? CORES.primaria : CORES.traco;
  ctx.stroke();
}

export function desenharCHAVE_CONTROLADA(ctx, comp, x, y, w, h) {
  desenharCHAVE(ctx, {
    ...comp,
    propriedades: {
      ...comp.propriedades,
      fechada: comp.estado?.condutora === true,
    },
  }, x, y, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 4);
  ctx.lineTo(x + w / 2, y + h / 2 - 5);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.restore();
}

/**
 * Botão push-button (normalmente aberto).
 *
 * Geometria (coordenadas locais, cy = centro vertical):
 *   A (cinza) ──── ○ (branco)        ○ (branco)  ──── B (cinza)
 *                        [═══ barra do T ═══]
 *                              │ haste
 *
 * Solto: a barra do T fica ACIMA dos contatos (vão vazio entre eles).
 * Pressionado: o T desce e a barra encosta nos dois contatos.
 */
export function desenharBOTAO(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;
  const cx = x + w / 2;

  // Posições absolutas
  const pinoA = x + 6;
  const pinoB = x + w - 6;
  const contatoEsq = cx - 9;
  const contatoDir = cx + 9;

  const pressionado = comp.propriedades?.pressionado === true;

  // Haste A → contato esquerdo
  ctx.beginPath();
  ctx.moveTo(pinoA, cy);
  ctx.lineTo(contatoEsq, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Haste contato direito → B
  ctx.beginPath();
  ctx.moveTo(contatoDir, cy);
  ctx.lineTo(pinoB, cy);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Contato esquerdo: círculo branco
  ctx.beginPath();
  ctx.arc(contatoEsq, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Contato direito: círculo branco
  ctx.beginPath();
  ctx.arc(contatoDir, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Atuador em "T" invertido
  // Solto: barra a 20px acima do centro (bem longe dos contatos)
  // Pressionado: barra a 3.2px acima do centro (encosta nos contatos)
  const alturaBarra = pressionado ? cy - 3.2 : cy - 20;
  const meiaBarra = 11;

  // Barra horizontal do T
  ctx.beginPath();
  ctx.moveTo(cx - meiaBarra, alturaBarra);
  ctx.lineTo(cx + meiaBarra, alturaBarra);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = pressionado ? CORES.primaria : CORES.traco;
  ctx.stroke();

  // Haste vertical do T (para cima)
  ctx.beginPath();
  ctx.moveTo(cx, alturaBarra);
  ctx.lineTo(cx, alturaBarra - 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

/* ===== LÓGICA ===== */

export function desenharAND(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const raio = h / 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - raio, y);
  ctx.arc(x + w - raio, y + raio, raio, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function desenharOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.5, y, x + w, y + h / 2);
  ctx.quadraticCurveTo(x + w * 0.5, y + h, x, y + h);
  ctx.quadraticCurveTo(x + w * 0.2, y + h / 2, x, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function desenharNOT(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cx = x + w / 2;
  const cy = y + h / 2;

  // Base 1/3 menor que a original (de 32 para 22)
  const baseTam = 22;
  // A altura do triângulo (distância da base ao vértice) é igual ao comprimento da sua base (22)
  const alturaTri = baseTam;
  const raioBolinha = 3.5;
  const corpoLargura = alturaTri + raioBolinha * 2;

  const xBase = cx - corpoLargura / 2;
  const xApex = xBase + alturaTri;
  const xBolinha = xApex + raioBolinha;
  const yTopo = cy - baseTam / 2;
  const yFim = cy + baseTam / 2;

  // Haste de entrada conectando ao pino A (à esquerda)
  ctx.beginPath();
  ctx.moveTo(x + 4, cy);
  ctx.lineTo(xBase, cy);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Triângulo com proporção quadrada: altura horizontal = base vertical
  ctx.beginPath();
  ctx.moveTo(xBase, yTopo);
  ctx.lineTo(xApex, cy);
  ctx.lineTo(xBase, yFim);
  ctx.closePath();
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Bolinha de inversão
  ctx.beginPath();
  ctx.arc(xBolinha, cy, raioBolinha, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();

  // Haste de saída conectando da bolinha ao pino Y (à direita)
  ctx.beginPath();
  ctx.moveTo(xBolinha + raioBolinha, cy);
  ctx.lineTo(x + w - 4, cy);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

export function desenharNAND(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const raioBolinha = 4;
  const larguraCorpo = w - raioBolinha * 2 - 2;
  const raio = h / 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + larguraCorpo - raio, y);
  ctx.arc(x + larguraCorpo - raio, y + raio, raio, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + larguraCorpo + raioBolinha, y + h / 2, raioBolinha, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

export function desenharNOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const raioBolinha = 4;
  const larguraCorpo = w - raioBolinha * 2 - 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.5, y, x + larguraCorpo, y + h / 2);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.5, y + h, x, y + h);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.2, y + h / 2, x, y);
  ctx.closePath();
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + larguraCorpo + raioBolinha, y + h / 2, raioBolinha, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

export function desenharXOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.quadraticCurveTo(x + w * 0.5 + 6, y, x + w, y + h / 2);
  ctx.quadraticCurveTo(x + w * 0.5 + 6, y + h, x + 6, y + h);
  ctx.quadraticCurveTo(x + w * 0.2 + 6, y + h / 2, x + 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.2, y + h / 2, x, y + h);
  ctx.stroke();
}

export function desenharXNOR(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const raioBolinha = 4;
  const larguraCorpo = w - raioBolinha * 2 - 2;
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.5 + 6, y, x + larguraCorpo, y + h / 2);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.5 + 6, y + h, x + 6, y + h);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.2 + 6, y + h / 2, x + 6, y);
  ctx.closePath();
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + larguraCorpo * 0.2, y + h / 2, x, y + h);
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + larguraCorpo + raioBolinha, y + h / 2, raioBolinha, 0, Math.PI * 2);
  ctx.fillStyle = CORES.preenchimento;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
}

export function desenharBUFFER(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/* ===== COMPOSTOS ===== */

export function desenharDISPLAY_7SEG(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fillStyle = CORES.displayFundo;
  ctx.fill();
  ctx.stroke();

  const cor = comp.propriedades?.cor || '#ff3b30';
  const segs = comp.estado?.segmentos || [0, 0, 0, 0, 0, 0, 0];

  const m = 10;
  const largura = w - m * 2;
  const altura = h - m * 2;
  const esp = 4;

  const pos = {
    a: { x: x + m + esp, y: y + m, w: largura - esp * 2, h: esp },
    b: { x: x + w - m - esp, y: y + m + esp, w: esp, h: altura / 2 - esp },
    c: { x: x + w - m - esp, y: y + h / 2 + esp / 2, w: esp, h: altura / 2 - esp },
    d: { x: x + m + esp, y: y + h - m - esp, w: largura - esp * 2, h: esp },
    e: { x: x + m, y: y + h / 2 + esp / 2, w: esp, h: altura / 2 - esp },
    f: { x: x + m, y: y + m + esp, w: esp, h: altura / 2 - esp },
    g: { x: x + m + esp, y: y + h / 2 - esp / 2, w: largura - esp * 2, h: esp },
  };

  const nomes = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  for (let i = 0; i < 7; i++) {
    const p = pos[nomes[i]];
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, esp / 2);
    ctx.fillStyle = segs[i] === 1 ? cor : CORES.displaySegApagado;
    ctx.fill();
  }

  // Posição do pino COM (x = cx + 34, y = cy + 12)
  const pinoCom = { x: x + w / 2 + 34, y: y + h / 2 + 12 };

  // Desenha o texto "COM" ABAIXO do pino e FORA do retângulo preto do corpo (à direita de x + w)
  ctx.save();
  ctx.fillStyle = '#333';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('COM', pinoCom.x - 3, pinoCom.y + 8);
  ctx.restore();
}

export function desenharAMP_OP(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = CORES.traco;
  ctx.font = '700 11px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('−', x + 12, y + h * 0.28);
  ctx.fillText('+', x + 12, y + h * 0.72);
  ctx.restore();
}

export function desenharCI_GENERICO(ctx, comp, x, y, w, h) {
  preparar(ctx);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + w / 2, y, 5, 0, Math.PI);
  ctx.fillStyle = CORES.preenchimentoSuave;
  ctx.fill();
  ctx.stroke();

  const funcao = comp.propriedades?.funcao || 'CI';
  desenharRotulo(ctx, funcao.toUpperCase(), x + w / 2, y + h / 2, 9);
}

/**
 * Nó de junção: ponto preenchido com a cor escolhida, no mesmo estilo dos pinos.
 * O próprio corpo é o pino (não há haste nem rótulo de pino).
 */
export function desenharNO(ctx, comp, x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const cor = comp.propriedades?.cor || comp.cor || '#2b2b2b';

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = CORES.traco;
  ctx.stroke();
  ctx.restore();
}

/* ===== FLIP-FLOPS ===== */

const ROTULOS_FLIPFLOP = { FF_D: 'D', FF_T: 'T', FF_JK: 'JK', FF_SR: 'SR' };

export function desenharFlipFlop(ctx, comp, x, y, w, h) {
  preparar(ctx);
  const cy = y + h / 2;

  // Corpo retangular
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();

  // Triângulo de clock na entrada CLK (dentro do corpo)
  ctx.beginPath();
  ctx.moveTo(x, cy - 7);
  ctx.lineTo(x + 10, cy);
  ctx.lineTo(x, cy + 7);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Borda de descida: pequena seta para baixo ao lado do triângulo
  if (comp.propriedades?.borda === 'Descida') {
    ctx.beginPath();
    ctx.arc(x + 17, cy, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = CORES.preenchimento;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Tipo do flip-flop (D, T, JK, SR) e estado Q em tempo de simulação
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CORES.texto;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(ROTULOS_FLIPFLOP[comp.tipo] || 'FF', x + w / 2, cy - 12);

  const q = comp.estado?.q;
  const temEstado = q === 0 || q === 1;
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = temEstado ? (q === 1 ? CORES.primaria : CORES.tracoFino) : CORES.pinoIndefinido;
  ctx.fillText(temEstado ? `Q=${q}` : 'Q=?', x + w / 2, cy + 12);
  ctx.restore();
}

/* ===== MAPA ===== */

export const DESENHADORES = {
  NO: desenharNO,
  GND: desenharGND,
  BARRAMENTO: desenharBARRAMENTO,
  RESISTOR: desenharRESISTOR,
  FUSIVEL: desenharFUSIVEL,
  POTENCIOMETRO: desenharPOTENCIOMETRO,
  CAPACITOR: desenharCAPACITOR,
  CAPACITOR_NAO_POLARIZADO: desenharCAPACITOR,
  INDUTOR: desenharINDUTOR,
  TRANSFORMADOR: desenharTRANSFORMADOR,
  TRANSFORMADOR_TOMADA: desenharTRANSFORMADOR_TOMADA,
  LDR: desenharLDR,
  TERMISTOR: desenharTERMISTOR,
  FOTODIODO: desenharFOTODIODO,
  DIODO: desenharDIODO,
  LED: desenharLED,
  TRANSISTOR_NPN: desenharTRANSISTOR_NPN,
  TRANSISTOR_PNP: desenharTRANSISTOR_PNP,
  BATERIA: desenharBATERIA,
  FONTE_AC: desenharFONTE_AC,
  FONTE_POSITIVA: desenharFONTE_POSITIVA,
  CHAVE: desenharCHAVE,
  CHAVE_CONTROLADA: desenharCHAVE_CONTROLADA,
  BOTAO: desenharBOTAO,
  AND: desenharAND,
  OR: desenharOR,
  NOT: desenharNOT,
  NAND: desenharNAND,
  NOR: desenharNOR,
  XOR: desenharXOR,
  XNOR: desenharXNOR,
  BUFFER: desenharBUFFER,
  FF_D: desenharFlipFlop,
  FF_T: desenharFlipFlop,
  FF_JK: desenharFlipFlop,
  FF_SR: desenharFlipFlop,
  DISPLAY_7SEG: desenharDISPLAY_7SEG,
  AMP_OP: desenharAMP_OP,
  CI_GENERICO: desenharCI_GENERICO,
  MEDIDOR: desenharMEDIDOR,
};

function desenharPinosDoComponente(ctx, comp, dim, contextoVisual = {}) {
  const centroX = dim.w / 2;
  const centroY = dim.h / 2;

  const pinosBase = obterPinosAtivosComponente(comp);
  const estiloRealista = ARTES_REALISTAS[comp.tipo] && obterProgressoEstiloRealista() > 0;
  const estiloAlternativo = !estiloRealista
    && comp.tipo === 'LED'
    && comp.propriedades?.estilo === 'Alternativo';
  const pinos = estiloAlternativo
    ? pinosBase.map((pino) => ({ ...pino, ...pinoLEDAlternativo(pino) }))
    : pinosBase;

  for (const pino of pinos) {
    const px = centroX + pino.x;
    const py = centroY + pino.y;

    if (estiloRealista) {
      ctx.save();
      ctx.globalAlpha *= obterProgressoEstiloRealista();
      const cores = [...new Set(contextoVisual.coresConexao?.[pino.id] || [])];
      cores.forEach((cor, indice) => {
        const deslocamento = cores.length > 1 ? (indice - (cores.length - 1) / 2) * 1.53 : 0;
        ctx.beginPath();
        ctx.arc(px + deslocamento, py, cores.length > 1 ? 1.4 : RAIO_CONEXAO_REALISTA, 0, Math.PI * 2);
        ctx.fillStyle = cor;
        ctx.fill();
        ctx.lineWidth = 0.47;
        ctx.strokeStyle = '#4b5358';
        ctx.stroke();
      });

      if (contextoVisual.pinoEmHover?.componenteId === comp.id
        && contextoVisual.pinoEmHover?.pinoId === pino.id) {
        const nome = pino.nome || pino.id;
        ctx.font = '600 8px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const textoLargura = ctx.measureText(nome).width;
        const caixaX = px + 7;
        const caixaY = py - 7;
        ctx.beginPath();
        ctx.roundRect(caixaX, caixaY, textoLargura + 8, 14, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#738087';
        ctx.stroke();
        ctx.fillStyle = '#273238';
        ctx.fillText(nome, caixaX + 4, py);
      }
      ctx.restore();
      continue;
    }

    if (estiloAlternativo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#b8b8b8';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#596168';
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // O rótulo COM do DISPLAY_7SEG já é desenhado fora do corpo em desenharDISPLAY_7SEG
    const nome = (comp.tipo === 'DISPLAY_7SEG' && pino.id === 'com') ? '' : pino.nome;
    const posicaoRotulo = pino.y > 0 ? 'baixo' : 'cima';
    desenharPinoComRotulo(ctx, px, py, pino.valor, nome, posicaoRotulo);
  }
}

function desenharIndicadorDanoCapacitor(ctx, comp, dim) {
  const dano = Math.max(0, Math.min(1, Number(comp.propriedades?.danoPolaridade) || 0));
  if (dano <= 0) return;

  const cx = dim.w / 2;
  const cy = dim.h * 0.56;
  const raio = 5 + dano * 9;
  const brilho = ctx.createRadialGradient(cx, cy, 1, cx, cy, raio);
  brilho.addColorStop(0, `rgba(255, 66, 24, ${0.22 + dano * 0.5})`);
  brilho.addColorStop(1, 'rgba(255, 66, 24, 0)');
  ctx.save();
  ctx.fillStyle = brilho;
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.fill();

  if (comp.estado?.vazando || comp.propriedades?.rompido) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 6);
    ctx.quadraticCurveTo(cx - 11, cy + 13, cx - 8, cy + 16);
    ctx.quadraticCurveTo(cx - 4, cy + 13, cx - 8, cy + 6);
    ctx.fillStyle = comp.propriedades?.rompido ? '#d83a28' : '#9d6a35';
    ctx.fill();
  }

  if (comp.propriedades?.rompido) {
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 8);
    ctx.lineTo(cx - 1, cy - 3);
    ctx.lineTo(cx - 4, cy + 1);
    ctx.lineTo(cx + 2, cy + 5);
    ctx.lineTo(cx + 5, cy + 10);
    ctx.strokeStyle = '#171a1c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Desenha um componente completo com transformação uniforme.
 */
export function desenharComponente(ctx, comp, telaX, telaY, escala, contextoVisual) {
  const dim = dimensoesDoComponente(comp);
  const cx = dim.w / 2;
  const cy = dim.h / 2;

  ctx.save();
  ctx.translate(telaX + cx * escala, telaY + cy * escala);
  ctx.rotate(((comp.rotacao || 0) * Math.PI) / 180);
  ctx.scale(escala, escala);
  ctx.translate(-cx, -cy);

  const desenhador = DESENHADORES[comp.tipo];
  const designPersonalizado = obterDesignPersonalizado(comp.tipo);
  const arteRealista = ARTES_REALISTAS[comp.tipo] || designPersonalizado;
  const progresso = arteRealista ? obterProgressoEstiloRealista() : 0;
  const imagemRealista = arteRealista
    ? comp.tipo === 'FUSIVEL' && comp.propriedades?.queimado === true
      ? obterArteRealistaQueimada(comp.tipo)
      : obterArteRealista(comp.tipo, comp.propriedades)
    : null;
  if (!arteRealista || progresso < 1 || (!imagemRealista && !designPersonalizado)) {
    ctx.save();
    ctx.globalAlpha *= arteRealista && (imagemRealista || designPersonalizado) ? 1 - progresso : 1;
    if (desenhador) desenhador(ctx, comp, 0, 0, dim.w, dim.h);
    else {
      preparar(ctx);
      ctx.beginPath();
      ctx.rect(0, 0, dim.w, dim.h);
      ctx.fill();
      ctx.stroke();
      desenharRotulo(ctx, comp.tipo, cx, cy, 9);
    }
    ctx.restore();
  }
  if (arteRealista && progresso > 0) {
    ctx.save();
    ctx.globalAlpha *= progresso;
    if (imagemRealista || designPersonalizado) {
      if (comp.tipo === 'LED') {
        desenharBrilhoLED(
          ctx,
          cx,
          cy - 13,
          comp.propriedades?.cor || '#ff3b30',
          Math.max(0, Math.min(1, Number(comp.estado?.intensidade) || 0))
        );
        ctx.filter = `hue-rotate(${matizDaCor(comp.propriedades?.cor)}deg)`;
      }
      if (designPersonalizado) {
        desenharDesignPersonalizado(ctx, comp.tipo, designPersonalizado);
      } else {
        ctx.drawImage(imagemRealista, 0, 0, dim.w, dim.h);
      }
      ctx.filter = 'none';
      if (comp.tipo === 'RESISTOR' && imagemRealista) desenharFaixasResistor(ctx, comp, dim, imagemRealista);
      if (comp.tipo === 'CAPACITOR') desenharIndicadorDanoCapacitor(ctx, comp, dim);
    }
    ctx.restore();
  }

  // O nó já desenha o próprio ponto (ele é o pino); o medidor usa pontas soltas
  if (comp.tipo !== 'NO' && comp.tipo !== 'MEDIDOR') {
    desenharPinosDoComponente(ctx, comp, dim, contextoVisual);
  }

  ctx.restore();
}

/**
 * Calcula a posição absoluta de um pino em coordenadas de mundo.
 * Aceita tanto o id do pino (string) quanto o próprio objeto pino.
 */
export function posicaoPino(comp, pinoOuId) {
  const pinos = obterPinosAtivosComponente(comp);
  let pino = (typeof pinoOuId === 'object' && pinoOuId !== null)
    ? pinoOuId
    : pinos.find((p) => p.id === pinoOuId);
  if (comp.tipo === 'RESISTOR' && obterProgressoEstiloRealista() === 0) {
    pino = pinos.find((item) => item.id === pino?.id) || pino;
  }
  if (!pino) return null;

  if (comp.tipo === 'LED'
    && comp.propriedades?.estilo === 'Alternativo'
    && obterProgressoEstiloRealista() === 0) {
    pino = { ...pino, ...pinoLEDAlternativo(pino) };
  }

  const dim = dimensoesDoComponente(comp);
  const cx = dim.w / 2;
  const cy = dim.h / 2;

  const rad = ((comp.rotacao || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rotX = pino.x * cos - pino.y * sin;
  const rotY = pino.x * sin + pino.y * cos;

  return {
    x: comp.x + cx + rotX,
    y: comp.y + cy + rotY,
  };
}

function distanciaPontoSegmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const comprimento = dx * dx + dy * dy;
  const t = comprimento
    ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / comprimento))
    : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function terminalLEDAlternativoEm(comp, x, y, tolerancia = 5) {
  if (obterProgressoEstiloRealista() > 0
    || comp.tipo !== 'LED'
    || comp.propriedades?.estilo !== 'Alternativo') return null;
  const dim = dimensoesDoComponente(comp);
  const cx = comp.x + dim.w / 2;
  const cy = comp.y + dim.h / 2;
  const rad = -((comp.rotacao || 0) * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
  const trajetorias = {
    p1: [[-6, 11], [-6, 23]],
    p2: [[8, 11], [8, 18]],
  };
  let terminal = null;
  let menorDistancia = tolerancia;

  for (const [id, pontos] of Object.entries(trajetorias)) {
    for (let i = 1; i < pontos.length; i++) {
      const [ax, ay] = pontos[i - 1];
      const [bx, by] = pontos[i];
      const distancia = distanciaPontoSegmento(localX, localY, ax, ay, bx, by);
      if (distancia <= menorDistancia) {
        menorDistancia = distancia;
        terminal = id;
      }
    }
  }
  return terminal;
}
