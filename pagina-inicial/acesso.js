import {
  apelidoPendente,
  criarConta,
  entrarEmail,
  entrarGoogle,
  firebaseConfigurado,
  mensagemErroAutenticacao,
  observarAutenticacao,
  redefinirSenha,
  sair,
  salvarApelido,
} from '../eletronica/assets/js/nuvem.js';

const formulario = document.getElementById('login-form');
const email = document.getElementById('email');
const senha = document.getElementById('password');
const apelido = document.getElementById('apelido');
const campoApelido = document.getElementById('campo-apelido');
const cadastro = document.getElementById('criar-conta');
const botaoEntrar = document.getElementById('entrar-conta');
const cancelarCadastro = document.getElementById('cancelar-cadastro');
const mensagem = document.getElementById('conta-mensagem');
const conectada = document.getElementById('conta-conectada');
const escolha = document.getElementById('escolher-apelido');
const novoApelido = document.getElementById('novo-apelido');
const botoes = document.querySelectorAll('#login-form button, #escolher-apelido button');
const acoes = document.querySelector('.acoes');
const faixaDestino = document.querySelector('.faixa-conectada');
const destinoDeslogar = document.getElementById('destino-deslogar');
const painelConta = document.querySelector('.rectangle-2');
const ancoraEntrar = document.createComment('posição original do botão entrar');
const ancoraCadastro = document.createComment('posição original do botão criar conta');
let usuarioAtual = null;
let ocupado = false;
let cadastrando = false;
let animando = false;
let verificacaoApelido = 0;

function habilitarBotoes(habilitados) {
  botoes.forEach((botao) => { botao.disabled = !habilitados; });
}

function modoCadastro(ativo) {
  cadastrando = ativo;
  campoApelido.hidden = !ativo;
  apelido.required = ativo;
  cancelarCadastro.hidden = !ativo;
  cadastro.hidden = ativo;
  document.getElementById('entrar-google').hidden = ativo;
  document.querySelector('.esqueceu-a-senha').hidden = ativo;
  formulario.querySelector('[type="submit"] span').textContent = ativo ? 'CONCLUIR CADASTRO' : 'ENTRAR';
  senha.autocomplete = ativo ? 'new-password' : 'current-password';
  if (ativo) apelido.focus();
}

function salvarEstilo(elemento) {
  return elemento.hasAttribute('style') ? elemento.getAttribute('style') : null;
}

function restaurarEstilo(elemento, estilo) {
  if (estilo === null) elemento.removeAttribute('style');
  else elemento.setAttribute('style', estilo);
}

function obterEstiloAnimacao(elemento) {
  const estilo = getComputedStyle(elemento);
  return { backgroundColor: estilo.backgroundColor, borderRadius: estilo.borderRadius };
}

function posicionarBoasVindas() {
  if (!matchMedia('(min-width: 801px)').matches) {
    conectada.style.removeProperty('top');
    return;
  }
  const painel = painelConta.getBoundingClientRect();
  const faixa = faixaDestino.getBoundingClientRect();
  const titulo = conectada.firstElementChild.getBoundingClientRect();
  const escala = Number.parseFloat(getComputedStyle(document.querySelector('.frame')).zoom) || 1;
  const meio = (painel.top + faixa.top) / 2;
  conectada.style.top = `${(meio - painel.top - titulo.height / 2) / escala}px`;
}

function fixarNoViewport(elemento, retangulo) {
  Object.assign(elemento.style, {
    position: 'fixed',
    left: `${retangulo.left}px`,
    top: `${retangulo.top}px`,
    width: `${retangulo.width}px`,
    height: `${retangulo.height}px`,
    margin: '0',
    zIndex: '1000',
    pointerEvents: 'none',
    transformOrigin: 'top left',
  });
  document.body.append(elemento);
}

function levarParaAnimacao(elemento, ancora) {
  const inicio = elemento.getBoundingClientRect();
  const estilo = salvarEstilo(elemento);
  if (!ancora.isConnected) elemento.replaceWith(ancora);
  fixarNoViewport(elemento, inicio);
  return { elemento, ancora, inicio, estilo };
}

function medirRetorno(animacao) {
  const { elemento, ancora, estilo } = animacao;
  const inicio = elemento.getBoundingClientRect();
  ancora.replaceWith(elemento);
  restaurarEstilo(elemento, estilo);
  const destino = elemento.getBoundingClientRect();
  const novaAncora = document.createComment('posição de retorno');
  elemento.replaceWith(novaAncora);
  fixarNoViewport(elemento, inicio);
  animacao.ancora = novaAncora;
  animacao.destino = destino;
  animacao.devolver = true;
  return animacao;
}

async function animarElemento(animacao, paiDestino) {
  const { elemento, inicio, destino, ancora } = animacao;
  const estiloInicial = animacao.estiloComputado;
  const estiloFinal = getComputedStyle(elemento);
  const escalaX = destino.width / inicio.width;
  const escalaY = destino.height / inicio.height;
  const deslocamentoX = destino.left - inicio.left;
  const deslocamentoY = destino.top - inicio.top;
  const duracao = matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 1
    : (matchMedia('(min-width: 801px)').matches ? 2000 : 280);
  const movimento = elemento.animate([
    {
      transform: 'translate(0, 0) scale(1, 1)',
      backgroundColor: estiloInicial.backgroundColor,
      borderRadius: estiloInicial.borderRadius,
    },
    {
      transform: `translate(${deslocamentoX}px, ${deslocamentoY}px) scale(${escalaX}, ${escalaY})`,
      backgroundColor: estiloFinal.backgroundColor,
      borderRadius: estiloFinal.borderRadius,
    },
  ], { duration: duracao, easing: 'cubic-bezier(.22,.75,.25,1)', fill: 'forwards' });
  await movimento.finished;
  movimento.cancel();
  if (animacao.devolver && ancora.isConnected) ancora.replaceWith(elemento);
  else paiDestino.append(elemento);
  restaurarEstilo(elemento, animacao.estilo);
}

async function transicionarConectada(ativa) {
  if (animando) return;
  animando = true;
  try {
    if (ativa) {
      const entrar = levarParaAnimacao(botaoEntrar, ancoraEntrar);
      const criar = levarParaAnimacao(cadastro, ancoraCadastro);
      entrar.estiloComputado = obterEstiloAnimacao(botaoEntrar);
      criar.estiloComputado = obterEstiloAnimacao(cadastro);
      document.querySelector('#login-form').classList.add('is-connected');
      botaoEntrar.classList.add('is-banner');
      botaoEntrar.type = 'button';
      botaoEntrar.setAttribute('aria-label', 'Acesse e se divirta!');
      botaoEntrar.setAttribute('aria-disabled', 'true');
      botaoEntrar.tabIndex = -1;
      cadastro.classList.add('is-logout');
      cadastro.setAttribute('aria-label', 'Deslogar');
      conectada.hidden = false;
      document.querySelector('.frame').classList.add('conectado');
      posicionarBoasVindas();
      entrar.destino = faixaDestino.getBoundingClientRect();
      criar.destino = destinoDeslogar.getBoundingClientRect();
      await Promise.all([
        animarElemento(entrar, acoes),
        animarElemento(criar, painelConta),
      ]);
      formulario.hidden = true;
    } else {
      const entrar = levarParaAnimacao(botaoEntrar, ancoraEntrar);
      const criar = levarParaAnimacao(cadastro, ancoraCadastro);
      entrar.estiloComputado = obterEstiloAnimacao(botaoEntrar);
      criar.estiloComputado = obterEstiloAnimacao(cadastro);
      formulario.hidden = false;
      document.querySelector('.frame').classList.remove('conectado');
      document.querySelector('#login-form').classList.remove('is-connected');
      botaoEntrar.classList.remove('is-banner');
      botaoEntrar.type = 'submit';
      botaoEntrar.removeAttribute('aria-label');
      botaoEntrar.removeAttribute('aria-disabled');
      botaoEntrar.removeAttribute('tabindex');
      cadastro.classList.remove('is-logout');
      cadastro.removeAttribute('aria-label');
      const retornoEntrar = medirRetorno(entrar);
      const retornoCadastro = medirRetorno(criar);
      await Promise.all([
        animarElemento(retornoEntrar, formulario),
        animarElemento(retornoCadastro, formulario),
      ]);
      conectada.hidden = true;
      conectada.style.removeProperty('top');
    }
  } finally {
    animando = false;
    if (!ocupado) {
      habilitarBotoes(true);
      if (Boolean(usuarioAtual) !== document.querySelector('.frame').classList.contains('conectado')) {
        void atualizarTela();
      }
    }
  }
}

async function atualizarTela() {
  if (ocupado || animando) return;
  const usuario = usuarioAtual;
  const sequencia = ++verificacaoApelido;
  let pendente = false;
  let falhaVerificacao = false;
  if (usuario) {
    mensagem.textContent = 'Verificando seu apelido...';
    try {
      pendente = await apelidoPendente(usuario);
    } catch (erro) {
      console.error('Não foi possível verificar o apelido:', erro);
      mensagem.textContent = `Não foi possível verificar o apelido: ${erro.message}`;
      pendente = true;
      falhaVerificacao = true;
    }
  }
  if (sequencia !== verificacaoApelido || usuarioAtual?.uid !== usuario?.uid || ocupado || animando) return;
  if (usuario && !falhaVerificacao) mensagem.textContent = '';
  if (pendente) formulario.hidden = true;
  else if (!usuarioAtual || !document.querySelector('.frame').classList.contains('conectado')) formulario.hidden = false;
  escolha.hidden = !pendente;
  if (usuarioAtual && !pendente) {
    if (!document.querySelector('.frame').classList.contains('conectado')) {
      void transicionarConectada(true);
    }
  } else if (document.querySelector('.frame').classList.contains('conectado')) {
    void transicionarConectada(false);
  } else {
    conectada.hidden = true;
    document.querySelector('#login-form').classList.remove('is-connected');
    botaoEntrar.classList.remove('is-banner');
    cadastro.classList.remove('is-logout');
  }
  if (pendente) novoApelido.focus();
}

async function executar(acao, sucesso = '') {
  ocupado = true;
  habilitarBotoes(false);
  mensagem.textContent = 'Aguarde...';
  try {
    await acao();
    mensagem.textContent = sucesso;
  } catch (erro) {
    console.error('Erro de autenticação:', erro);
    mensagem.textContent = mensagemErroAutenticacao(erro);
  } finally {
    ocupado = false;
    await atualizarTela();
    habilitarBotoes(true);
  }
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  if (cadastrando) {
    if (!apelido.value.trim()) {
      apelido.setCustomValidity('Escolha um apelido.');
      apelido.reportValidity();
      apelido.setCustomValidity('');
      return;
    }
    executar(() => criarConta(email.value.trim(), senha.value, apelido.value));
  } else {
    executar(() => entrarEmail(email.value.trim(), senha.value));
  }
});

cadastro.addEventListener('click', () => {
  if (document.querySelector('.frame').classList.contains('conectado')) {
    executar(() => sair());
  } else {
    modoCadastro(true);
  }
});
cancelarCadastro.addEventListener('click', () => modoCadastro(false));
document.getElementById('entrar-google').addEventListener('click', () => executar(() => entrarGoogle()));
document.getElementById('redefinir-senha').addEventListener('click', () => {
  if (email.reportValidity()) {
    executar(() => redefinirSenha(email.value.trim()), 'Se a conta existir, você receberá um e-mail para redefinir a senha.');
  }
});
async function deslogar() {
  await sair();
  modoCadastro(false);
}
document.getElementById('cancelar-apelido').addEventListener('click', () => executar(deslogar));
escolha.addEventListener('submit', (evento) => {
  evento.preventDefault();
  executar(() => salvarApelido(novoApelido.value));
});

if (!firebaseConfigurado()) {
  mensagem.textContent = 'Login indisponível: configure o Firebase para ativar as contas.';
} else {
  observarAutenticacao((usuario) => {
    usuarioAtual = usuario;
    senha.value = '';
    if (!ocupado) {
      void atualizarTela().then(() => {
        if (!ocupado) habilitarBotoes(true);
      });
    }
  }).catch((erro) => {
    console.error('Não foi possível iniciar a autenticação:', erro);
    mensagem.textContent = `Não foi possível carregar o login: ${erro.message}`;
  });
}

window.addEventListener('resize', () => {
  if (document.querySelector('.frame').classList.contains('conectado')) posicionarBoasVindas();
});
