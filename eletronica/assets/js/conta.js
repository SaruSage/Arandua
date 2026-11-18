import { apelidoPendente, criarConta, entrarEmail, entrarGoogle, firebaseConfigurado, mensagemErroAutenticacao, sair, salvarApelido } from './nuvem.js';

const renderizacoesConta = new WeakMap();
let proximaRenderizacao = 0;

export function mostrarConta(container, usuario, aoAtualizar) {
  const renderizacao = ++proximaRenderizacao;
  renderizacoesConta.set(container, renderizacao);
  container.replaceChildren();
  const mensagem = document.createElement('p');
  mensagem.className = 'conta-mensagem';
  mensagem.setAttribute('role', 'status');
  if (!firebaseConfigurado()) {
    mensagem.textContent = 'Login indisponível: configure o Firebase para ativar as contas.';
    container.append(mensagem);
    return;
  }
  if (usuario) {
    mensagem.textContent = 'Verificando apelido...';
    container.append(mensagem);
    apelidoPendente(usuario).then((pendente) => {
      if (renderizacoesConta.get(container) !== renderizacao) return;
      container.replaceChildren();
      if (pendente) {
        const formApelido = document.createElement('form');
        formApelido.className = 'conta-form';
        formApelido.innerHTML = `
          <p>Escolha seu apelido para concluir o cadastro.</p>
          <label>Apelido<input type="text" name="apelido" autocomplete="nickname" maxlength="100" required></label>
          <div class="conta-acoes">
            <button type="submit">Salvar apelido</button>
            <button type="button" class="conta-sair">Deslogar</button>
          </div>`;
        formApelido.addEventListener('submit', (evento) => {
          evento.preventDefault();
          executar(async () => {
            await salvarApelido(formApelido.elements.apelido.value);
            return { user: usuario };
          });
        });
        formApelido.querySelector('.conta-sair').addEventListener('click', () => executar(() => sair()));
        container.append(formApelido, mensagem);
        return;
      }
      const identidade = document.createElement('p');
      identidade.textContent = `Conectado: ${usuario.email || 'conta Google'}`;
      const botaoSair = document.createElement('button');
      botaoSair.type = 'button';
      botaoSair.textContent = 'Sair da conta';
      botaoSair.addEventListener('click', () => executar(() => sair()));
      container.append(identidade, botaoSair, mensagem);
    }).catch((erro) => {
      if (renderizacoesConta.get(container) !== renderizacao) return;
      console.error('Não foi possível verificar o apelido:', erro);
      mensagem.textContent = `Não foi possível verificar o apelido: ${erro.message}`;
      const botaoSair = document.createElement('button');
      botaoSair.type = 'button';
      botaoSair.textContent = 'Deslogar';
      botaoSair.addEventListener('click', () => executar(() => sair()));
      container.append(botaoSair);
    });
    return;
  }
  const form = document.createElement('form');
  form.className = 'conta-form';
  form.innerHTML = `
    <label class="conta-apelido" hidden>Apelido<input type="text" name="apelido" autocomplete="nickname" maxlength="100"></label>
    <label>E-mail<input type="email" name="email" autocomplete="email" required></label>
    <label>Senha<input type="password" name="senha" autocomplete="current-password" required minlength="6"></label>
    <div class="conta-acoes">
      <button type="submit">Entrar</button>
      <button type="button" class="conta-criar">Criar conta</button>
      <button type="button" class="conta-google">Entrar com Google</button>
    </div>`;
  const email = form.elements.email;
  const senha = form.elements.senha;
  const apelido = form.elements.apelido;
  let cadastrando = false;
  form.addEventListener('submit', (evento) => {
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
  form.querySelector('.conta-criar').addEventListener('click', () => {
    cadastrando = true;
    form.querySelector('.conta-apelido').hidden = false;
    apelido.required = true;
    form.querySelector('[type="submit"]').textContent = 'Concluir cadastro';
    form.querySelector('.conta-criar').hidden = true;
    senha.autocomplete = 'new-password';
    apelido.focus();
  });
  form.querySelector('.conta-google').addEventListener('click', () => executar(() => entrarGoogle()));
  container.append(form, mensagem);

  async function executar(acao) {
    mensagem.textContent = 'Aguarde...';
    try {
      const resultado = await acao();
      mensagem.textContent = '';
      if (resultado?.user) {
        const pendente = await apelidoPendente(resultado.user);
        if (pendente || !aoAtualizar) mostrarConta(container, resultado.user, aoAtualizar);
        else aoAtualizar();
      } else {
        aoAtualizar?.();
      }
    } catch (erro) {
      console.error('Erro de autenticação:', erro);
      if (!mensagem.isConnected) container.append(mensagem);
      mensagem.textContent = mensagemErroAutenticacao(erro);
    }
  }
}

export function abrirConta(usuario, aoAtualizar) {
  const dialogo = document.createElement('dialog');
  dialogo.className = 'nuvem-dialogo';
  const titulo = document.createElement('h2');
  titulo.textContent = 'Sua conta';
  const conteudo = document.createElement('div');
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.textContent = 'Fechar';
  fechar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('close', () => dialogo.remove());
  dialogo.append(titulo, conteudo, fechar);
  document.body.append(dialogo);
  mostrarConta(conteudo, usuario, () => {
    dialogo.close();
    aoAtualizar?.();
  });
  dialogo.showModal();
}
