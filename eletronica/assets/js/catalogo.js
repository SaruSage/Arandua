/**
 * catalogo.js — Definição de todos os componentes eletrônicos.
 * Cada componente declara seus pinos, propriedades editáveis e
 * como o solver deve tratá-lo.
 */

import {
  ARTES_REALISTAS,
  ESPACAMENTO_FUROS_BARRAMENTO,
  LARGURA_BARRAMENTO_REALISTA,
  MARGEM_FUROS_BARRAMENTO,
  obterProgressoEstiloRealista,
} from './visual.js';
import { obterDesignPersonalizado } from './designs-componentes.js';

/**
 * Tipos de modelo de simulação:
 * - 'linear'      → resolve com lei de Ohm
 * - 'nao-linear'  → usa modelo exponencial (diodo, transistor)
 * - 'fonte'       → impõe tensão ou corrente entre dois pinos
 * - 'fonte-positiva' → impõe tensão positiva em relação ao GND global
 * - 'terra'       → referência de terra global
 * - 'chave'       → abre ou fecha o circuito
 * - 'chave-controlada' → chave acionada pelo nível lógico do pino de controle
 * - 'logica'      → porta lógica (simulada em tensão)
 * - 'composto'    → sub-circuito interno (amp-op, display, CI)
 * - 'barramento'  → conjunto configurável de pinos
 */
/** Propriedades comuns a todos os flip-flops (modelo 'flipflop': memória Q + disparo por borda). */
const PROPRIEDADES_FLIPFLOP = {
  borda: {
    tipo: 'select',
    valor: 'Subida',
    opcoes: ['Subida', 'Descida'],
    rotulo: 'Disparo do clock (borda)',
  },
  qInicial: {
    tipo: 'select',
    valor: '0',
    opcoes: ['0', '1'],
    rotulo: 'Estado inicial de Q',
  },
};

export const CATALOGO = {
  /* ===== PASSIVOS LINEARES ===== */

  RESISTOR: {
    rotulo: 'Resistor',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -32, y: 0, nome: 'A' },
      { id: 'p2', x: 32, y: 0, nome: 'B' },
    ],
    propriedades: {
      resistencia: { tipo: 'numero', valor: 1000, min: 1, max: 1e7, unidade: 'Ω', rotulo: 'Resistência' },
    },
    dimensoes: { w: 64, h: 30 },
  },

  FUSIVEL: {
    nome: 'Fusível',
    rotulo: 'Fusível',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -32, y: 0, nome: 'A' },
      { id: 'p2', x: 32, y: 0, nome: 'B' },
    ],
    dimensoes: { w: 64, h: 30 },
    padrao: {
      correnteNominal: 0.5,   // ampères
      resistencia: 0.01,      // ohms (quase um fio)
      queimado: false,
    },
    propriedades: {
      correnteNominal: { tipo: 'numero', valor: 0.5, min: 0.01, step: 0.01, unidade: 'A', rotulo: 'Corrente nominal (A)' },
      resistencia: { tipo: 'numero', valor: 0.01, min: 0.001, step: 0.001, unidade: 'Ω', rotulo: 'Resistência (Ω)' },
    },
  },

  POTENCIOMETRO: {
    rotulo: 'Potenciômetro',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -32, y: 0, nome: 'A' },
      { id: 'p2', x: 32, y: 0, nome: 'B' },
      { id: 'p3', x: 0, y: -22, nome: 'Cursor' },
    ],
    propriedades: {
      resistencia: { tipo: 'numero', valor: 10000, min: 1, max: 1e6, unidade: 'Ω', rotulo: 'Resistência total' },
      posicao: { tipo: 'numero', valor: 0.5, min: 0, max: 1, step: 0.01, rotulo: 'Posição do cursor' },
    },
    dimensoes: { w: 64, h: 30 },
  },

  CAPACITOR: {
    rotulo: 'Capacitor polarizado',
    categoria: 'Passivos',
    modelo: 'linear',
    padrao: {
      danoPolaridade: 0,
      rompido: false,
    },
    pinos: [
      { id: 'p1', x: -18, y: 0, nome: '+' },
      { id: 'p2', x: 18, y: 0, nome: '−' },
    ],
    propriedades: {
      capacitancia: { tipo: 'numero', valor: 1e-6, min: 1e-12, max: 1, unidade: 'F', rotulo: 'Capacitância' },
      tensaoInicial: { tipo: 'numero', valor: 0, min: -100, max: 100, unidade: 'V', rotulo: 'Tensão inicial' },
    },
    dimensoes: { w: 36, h: 30 },
  },

  CAPACITOR_NAO_POLARIZADO: {
    rotulo: 'Capacitor não polarizado',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -18, y: 0, nome: '1' },
      { id: 'p2', x: 18, y: 0, nome: '2' },
    ],
    propriedades: {
      capacitancia: { tipo: 'numero', valor: 1e-6, min: 1e-12, max: 1, unidade: 'F', rotulo: 'Capacitância' },
      tensaoInicial: { tipo: 'numero', valor: 0, min: -100, max: 100, unidade: 'V', rotulo: 'Tensão inicial' },
    },
    dimensoes: { w: 36, h: 30 },
  },

  INDUTOR: {
    rotulo: 'Indutor',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -22, y: 0, nome: 'A' },
      { id: 'p2', x: 22, y: 0, nome: 'B' },
    ],
    propriedades: {
      indutancia: { tipo: 'numero', valor: 1e-3, min: 1e-9, max: 10, unidade: 'H', rotulo: 'Indutância' },
    },
    dimensoes: { w: 44, h: 20 },
  },

  TRANSFORMADOR: {
    rotulo: 'Transformador',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -64, y: -24, nome: 'P1' },
      { id: 'p2', x: -64, y: 24, nome: 'P2' },
      { id: 's1', x: 64, y: -24, nome: 'S1' },
      { id: 's2', x: 64, y: 24, nome: 'S2' },
    ],
    propriedades: {
      espirasPrimario: { tipo: 'numero', valor: 100, min: 1, max: 10000, rotulo: 'Espiras primário' },
      espirasSecundario: { tipo: 'numero', valor: 100, min: 1, max: 10000, rotulo: 'Espiras secundário' },
    },
    dimensoes: { w: 128, h: 96 },
  },

  TRANSFORMADOR_TOMADA: {
    rotulo: 'Transformador 127/220 V · 12-0-12 V',
    categoria: 'Passivos',
    modelo: 'linear',
    pinos: [
      { id: 'p0', x: -64, y: -40, nome: '0 V' },
      { id: 'p127', x: -64, y: 0, nome: '127 V' },
      { id: 'p220', x: -64, y: 40, nome: '220 V' },
      { id: 's12a', x: 64, y: -40, nome: '12 V' },
      { id: 's0', x: 64, y: 0, nome: '0 V' },
      { id: 's12b', x: 64, y: 40, nome: '12 V' },
    ],
    propriedades: {
      espirasP0P127: { tipo: 'numero', valor: 635, min: 1, max: 10000, rotulo: 'Espiras: 0–127 V' },
      espirasP127P220: { tipo: 'numero', valor: 465, min: 1, max: 10000, rotulo: 'Espiras: 127–220 V' },
      espirasMeiaSecundaria: { tipo: 'numero', valor: 60, min: 1, max: 10000, rotulo: 'Espiras: cada meia-secundária' },
    },
    dimensoes: { w: 128, h: 112 },
  },

  /**
   * Nó: ponto de junção passivo. Um único pino que aceita quantos fios o usuário
   * quiser. Não impõe nenhuma restrição elétrica (apenas une os fios no mesmo nó).
   * Pode ter cor e nome personalizados.
   */
  NO: {
    nome: 'Nó',
    rotulo: 'Nó',
    categoria: 'Conexões',
    modelo: 'no',
    pinos: [
      { id: 'p', x: 0, y: 0, nome: '' },
    ],
    propriedades: {
      cor: { tipo: 'cor', valor: '#2b2b2b', rotulo: 'Cor' },
    },
    dimensoes: { w: 20, h: 20 },
    semMontagem: true,
  },

  GND: {
    rotulo: 'GND',
    categoria: 'Fontes',
    modelo: 'terra',
    pinos: [
      { id: 'p', x: 0, y: -26, nome: '' },
    ],
    dimensoes: { w: 48, h: 64 },
    semMontagem: true,
  },

  BARRAMENTO: {
    rotulo: 'Barramento',
    categoria: 'Conexões',
    modelo: 'barramento',
    pinos: [
      { id: 'p1', x: 0, y: -18, nome: '1' },
      { id: 'p2', x: 0, y: -6, nome: '2' },
      { id: 'p3', x: 0, y: 6, nome: '3' },
      { id: 'p4', x: 0, y: 18, nome: '4' },
    ],
    propriedades: {
      quantidadePinos: {
        tipo: 'select',
        valor: 4,
        opcoes: Array.from({ length: 13 }, (_, indice) => indice + 4),
        rotulo: 'Quantidade de pinos',
      },
      conectadoInternamente: {
        tipo: 'booleano',
        valor: false,
        rotulo: 'Conectados internamente',
      },
    },
    dimensoes: { w: LARGURA_BARRAMENTO_REALISTA, h: 2 * MARGEM_FUROS_BARRAMENTO + 3 * ESPACAMENTO_FUROS_BARRAMENTO },
    semMontagem: true,
  },

  /* ===== PASSIVOS SENSÍVEIS ===== */

  LDR: {
    rotulo: 'LDR',
    categoria: 'Sensores',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -22, y: 0, nome: 'A' },
      { id: 'p2', x: 22, y: 0, nome: 'B' },
    ],
    propriedades: {
      resistenciaClaro: { tipo: 'numero', valor: 1000, min: 1, max: 1e6, unidade: 'Ω', rotulo: 'R com luz' },
      resistenciaEscuro: { tipo: 'numero', valor: 1000000, min: 1, max: 1e8, unidade: 'Ω', rotulo: 'R no escuro' },
    },
    dimensoes: { w: 44, h: 30 },
  },

  TERMISTOR: {
    rotulo: 'Termistor NTC',
    categoria: 'Sensores',
    modelo: 'linear',
    pinos: [
      { id: 'p1', x: -22, y: 0, nome: 'A' },
      { id: 'p2', x: 22, y: 0, nome: 'B' },
    ],
    propriedades: {
      resistenciaNominal: { tipo: 'numero', valor: 10000, min: 1, max: 1e6, unidade: 'Ω', rotulo: 'R a 25°C' },
      coeficiente: { tipo: 'numero', valor: 3950, min: 100, max: 10000, rotulo: 'Coeficiente B' },
    },
    dimensoes: { w: 44, h: 30 },
  },

  FOTODIODO: {
    rotulo: 'Fotodiodo',
    categoria: 'Sensores',
    modelo: 'nao-linear',
    pinos: [
      { id: 'p1', x: -20, y: 0, nome: 'A' },
      { id: 'p2', x: 20, y: 0, nome: 'K' },
    ],
    propriedades: {
      sensibilidade: { tipo: 'numero', valor: 0.5, min: 0.01, max: 1, step: 0.01, rotulo: 'Sensibilidade' },
    },
    dimensoes: { w: 40, h: 26 },
  },

  /* ===== SEMICONDUTORES ===== */

  DIODO: {
    rotulo: 'Diodo',
    categoria: 'Semicondutores',
    modelo: 'nao-linear',
    pinos: [
      { id: 'p1', x: -20, y: 0, nome: 'A' },
      { id: 'p2', x: 20, y: 0, nome: 'K' },
    ],
    propriedades: {
      tensaoDireta: { tipo: 'numero', valor: 0.7, min: 0.1, max: 2, step: 0.01, unidade: 'V', rotulo: 'Vf' },
      correnteSaturacao: { tipo: 'numero', valor: 1e-12, min: 1e-15, max: 1e-6, unidade: 'A', rotulo: 'Is' },
    },
    dimensoes: { w: 40, h: 26 },
  },

  LED: {
    rotulo: 'LED',
    categoria: 'Semicondutores',
    modelo: 'nao-linear',
    pinos: [
      { id: 'p1', x: -20, y: 0, nome: 'A' },
      { id: 'p2', x: 20, y: 0, nome: 'K' },
    ],
    propriedades: {
      cor: { tipo: 'cor', valor: '#ff3b30', rotulo: 'Cor' },
      estilo: { tipo: 'select', valor: 'Padrão', opcoes: ['Padrão', 'Alternativo'], rotulo: 'Estilo de design' },
      tensaoDireta: { tipo: 'numero', valor: 2.0, min: 1.2, max: 3.6, step: 0.1, unidade: 'V', rotulo: 'Vf' },
      correnteNominal: { tipo: 'numero', valor: 0.02, min: 0.001, max: 0.1, step: 0.001, unidade: 'A', rotulo: 'Corrente nominal' },
    },
    dimensoes: { w: 40, h: 26 },
  },

  TRANSISTOR_NPN: {
    rotulo: 'Transistor NPN',
    categoria: 'Semicondutores',
    modelo: 'nao-linear',
    pinos: [
      { id: 'b', x: -30, y: 0, nome: 'B' },
      { id: 'c', x: 24, y: -24, nome: 'C' },
      { id: 'e', x: 24, y: 24, nome: 'E' },
    ],
    propriedades: {
      ganho: { tipo: 'numero', valor: 100, min: 10, max: 1000, rotulo: 'β (hFE)' },
      tensaoBaseEmissor: { tipo: 'numero', valor: 0.7, min: 0.5, max: 0.9, step: 0.01, unidade: 'V', rotulo: 'Vbe' },
    },
    dimensoes: { w: 72 * 5 / 7, h: 72 * 5 / 7 },
  },

  TRANSISTOR_PNP: {
    rotulo: 'Transistor PNP',
    categoria: 'Semicondutores',
    modelo: 'nao-linear',
    pinos: [
      { id: 'b', x: -30, y: 0, nome: 'B' },
      { id: 'c', x: 24, y: 24, nome: 'C' },
      { id: 'e', x: 24, y: -24, nome: 'E' },
    ],
    propriedades: {
      ganho: { tipo: 'numero', valor: 100, min: 10, max: 1000, rotulo: 'β (hFE)' },
      tensaoBaseEmissor: { tipo: 'numero', valor: -0.7, min: -0.9, max: -0.5, step: 0.01, unidade: 'V', rotulo: 'Vbe' },
    },
    dimensoes: { w: 72 * 5 / 7, h: 72 * 5 / 7 },
  },

  /* ===== FONTES E CHAVES ===== */

  BATERIA: {
    rotulo: 'Bateria',
    categoria: 'Fontes',
    modelo: 'fonte',
    pinos: [
      { id: 'p1', x: -20, y: 0, nome: '+' },
      { id: 'p2', x: 20, y: 0, nome: '−' },
    ],
    propriedades: {
      tensao: { tipo: 'numero', valor: 9, min: 0.1, max: 100, step: 0.1, unidade: 'V', rotulo: 'Tensão' },
    },
    dimensoes: { w: 40, h: 30 },
  },

  FONTE_AC: {
    rotulo: 'Fonte AC',
    categoria: 'Fontes',
    modelo: 'fonte',
    pinos: [
      { id: 'p1', x: -20, y: 0, nome: 'A' },
      { id: 'p2', x: 20, y: 0, nome: 'B' },
    ],
    propriedades: {
      amplitude: { tipo: 'numero', valor: 12, min: 0.1, max: 500, step: 0.1, unidade: 'V', rotulo: 'Tensão máxima (Vp)' },
      frequencia: { tipo: 'numero', valor: 60, min: 0.1, max: 10000, unidade: 'Hz', rotulo: 'Frequência' },
    },
    dimensoes: { w: 40, h: 30 },
  },

  FONTE_POSITIVA: {
    rotulo: 'Fonte Positiva',
    categoria: 'Fontes',
    modelo: 'fonte-positiva',
    pinos: [
      { id: 'p', x: 32, y: 0, nome: '+' },
    ],
    propriedades: {
      tensao: { tipo: 'numero', valor: 5, min: 0.1, max: 100, step: 0.1, unidade: 'V', rotulo: 'Tensão positiva' },
    },
    dimensoes: { w: 72, h: 48 },
    semMontagem: true,
  },

  CHAVE: {
    rotulo: 'Chave',
    categoria: 'Fontes',
    modelo: 'chave',
    pinos: [
      { id: 'p1', x: -24, y: 0, nome: 'A' },
      { id: 'p1b', x: -24, y: 0, nome: '' },
      { id: 'p2', x: 24, y: 0, nome: 'B' },
      { id: 'p2b', x: 24, y: 0, nome: '' },
    ],
    propriedades: {
      fechada: { tipo: 'booleano', valor: false, rotulo: 'Fechada' },
    },
    dimensoes: { w: 48, h: 34 },
  },

  CHAVE_CONTROLADA: {
    rotulo: 'Chave Controlada',
    categoria: 'Montagem',
    modelo: 'chave-controlada',
    pinos: [
      { id: 'p1', x: -24, y: 0, nome: 'A' },
      { id: 'p1b', x: -24, y: 0, nome: '' },
      { id: 'p2', x: 24, y: 0, nome: 'B' },
      { id: 'p2b', x: 24, y: 0, nome: '' },
      { id: 'controle', x: 0, y: -18, nome: 'C' },
    ],
    dimensoes: { w: 48, h: 38 },
  },

  BOTAO: {
    rotulo: 'Botão',
    categoria: 'Fontes',
    modelo: 'chave',
    pinos: [
      { id: 'p1', x: -24, y: 0, nome: 'A' },
      { id: 'p2', x: 24, y: 0, nome: 'B' },
    ],
    propriedades: {
      pressionado: { tipo: 'booleano', valor: false, rotulo: 'Pressionado' },
    },
    dimensoes: { w: 48, h: 46 },
  },

  /* ===== LÓGICA ===== */

  AND: {
    rotulo: 'AND',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 32, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'AND',
  },

  OR: {
    rotulo: 'OR',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 32, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'OR',
  },

  NOT: {
    rotulo: 'NOT',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -20, y: 0, nome: 'A' },
      { id: 'y', x: 20, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 48, h: 26 },
    montagem: 'NOT',
  },

  NAND: {
    rotulo: 'NAND',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 34, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'NAND',
  },

  NOR: {
    rotulo: 'NOR',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 34, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'NOR',
  },

  XOR: {
    rotulo: 'XOR',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 32, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'XOR',
  },

  XNOR: {
    rotulo: 'XNOR',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: -9, nome: 'A' },
      { id: 'b', x: -32, y: 9, nome: 'B' },
      { id: 'y', x: 34, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 40 },
    montagem: 'XNOR',
  },

  BUFFER: {
    rotulo: 'Buffer',
    categoria: 'Lógica',
    modelo: 'logica',
    pinos: [
      { id: 'a', x: -32, y: 0, nome: 'A' },
      { id: 'y', x: 32, y: 0, nome: 'Y' },
    ],
    propriedades: {
      familia: { tipo: 'select', valor: 'CMOS', opcoes: ['CMOS', 'TTL'], rotulo: 'Família' },
    },
    dimensoes: { w: 64, h: 36 },
    montagem: 'BUFFER',
  },

  /* ===== COMPOSTOS ===== */

  DISPLAY_7SEG: {
    rotulo: 'Display 7 seg',
    categoria: 'Compostos',
    modelo: 'composto',
    pinos: [
      { id: 'a', x: -34, y: -30, nome: 'a' },
      { id: 'b', x: -34, y: -18, nome: 'b' },
      { id: 'c', x: -34, y: -6, nome: 'c' },
      { id: 'd', x: -34, y: 6, nome: 'd' },
      { id: 'e', x: -34, y: 18, nome: 'e' },
      { id: 'f', x: -34, y: 30, nome: 'f' },
      { id: 'g', x: 34, y: -12, nome: 'g' },
      { id: 'com', x: 34, y: 12, nome: 'COM' },
    ],
    propriedades: {
      cor: { tipo: 'cor', valor: '#ff3b30', rotulo: 'Cor' },
      tipo: { tipo: 'select', valor: 'cátodo comum', opcoes: ['cátodo comum', 'ânodo comum'], rotulo: 'Tipo' },
    },
    dimensoes: { w: 56, h: 76 },
    montagem: 'DISPLAY_7SEG',
  },

  AMP_OP: {
    rotulo: 'Amp. Operacional',
    categoria: 'Compostos',
    modelo: 'composto',
    pinos: [
      { id: 'inm', x: -32, y: -12, nome: '−' },
      { id: 'inp', x: -32, y: 12, nome: '+' },
      { id: 'out', x: 32, y: 0, nome: 'OUT' },
      { id: 'vmais', x: 0, y: -30, nome: 'V+' },
      { id: 'vmenos', x: 0, y: 30, nome: 'V−' },
    ],
    propriedades: {
      ganho: { tipo: 'numero', valor: 100000, min: 1000, max: 1e7, rotulo: 'Ganho A' },
      tensaoTrilhoPositivo: { tipo: 'numero', valor: 12, min: 0, max: 100, unidade: 'V', rotulo: 'V+ trilho' },
      tensaoTrilhoNegativo: { tipo: 'numero', valor: -12, min: -100, max: 0, unidade: 'V', rotulo: 'V− trilho' },
    },
    dimensoes: { w: 60, h: 52 },
    montagem: 'AMP_OP',
  },

  CI_GENERICO: {
    rotulo: 'CI',
    categoria: 'Compostos',
    modelo: 'composto',
    pinos: [
      { id: 'p1', x: -30, y: -20, nome: '1' },
      { id: 'p2', x: -30, y: -8, nome: '2' },
      { id: 'p3', x: -30, y: 4, nome: '3' },
      { id: 'p4', x: -30, y: 16, nome: '4' },
      { id: 'p5', x: 30, y: -20, nome: '5' },
      { id: 'p6', x: 30, y: -8, nome: '6' },
      { id: 'p7', x: 30, y: 4, nome: '7' },
      { id: 'p8', x: 30, y: 16, nome: '8' },
    ],
    propriedades: {
      funcao: {
        tipo: 'select',
        valor: 'buffer',
        opcoes: ['buffer', 'inversor', 'AND', 'OR', 'NAND', 'NOR'],
        rotulo: 'Função interna',
      },
    },
    dimensoes: { w: 60, h: 56 },
    montagem: 'CI_GENERICO',
  },

  /* ===== FLIP-FLOPS (LÓGICA SEQUENCIAL) ===== */

  FF_D: {
    rotulo: 'Flip-Flop D',
    categoria: 'Flip-Flops',
    modelo: 'flipflop',
    pinos: [
      { id: 'd', x: -32, y: -22, nome: 'D' },
      { id: 'clk', x: -32, y: 0, nome: 'CLK' },
      { id: 'q', x: 32, y: -22, nome: 'Q' },
      { id: 'qn', x: 32, y: 22, nome: '/Q' },
      { id: 'set', x: 0, y: -42, nome: 'SET' },
      { id: 'rst', x: 0, y: 42, nome: 'RST' },
    ],
    propriedades: { ...PROPRIEDADES_FLIPFLOP },
    dimensoes: { w: 64, h: 84 },
    montagem: 'FF_D',
  },

  FF_T: {
    rotulo: 'Flip-Flop T',
    categoria: 'Flip-Flops',
    modelo: 'flipflop',
    pinos: [
      { id: 't', x: -32, y: -22, nome: 'T' },
      { id: 'clk', x: -32, y: 0, nome: 'CLK' },
      { id: 'q', x: 32, y: -22, nome: 'Q' },
      { id: 'qn', x: 32, y: 22, nome: '/Q' },
      { id: 'set', x: 0, y: -42, nome: 'SET' },
      { id: 'rst', x: 0, y: 42, nome: 'RST' },
    ],
    propriedades: { ...PROPRIEDADES_FLIPFLOP },
    dimensoes: { w: 64, h: 84 },
    montagem: 'FF_T',
  },

  FF_JK: {
    rotulo: 'Flip-Flop JK',
    categoria: 'Flip-Flops',
    modelo: 'flipflop',
    pinos: [
      { id: 'j', x: -32, y: -22, nome: 'J' },
      { id: 'clk', x: -32, y: 0, nome: 'CLK' },
      { id: 'k', x: -32, y: 22, nome: 'K' },
      { id: 'q', x: 32, y: -22, nome: 'Q' },
      { id: 'qn', x: 32, y: 22, nome: '/Q' },
      { id: 'set', x: 0, y: -42, nome: 'SET' },
      { id: 'rst', x: 0, y: 42, nome: 'RST' },
    ],
    propriedades: { ...PROPRIEDADES_FLIPFLOP },
    dimensoes: { w: 64, h: 84 },
    montagem: 'FF_JK',
  },

  FF_SR: {
    rotulo: 'Flip-Flop SR',
    categoria: 'Flip-Flops',
    modelo: 'flipflop',
    pinos: [
      { id: 's', x: -32, y: -22, nome: 'S' },
      { id: 'clk', x: -32, y: 0, nome: 'CLK' },
      { id: 'r', x: -32, y: 22, nome: 'R' },
      { id: 'q', x: 32, y: -22, nome: 'Q' },
      { id: 'qn', x: 32, y: 22, nome: '/Q' },
    ],
    propriedades: { ...PROPRIEDADES_FLIPFLOP },
    dimensoes: { w: 64, h: 84 },
    montagem: 'FF_SR',
  },

  /* ===== INSTRUMENTOS ===== */

  MEDIDOR: {
    rotulo: 'Medidor',
    categoria: 'Instrumentos',
    modelo: 'medidor',
    pinos: [],
    propriedades: {},
    dimensoes: { w: 144, h: 110 },
    semMontagem: true,
  },
};

/** Lista de categorias na ordem de exibição. */
export const CATEGORIAS = [
  'Fontes',
  'Instrumentos',
  'Passivos',
  'Conexões',
  'Sensores',
  'Semicondutores',
  'Lógica',
  'Flip-Flops',
  'Compostos',
];

export function obterDimensoesComponente(tipo, propriedades = {}) {
  const designPersonalizado = obterDesignPersonalizado(tipo);
  if (designPersonalizado) {
    return { w: designPersonalizado.largura, h: designPersonalizado.altura };
  }

  let dimensoes;
  if (tipo === 'LED' && propriedades.estilo === 'Alternativo') {
    dimensoes = { w: 40, h: 48 };
  } else if (tipo === 'BARRAMENTO') {
    const quantidade = normalizarQuantidadePinos(propriedades.quantidadePinos);
    dimensoes = {
      w: LARGURA_BARRAMENTO_REALISTA,
      h: 2 * MARGEM_FUROS_BARRAMENTO + (quantidade - 1) * ESPACAMENTO_FUROS_BARRAMENTO,
    };
  } else {
    dimensoes = CATALOGO[tipo]?.dimensoes || { w: 80, h: 60 };
  }

  const arte = ARTES_REALISTAS[tipo];
  const progresso = obterProgressoEstiloRealista();
  if (!arte || progresso <= 0) return dimensoes;
  const dimensoesArte = tipo === 'BARRAMENTO'
    ? {
      w: arte.largura,
      h: 2 * MARGEM_FUROS_BARRAMENTO
        + (normalizarQuantidadePinos(propriedades.quantidadePinos) - 1) * ESPACAMENTO_FUROS_BARRAMENTO,
    }
    : { w: arte.largura, h: arte.altura };
  return {
    w: dimensoes.w + (dimensoesArte.w - dimensoes.w) * progresso,
    h: dimensoes.h + (dimensoesArte.h - dimensoes.h) * progresso,
  };
}

function normalizarQuantidadePinos(valor) {
  const quantidade = Number(valor);
  return Number.isInteger(quantidade)
    ? Math.max(4, Math.min(16, quantidade))
    : 4;
}

export function obterPinosComponente(tipo, propriedades = {}) {
  const designPersonalizado = obterDesignPersonalizado(tipo);
  let pinos;
  if (tipo === 'BARRAMENTO') {
    const quantidade = normalizarQuantidadePinos(propriedades.quantidadePinos);
    const espacamento = ESPACAMENTO_FUROS_BARRAMENTO;
    const inicioY = -((quantidade - 1) * espacamento) / 2;
    pinos = Array.from({ length: quantidade }, (_, indice) => ({
      id: `p${indice + 1}`,
      x: 0,
      y: inicioY + indice * espacamento,
      nome: String(indice + 1),
    }));
  } else {
    pinos = (CATALOGO[tipo]?.pinos || []).map((pino) => ({ ...pino }));
  }
  if (designPersonalizado) {
    return pinos.map((pino) => {
      const posicao = designPersonalizado.pinos.find((item) => item.id === pino.id);
      return posicao
        ? { ...pino, x: posicao.x, y: posicao.y, nome: posicao.nome || pino.nome }
        : pino;
    });
  }

  const arte = ARTES_REALISTAS[tipo];
  const progresso = obterProgressoEstiloRealista();
  if (!arte || progresso <= 0) {
    if (tipo === 'LED' && propriedades.estilo === 'Alternativo') {
      return pinos.map((pino) => pino.id === 'p1'
        ? { ...pino, x: -6, y: 23 }
        : pino.id === 'p2'
          ? { ...pino, x: 8, y: 18 }
          : pino);
    }
    return pinos;
  }

  if (tipo === 'BARRAMENTO') {
    const quantidade = normalizarQuantidadePinos(propriedades.quantidadePinos);
    const alturaRealista = 2 * MARGEM_FUROS_BARRAMENTO
      + (quantidade - 1) * ESPACAMENTO_FUROS_BARRAMENTO;
    return pinos.map((pino, indice) => {
      const alvo = {
        x: 0,
        y: MARGEM_FUROS_BARRAMENTO
          + indice * ESPACAMENTO_FUROS_BARRAMENTO
          - alturaRealista / 2,
      };
      return {
        ...pino,
        x: pino.x + (alvo.x - pino.x) * progresso,
        y: pino.y + (alvo.y - pino.y) * progresso,
      };
    });
  }

  return pinos.map((pino) => {
    const alvo = arte.pinos[pino.id];
    if (!alvo) return pino;
    const base = tipo === 'LED' && propriedades.estilo === 'Alternativo'
      ? pino.id === 'p1' ? { x: -6, y: 23 } : { x: 8, y: 18 }
      : pino;
    return {
      ...pino,
      x: base.x + (alvo.x - base.x) * progresso,
      y: base.y + (alvo.y - base.y) * progresso,
      nome: progresso >= 0.5 ? alvo.nome : pino.nome,
    };
  });
}

export function obterPinosAtivosComponente(comp) {
  if (comp.tipo === 'RESISTOR' && obterProgressoEstiloRealista() === 0) {
    return CATALOGO.RESISTOR.pinos;
  }
  return comp.pinos || CATALOGO[comp.tipo]?.pinos || [];
}

export function obterAreaSelecaoPersonalizada(tipo) {
  const area = obterDesignPersonalizado(tipo)?.areaSelecao;
  return area ? { ...area } : null;
}

/** Retorna os itens de uma categoria. */
export function itensDaCategoria(categoria) {
  return Object.entries(CATALOGO)
    .filter(([, def]) => def.categoria === categoria)
    .map(([tipo, def]) => ({ tipo, ...def }));
}

/** Cria uma instância de componente a partir do tipo. */
export function criarInstancia(tipo, x = 0, y = 0) {
  const def = CATALOGO[tipo];
  if (!def) throw new Error(`Componente desconhecido: ${tipo}`);

  const propriedades = { ...(def.padrao || {}) };
  for (const [chave, spec] of Object.entries(def.propriedades || {})) {
    propriedades[chave] = spec.valor;
  }

  const dimensoes = obterDimensoesComponente(tipo, propriedades);
  if (tipo === 'MEDIDOR') {
    propriedades.pontaPreta = {
      x: Math.round(x + dimensoes.w * 0.26),
      y: Math.round(y + dimensoes.h + 44),
    };
    propriedades.pontaVermelha = {
      x: Math.round(x + dimensoes.w * 0.74),
      y: Math.round(y + dimensoes.h + 44),
    };
  }

  return {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tipo,
    x,
    y,
    dimensoes,
    rotacao: 0,
    propriedades,
    pinos: obterPinosComponente(tipo, propriedades),
  };
}
