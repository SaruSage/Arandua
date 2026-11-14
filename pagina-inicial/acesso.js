import {
  criarConta,
  entrarEmail,
  entrarGoogle,
  firebaseConfigurado,
  observarAutenticacao,
  redefinirSenha,
  sair,
} from '../eletronica/assets/js/nuvem.js';

const formulario = document.getElementById('login-form');
const email = document.getElementById('email');
const senha = document.getElementById('password');
const mensagem = document.getElementById('conta-mensagem');
const conectada = document.getElementById('conta-conectada');
const identidade = document.getElementById('conta-identidade');
const botoes = document.querySelectorAll('#login-form button, #sair-conta');

function habilitarBotoes(habilitados) {
  botoes.forEach((botao) => { botao.disabled = !habilitados; });
}

async function executar(acao, sucesso = '') {
  habilitarBotoes(false);
  mensagem.textContent = 'Aguarde...';
  try {
    await acao();
    mensagem.textContent = sucesso;
  } catch (erro) {
    console.error('Erro de autenticação:', erro);
    mensagem.textContent = `Não foi possível concluir a operação: ${erro.message}`;
  } finally {
    habilitarBotoes(true);
  }
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  executar(() => entrarEmail(email.value.trim(), senha.value));
});

document.getElementById('criar-conta').addEventListener('click', () => {
  if (formulario.reportValidity()) executar(() => criarConta(email.value.trim(), senha.value));
});

document.getElementById('entrar-google').addEventListener('click', () => {
  executar(() => entrarGoogle());
});

document.getElementById('redefinir-senha').addEventListener('click', () => {
  if (email.reportValidity()) {
    executar(() => redefinirSenha(email.value.trim()), 'Se a conta existir, você receberá um e-mail para redefinir a senha.');
  }
});

document.getElementById('sair-conta').addEventListener('click', () => executar(() => sair()));

if (!firebaseConfigurado()) {
  mensagem.textContent = 'Login indisponível: configure o Firebase para ativar as contas.';
} else {
  observarAutenticacao((usuario) => {
    formulario.hidden = Boolean(usuario);
    conectada.hidden = !usuario;
    identidade.textContent = usuario ? `Conectado: ${usuario.email || 'conta Google'}` : '';
    senha.value = '';
    mensagem.textContent = '';
    habilitarBotoes(true);
  }).catch((erro) => {
    console.error('Não foi possível iniciar a autenticação:', erro);
    mensagem.textContent = `Não foi possível carregar o login: ${erro.message}`;
  });
}
