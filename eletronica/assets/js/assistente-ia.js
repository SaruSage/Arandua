/**
 * assistente-ia.js — Assistente de IA integrado ao simulador Arandua.
 *
 * Usa Firebase AI Logic (Gemini Developer API via projeto Firebase `arandua-eb9ef`),
 * permitindo que cada usuário tire dúvidas sobre o próprio circuito sem expor chaves
 * secretas no navegador. Inclui também diagnóstico local automático do circuito.
 */

import { CATALOGO } from './catalogo.js';
import {
  calcularLeituraMedidor,
  formatarCorrente,
  formatarResistencia,
  formatarTensao,
} from './medidor.js';
import { firebaseConfigurado, obterModuloFirebaseAI } from './nuvem.js';

const MODELO_GEMINI = 'gemini-3.5-flash-lite';
const MAX_HISTORICO = 20;

const mensagensChat = [
  {
    autor: 'ia',
    texto: 'Olá! Sou o assistente do Arandua. Posso analisar o circuito que você montou na tela, explicar resultados dos medidores e tirar dúvidas de eletrônica.',
  },
];

let carregandoResposta = false;
let incluirContextoCircuito = true;

function formatarResumoPropriedades(comp) {
  const p = comp.propriedades || {};
  switch (comp.tipo) {
    case 'RESISTOR':
      return `${p.resistencia ?? 1000} Ω`;
    case 'BATERIA':
      return `${p.tensao ?? 9} V`;
    case 'FONTE_POSITIVA':
      return `+${p.tensao ?? 5} V`;
    case 'FONTE_AC': {
      const vp = Number(p.amplitude ?? 12);
      const vef = (vp / Math.SQRT2).toFixed(1);
      return `${vp.toFixed(1)} Vp (${vef} Vef), ${p.frequencia ?? 60} Hz`;
    }
    case 'TRANSFORMADOR':
      return `${p.espirasPrimario ?? 100}:${p.espirasSecundario ?? 100} espiras`;
    case 'CAPACITOR':
    case 'CAPACITOR_NAO_POLARIZADO':
      return `${p.capacitancia ?? 1e-6} F`;
    case 'INDUTOR':
      return `${p.indutancia ?? 1e-3} H`;
    case 'CHAVE':
      return p.fechada ? 'fechada' : 'aberta';
    case 'BOTAO':
      return p.pressionado ? 'pressionado' : 'solto';
    case 'FUSIVEL':
      return `${p.correnteNominal ?? 0.5} A (${p.queimado ? 'QUEIMADO' : 'íntegro'})`;
    case 'LED':
      return `Vf=${p.tensaoDireta ?? 2.0} V, estado=${comp.estado?.aceso ? 'aceso' : 'apagado'}`;
    case 'FF_D':
    case 'FF_T':
    case 'FF_JK':
    case 'FF_SR':
      return `Q=${comp.estado?.q ?? (p.estadoInicial ?? 0)}, /Q=${comp.estado?.qBar ?? (1 - (p.estadoInicial ?? 0))}, borda=${p.borda ?? 'Subida'}`;
    default:
      return '';
  }
}

/**
 * Gera um resumo textual compacto do circuito atual para enviar como contexto à IA.
 */
export function resumirCircuitoParaIA(estado) {
  const circuito = estado?.circuito;
  if (!circuito || !Array.isArray(circuito.componentes) || circuito.componentes.length === 0) {
    return 'Circuito vazio (nenhum componente adicionado no canvas).';
  }

  const linhas = [];
  linhas.push(`Simulação: ${estado.simulando ? 'ATIVA' : 'PARADA'}`);
  linhas.push(`Componentes (${circuito.componentes.length}):`);

  for (const comp of circuito.componentes) {
    const rotulo = CATALOGO[comp.tipo]?.rotulo || comp.tipo;
    const nome = comp.nomeCustom ? ` "${comp.nomeCustom}"` : '';
    const extra = formatarResumoPropriedades(comp);
    linhas.push(`- ${comp.id} [${comp.tipo} / ${rotulo}${nome}]${extra ? `: ${extra}` : ''}`);
  }

  linhas.push(`Ligações (${circuito.fios.length} fios):`);
  for (const fio of circuito.fios.slice(0, 60)) {
    linhas.push(`- ${fio.origem.componente}.${fio.origem.pino} -> ${fio.destino.componente}.${fio.destino.pino}`);
  }
  if (circuito.fios.length > 60) {
    linhas.push(`... (+${circuito.fios.length - 60} fios)`);
  }

  const medidores = circuito.componentes.filter((c) => c.tipo === 'MEDIDOR');
  if (medidores.length > 0) {
    linhas.push('Leituras dos Medidores:');
    for (const med of medidores) {
      const l = calcularLeituraMedidor(circuito, med, estado.resultado, estado.simulando);
      linhas.push(
        `- ${med.id}: V=${formatarTensao(l.tensao)}, I=${formatarCorrente(l.corrente)}, R=${formatarResistencia(l.resistencia)} (Ponta+: ${l.contatoVermelho ? 'conectada' : 'solta'}, Ponta-: ${l.contatoPreto ? 'conectada' : 'solta'})`
      );
    }
  }

  const avisos = estado.resultado?.avisos || [];
  if (avisos.length > 0) {
    linhas.push('Avisos da simulação:');
    for (const aviso of avisos) {
      linhas.push(`- ${aviso}`);
    }
  }

  return linhas.join('\n');
}

/**
 * Executa verificações locais rápidas no circuito para detectar erros comuns.
 */
export function diagnosticarCircuitoLocal(estado) {
  const circuito = estado?.circuito;
  if (!circuito || circuito.componentes.length === 0) {
    return ['O canvas está vazio. Adicione componentes pela paleta à esquerda ou carregue um circuito em "Exemplos".'];
  }

  const achados = [];
  const comps = circuito.componentes;
  const fios = circuito.fios || [];

  if (!estado.simulando) {
    achados.push('A simulação está parada — clique em "Simular" no topo para calcular tensões e correntes.');
  }

  const chavesAbertas = comps.filter((c) => c.tipo === 'CHAVE' && !c.propriedades?.fechada);
  if (chavesAbertas.length > 0) {
    achados.push(`Há ${chavesAbertas.length} chave(s) aberta(s) (${chavesAbertas.map((c) => c.nomeCustom || c.id).join(', ')}). Clique na chave para fechá-la.`);
  }

  const fusiveisQueimados = comps.filter((c) => c.tipo === 'FUSIVEL' && c.propriedades?.queimado);
  if (fusiveisQueimados.length > 0) {
    achados.push('Há fusível queimado no circuito; troque-o nas propriedades do componente após reduzir a corrente.');
  }

  const capsInvertidos = comps.filter((c) => c.tipo === 'CAPACITOR' && (c.estado?.statusDano && c.estado.statusDano !== 'integro'));
  if (capsInvertidos.length > 0) {
    achados.push('Um capacitor polarizado está sofrendo polaridade invertida. Inverta os terminais (+ e −) ou use capacitor não polarizado para AC.');
  }

  const temFontePositiva = comps.some((c) => c.tipo === 'FONTE_POSITIVA');
  const temGND = comps.some((c) => c.tipo === 'GND');
  if (temFontePositiva && !temGND) {
    achados.push('Você usou "Fonte Positiva" sem um componente "GND" para fechar o caminho de retorno.');
  }

  const nosSoltos = comps.filter(
    (c) => c.tipo === 'NO' && !fios.some((f) => f.origem?.componente === c.id || f.destino?.componente === c.id)
  );
  if (nosSoltos.length > 0) {
    achados.push(`Existem ${nosSoltos.length} nó(s) desconectado(s) sem fios ligados.`);
  }

  const trafos = comps.filter((c) => c.tipo === 'TRANSFORMADOR');
  const fontesAC = comps.filter((c) => c.tipo === 'FONTE_AC');
  if (trafos.length > 0 && fontesAC.length > 0) {
    const vp = Number(fontesAC[0].propriedades?.amplitude ?? 12);
    const t = trafos[0];
    const rel = (Number(t.propriedades?.espirasSecundario) || 100) / Math.max(Number(t.propriedades?.espirasPrimario) || 100, 1);
    const vSec = vp * rel;
    if (vSec < 3.4 && comps.some((c) => c.tipo === 'LED') && comps.some((c) => c.tipo === 'DIODO')) {
      achados.push(`A tensão de pico no secundário do transformador está baixa (~${vSec.toFixed(1)} Vp) para vencer a queda dos diodos + LED (~3,4 V). Aumente a Fonte AC (ex.: 127 Vef).`);
    }
  }

  for (const aviso of estado.resultado?.avisos || []) {
    achados.push(aviso);
  }

  if (achados.length === 0) {
    achados.push('Nenhum erro estrutural óbvio detectado localmente.');
  }

  return achados;
}

/**
 * Envia uma pergunta ao modelo Gemini via Firebase AI Logic com o contexto do circuito.
 */
export async function consultarAssistenteIA(pergunta, estado, usarContexto = true) {
  const diagnostico = diagnosticarCircuitoLocal(estado);

  if (!firebaseConfigurado()) {
    return {
      ok: false,
      origem: 'local',
      texto: `Firebase não configurado neste ambiente.\n\n**Diagnóstico rápido do circuito:**\n${diagnostico.map((d) => `• ${d}`).join('\n')}`,
    };
  }

  const instrucaoSistema = [
    'Você é o Assistente Didático de Eletrônica do simulador Arandua.',
    'Responda sempre em português do Brasil, de forma clara, objetiva e educativa.',
    'Quando houver um circuito no contexto, baseie sua explicação exatamente nos componentes, valores, conexões, avisos e leituras de medidores informados.',
    'Não invente componentes que não estejam no resumo.',
  ].join(' ');

  const contexto = usarContexto
    ? `\n\n[ESTADO ATUAL DO CIRCUITO NO SIMULADOR]\n${resumirCircuitoParaIA(estado)}\n\n[VERIFICAÇÕES LOCAIS]\n${diagnostico.map((d) => `- ${d}`).join('\n')}`
    : '';

  const promptCompleto = `${pergunta.trim()}${contexto}`;

  try {
    const { instancia, aiMod } = await obterModuloFirebaseAI();
    const { getAI, getGenerativeModel, GoogleAIBackend } = aiMod;
    const ai = getAI(instancia, { backend: new GoogleAIBackend() });
    const model = getGenerativeModel(ai, {
      model: MODELO_GEMINI,
      systemInstruction: instrucaoSistema,
    });

    const resultado = await model.generateContent(promptCompleto);
    const texto = resultado?.response?.text?.() || 'Não recebi texto de resposta do modelo.';
    return { ok: true, origem: 'firebase-ai', texto: texto.trim() };
  } catch (erro) {
    console.warn('Erro ao consultar Firebase AI Logic:', erro);
    const msg = erro?.message || String(erro);
    const precisaAtivar = /API has not been used|not enabled|PERMISSION_DENIED/i.test(msg);
    const dicaConsole = precisaAtivar
      ? `Ative **AI Logic (Gemini Developer API)** no Console do Firebase (\`arandua-eb9ef\`).\nDetalhe técnico: \`${msg}\``
      : `Não foi possível consultar a IA: \`${msg}\``;

    return {
      ok: false,
      origem: 'fallback',
      texto: `${dicaConsole}\n\n**Diagnóstico local do seu circuito:**\n${diagnostico.map((d) => `• ${d}`).join('\n')}`,
    };
  }
}

function escaparHtmlTexto(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatarMensagemHTML(texto) {
  return escaparHtmlTexto(texto)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

/**
 * Monta a interface do pop-up do Assistente IA.
 */
export function montarCorpoAssistenteIA(corpo, estado) {
  corpo.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'ia-wrap';

  const lista = document.createElement('div');
  lista.className = 'ia-mensagens';

  function renderizarMensagens() {
    lista.innerHTML = '';
    for (const msg of mensagensChat) {
      const item = document.createElement('div');
      item.className = `ia-msg ia-msg-${msg.autor}`;
      item.innerHTML = `<div class="ia-msg-bolha">${formatarMensagemHTML(msg.texto)}</div>`;
      lista.appendChild(item);
    }
    if (carregandoResposta) {
      const digitando = document.createElement('div');
      digitando.className = 'ia-msg ia-msg-ia';
      digitando.innerHTML = '<div class="ia-msg-bolha ia-digitando">Analisando circuito...</div>';
      lista.appendChild(digitando);
    }
    lista.scrollTop = lista.scrollHeight;
  }

  // Sugestões rápidas
  const sugestoes = document.createElement('div');
  sugestoes.className = 'ia-sugestoes';
  for (const textoSugestao of [
    'Analisar meu circuito',
    'Por que não funciona?',
    'Explicar leituras do medidor',
  ]) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'ia-chip';
    chip.textContent = textoSugestao;
    chip.addEventListener('click', () => enviarPergunta(textoSugestao));
    sugestoes.appendChild(chip);
  }

  // Opções de contexto + limpar
  const barraOpcoes = document.createElement('div');
  barraOpcoes.className = 'ia-opcoes';

  const labelCtx = document.createElement('label');
  labelCtx.className = 'ia-contexto-toggle';
  const chkCtx = document.createElement('input');
  chkCtx.type = 'checkbox';
  chkCtx.checked = incluirContextoCircuito;
  chkCtx.addEventListener('change', () => {
    incluirContextoCircuito = chkCtx.checked;
  });
  labelCtx.appendChild(chkCtx);
  labelCtx.appendChild(document.createTextNode(' Enviar circuito atual'));
  barraOpcoes.appendChild(labelCtx);

  const btnLimpar = document.createElement('button');
  btnLimpar.type = 'button';
  btnLimpar.className = 'ia-btn-limpar';
  btnLimpar.textContent = 'Limpar chat';
  btnLimpar.addEventListener('click', () => {
    mensagensChat.splice(1);
    renderizarMensagens();
  });
  barraOpcoes.appendChild(btnLimpar);

  // Formulário de envio
  const form = document.createElement('form');
  form.className = 'ia-form';

  const textarea = document.createElement('textarea');
  textarea.className = 'ia-input';
  textarea.rows = 2;
  textarea.placeholder = 'Pergunte sobre seu circuito ou componente...';

  const btnEnviar = document.createElement('button');
  btnEnviar.type = 'submit';
  btnEnviar.className = 'ia-btn-enviar';
  btnEnviar.textContent = 'Enviar';

  async function enviarPergunta(textoCustom = null) {
    if (carregandoResposta) return;
    const pergunta = (textoCustom ?? textarea.value).trim();
    if (!pergunta) return;

    if (!textoCustom) textarea.value = '';
    mensagensChat.push({ autor: 'usuario', texto: pergunta });
    if (mensagensChat.length > MAX_HISTORICO) {
      mensagensChat.splice(1, mensagensChat.length - MAX_HISTORICO);
    }

    carregandoResposta = true;
    btnEnviar.disabled = true;
    renderizarMensagens();

    const resp = await consultarAssistenteIA(pergunta, estado, incluirContextoCircuito);
    carregandoResposta = false;
    btnEnviar.disabled = false;

    mensagensChat.push({ autor: 'ia', texto: resp.texto });
    renderizarMensagens();
  }

  textarea.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarPergunta();
    }
  });
  textarea.addEventListener('mousedown', (e) => e.stopPropagation());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    enviarPergunta();
  });

  form.appendChild(textarea);
  form.appendChild(btnEnviar);

  wrap.appendChild(lista);
  wrap.appendChild(sugestoes);
  wrap.appendChild(barraOpcoes);
  wrap.appendChild(form);
  corpo.appendChild(wrap);

  renderizarMensagens();
}
