# Configuração do Firebase

Este guia cobre o Firebase usado pelo Arandua: autenticação por e-mail/senha e
Google, perfis de usuário e apelidos, projetos privados e designs publicados.
O Firebase é o backend; a página web continua sendo servida por uma hospedagem
estática HTTPS, que pode ser diferente do Firebase Hosting.

## Guia "à prova de trouxas": do projeto vazio ao Arandua funcionando

### 0. Entenda o que será configurado

O aplicativo carrega o SDK web do Firebase pela internet e usa:

- **Firebase Authentication** para login por e-mail/senha e Google;
- **Cloud Firestore** para perfis, projetos, administradores e designs;
- **Regras do Firestore** para controlar quem pode ler e gravar esses dados.

O projeto que a configuração local atual espera tem o ID `arandua-eb9ef`.
Se você está continuando esse projeto, selecione esse mesmo projeto no Console;
criar outro projeto sem trocar a configuração local fará o site apontar para
lugares diferentes. O ID pode ser confirmado em
`assets/js/firebase-config.js`; não publique a chave de configuração em
capturas de tela ou relatórios.

### 1. Criar ou selecionar um projeto Firebase

1. Abra [console.firebase.google.com](https://console.firebase.google.com/) e
   entre com a conta Google que administrará o projeto.
2. Selecione o projeto existente `arandua-eb9ef` para continuar. Não crie outro
   projeto só para repetir a configuração.
3. Se realmente estiver começando um projeto independente, clique em **Add
   project / Criar projeto**, escolha um nome e um ID disponível. O ID não deve
   ser tratado como algo que se possa trocar livremente depois: registre-o e
   use exatamente o mesmo no app.
4. O Google Analytics é opcional para os fluxos documentados aqui. Você pode
   deixá-lo desativado se não precisar dele.

### 2. Registrar o aplicativo web

1. No projeto certo, abra **Project settings / Configurações do projeto**.
2. Em **General / Geral → Your apps / Seus apps**, clique no ícone `</>` para
   registrar um aplicativo Web.
3. Dê um nome identificável, por exemplo `Arandua Web`. Registrar o app web não
   cria usuários nem publica o site.
4. Copie a configuração web apresentada pelo Firebase. Não invente valores e
   não substitua o `authDomain` por um domínio escolhido por conta própria.
5. Abra `assets/js/firebase-config.js` no repositório. O formato é:

   ```js
   export const firebaseConfig = {
     apiKey: 'COLE_AQUI_O_apiKey_DO_CONSOLE',
     authDomain: 'COLE_AQUI_O_authDomain_DO_CONSOLE',
     projectId: 'COLE_AQUI_O_projectId_DO_CONSOLE',
     appId: 'COLE_AQUI_O_appId_DO_CONSOLE',
   };
   ```

   Os textos `COLE_AQUI_...` são apenas marcadores de exemplo: substitua-os
   pelos valores exatos do bloco fornecido pelo Firebase. Se o Console também
   fornecer `messagingSenderId`, `storageBucket` ou outros campos, copie esses
   campos exatamente como foram fornecidos. Não cole uma chave de conta de
   serviço, chave privada ou senha nesse arquivo. A configuração web identifica
   o aplicativo; a segurança dos dados é aplicada pelas regras do Firestore.
6. Salve o arquivo e confirme que `projectId` é o mesmo projeto aberto no
   Console. Não compartilhe o valor de `apiKey` em mensagens públicas.

### 3. Ativar os métodos de autenticação

1. No Console, abra **Build → Authentication** e clique em **Get started /
   Começar**, se aparecer.
2. Abra **Sign-in method / Método de login**.
3. Ative **Email/Password (E-mail/senha)** e salve. Não é necessário ativar
   login por link de e-mail para o fluxo atual.
4. Ative **Google**, escolha o e-mail de suporte solicitado e salve.
5. Não crie outro provedor Google nem altere credenciais OAuth por tentativa.
   Se o Console indicar que uma configuração OAuth específica está faltando,
   anote a mensagem e siga a instrução indicada pelo próprio Console.

### 4. Autorizar o domínio onde o site abre

1. No Authentication, abra **Settings / Configurações → Authorized domains /
   Domínios autorizados**.
2. Confira o endereço real em que o site será aberto e adicione somente o
   hostname. Não inclua `https://`, caminho, porta ou barra final.
3. Para testes locais, autorize o hostname realmente usado:
   - `localhost` é diferente de `127.0.0.1`;
   - não inclua a porta, como `5500`;
   - se o navegador mostrar `http://127.0.0.1:5500/...`, o hostname é
     `127.0.0.1`.
4. Para produção, adicione o hostname da hospedagem. Se o site estiver no
   GitHub Pages padrão, por exemplo, use `sarusage.github.io` somente se esse
   for realmente o host mostrado na barra de endereço. O caminho do repositório
   (`/Arandua/`) não faz parte do hostname.
5. Salve a alteração e recarregue o site. Não teste abrindo `index.html` por
   `file://`; use um servidor HTTP local ou a hospedagem HTTPS.

### 5. Criar o banco Firestore

1. No mesmo projeto, abra **Build → Firestore Database**.
2. Clique em **Create database / Criar banco de dados** se ainda não existir.
3. Escolha a região com cuidado, de preferência próxima dos usuários. A escolha
   da região pode ser difícil de alterar depois.
4. Use o banco padrão `(default)`. O aplicativo usa `getFirestore()` sem
   selecionar um banco nomeado.
5. Se o Console perguntar pelo modo inicial, escolha o modo de produção ou
   mantenha o acesso bloqueado até publicar as regras abaixo. Não deixe regras
   abertas de teste em produção.

### 6. Publicar as regras de segurança corretas

1. No repositório, abra o arquivo [firestore.rules](./firestore.rules).
2. Copie **todo** o conteúdo, começando em `rules_version = '2';` e terminando
   na última chave `}`.
3. No Console, ainda no Firestore do projeto correto, abra a aba **Rules /
   Regras**.
4. Substitua o conteúdo do editor pelas regras copiadas e clique em **Publish /
   Publicar**.
5. Aguarde a confirmação de publicação. Confirme que está no projeto
   `arandua-eb9ef` e no banco `(default)`.

Não acrescente um segundo bloco `match` depois das chaves que fecham
`service cloud.firestore` ou `match /databases/.../documents`. Todas as regras
precisam ficar dentro desse escopo. Também não use `allow read, write: if true`:
isso permitiria acesso público aos dados.

O bloco abaixo é uma cópia pronta para colar na aba **Rules / Regras**. Ele deve
permanecer igual ao arquivo [firestore.rules](./firestore.rules), que é a fonte
principal versionada no repositório.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function administrador() {
      return request.auth != null
        && exists(/databases/$(database)/documents/administradores/$(request.auth.uid));
    }

    function designValido() {
      return request.resource.data.keys().hasOnly([
          'design', 'versao', 'atualizadoPor', 'atualizadoEm'
        ])
        && request.resource.data.design is string
        && request.resource.data.design.size() <= 800000
        && request.resource.data.versao is int
        && request.resource.data.versao > 0
        && request.resource.data.atualizadoPor == request.auth.uid
        && request.resource.data.atualizadoEm == request.time;
    }

    match /administradores/{uid} {
      allow get: if request.auth != null && request.auth.uid == uid;
      allow list, write: if false;
    }

    match /usuarios/{uid} {
      function perfilValido() {
        return request.auth != null
          && request.auth.uid == uid
          && request.resource.data.keys().hasOnly(['apelido', 'atualizadoEm'])
          && request.resource.data.apelido is string
          && request.resource.data.apelido.size() > 0
          && request.resource.data.apelido.size() <= 100
          && request.resource.data.atualizadoEm == request.time;
      }

      allow get: if request.auth != null && request.auth.uid == uid;
      allow list: if false;
      allow create, update: if perfilValido();
      allow delete: if false;
    }

    match /usuarios/{uid}/projetos/{projeto} {
      function projetoValido() {
        return request.auth != null
          && request.auth.uid == uid
          && request.resource.data.keys().hasOnly([
            'nome', 'dados', 'versao', 'atualizadoEm'
          ])
          && request.resource.data.nome is string
          && request.resource.data.nome.size() > 0
          && request.resource.data.nome.size() <= 120
          && request.resource.data.dados is string
          && request.resource.data.dados.size() <= 800000
          && request.resource.data.versao is int
          && request.resource.data.atualizadoEm == request.time;
      }

      allow read, delete: if request.auth != null && request.auth.uid == uid;
      allow create: if projetoValido() && request.resource.data.versao == 1;
      allow update: if projetoValido()
        && request.resource.data.versao == resource.data.versao + 1;
    }

    match /designs/{tipo} {
      allow read: if true;
      allow create, update: if administrador() && designValido();
      allow delete: if false;

      match /versoes/{versao} {
        allow read: if administrador();
        allow create: if administrador() && designValido();
        allow update, delete: if false;
      }
    }
  }
}
```

Depois de editar as regras no repositório, atualize também esse bloco de cópia
antes de publicar novas instruções.

O código completo das regras do repositório limita os acessos assim:

| Caminho | Acesso previsto |
| --- | --- |
| `administradores/{uid}` | O próprio usuário pode ler o documento; usuários não podem listar, criar, alterar ou apagar documentos de administrador. |
| `usuarios/{uid}` | Cada conta pode ler e gravar apenas o próprio perfil. Não pode listar perfis nem apagá-los. |
| `usuarios/{uid}/projetos/{id}` | O dono pode ler e apagar projetos; gravações precisam respeitar o formato e a sequência de versões. |
| `designs/{tipo}` | Qualquer visitante pode ler; somente administrador pode criar ou atualizar. |
| `designs/{tipo}/versoes/{versao}` | Somente administrador pode ler ou criar versões; versões não podem ser alteradas ou apagadas. |

O perfil de apelido é salvo pelo aplicativo em `usuarios/{uid}` com os campos
`apelido` (texto de até 100 caracteres) e `atualizadoEm` (timestamp do servidor).
Não crie esse perfil manualmente no Console: o fluxo de login grava o documento
com o UID autenticado e o timestamp correto.

### 7. Servir o site na origem correta

O app usa arquivos desta pasta e da página inicial alternativa. Publique a
estrutura do repositório de modo que os caminhos relativos continuem
funcionando; publicar apenas `eletronica/` não inclui as outras páginas.

- Página inicial principal: `eletronica/index.html`.
- Simulador: `eletronica/simulador.html`.
- Página inicial alternativa: `../pagina-inicial/index.html`.
- Página provisória da plataforma: `../plataforma/index.html`.

Sirva por HTTP(S), não por `file://`. O SDK web é carregado dos servidores do
Google, então o navegador precisa de conexão à internet. O Firebase Hosting é
opcional; se usar outra hospedagem, autorize o hostname dela na etapa 4.

### 8. Fazer testes manuais seguros

Use uma conta de teste controlada por você. Nunca envie senha ou código de
verificação a outra pessoa.

1. Abra o site pelo domínio autorizado e tente entrar com uma conta existente.
2. Se essa conta ainda não tem perfil, o app deve pedir um apelido. Salve um
   apelido e confirme que o login conclui sem tentar criar outro usuário.
3. No Console, em **Authentication → Users**, confirme que continua sendo o
   mesmo usuário/UID; não é necessário compartilhar o UID no relatório.
4. No Firestore, em **Data**, verifique apenas o perfil da sua própria conta:
   `usuarios/{UID}` deve conter `apelido` e `atualizadoEm`.
5. Saia e entre novamente. O apelido deve continuar associado à conta.
6. Entre com a mesma conta em outro dispositivo ou navegador. O apelido deve
   continuar disponível, pois fica no Firestore, não apenas no armazenamento
   local do navegador.
7. Teste o Google separadamente. Uma conta sem perfil também deve poder
   escolher e salvar um apelido.
8. Não faça esses testes com contas ou dados de outras pessoas.

### 9. Acesso administrativo (opcional)

Login comum, apelidos e projetos não precisam de um documento de administrador.
Para ativar o estúdio de designs:

1. Entre na aplicação com a conta que será administradora.
2. No Console, abra **Authentication → Users** e copie o UID dessa conta.
3. Em **Firestore Database → Data**, crie a coleção `administradores`.
4. Crie nela um documento cujo ID seja exatamente esse UID. Exemplo:

   ```text
   Coleção: administradores
   ID do documento: <UID_DA_CONTA>
   Campo: ativo
   Tipo: boolean
   Valor: true
   ```

   As regras atuais autorizam pela existência do documento; o campo `ativo` é
   apenas informativo e não é consultado pelo código.
5. Saia e entre novamente para atualizar o estado da autenticação. Para revogar
   o acesso administrativo, exclua esse documento pelo Console.

### 10. Erros comuns e o que fazer

| Erro | Causa provável | Ação |
| --- | --- | --- |
| `auth/unauthorized-domain` | O hostname atual não está autorizado. | Adicione o hostname exato em Authentication → Settings → Authorized domains; sem protocolo, caminho ou porta. |
| `auth/operation-not-allowed` | O método de login usado está desativado. | Ative E-mail/senha ou Google em Authentication → Sign-in method. |
| `auth/email-already-in-use` | Foi escolhido cadastrar uma conta cujo e-mail já existe. | Volte ao login e entre com a conta existente; não tente cadastrá-la de novo. |
| `auth/popup-blocked` | O navegador bloqueou a janela Google. | Permita pop-ups para o site e tente novamente. |
| `auth/popup-closed-by-user` | A janela Google foi fechada antes de concluir. | Reabra e conclua o login. |
| `auth/invalid-api-key` | A configuração local não corresponde ao app Firebase usado. | Copie novamente a configuração Web do projeto correto para `firebase-config.js`, sem inventar valores. |
| `permission-denied` ou `Missing or insufficient permissions` | Regras não publicadas, publicadas no projeto/banco errado, ou conta sem permissão para aquele caminho. | Compare o Console com `firestore.rules`, confirme o projeto e o banco `(default)`, e publique as regras corretas. Não abra as regras para todos. |

### 11. Segurança e operação

- A configuração web, inclusive `apiKey`, identifica o app; não é uma senha de
  administrador. Ainda assim, não publique credenciais de conta de serviço,
  chaves privadas, senhas ou tokens.
- As regras do Firestore são a barreira de acesso aos dados. Restringir ou
  trocar a API key não substitui regras corretas.
- Não habilite acesso público indiscriminado para “fazer funcionar”.
- Faça cópias de segurança e monitore cotas e custos do projeto.
- Sempre que `firestore.rules` mudar, publique novamente no projeto e banco
  usados pelo app.

## Designs publicados e histórico

No estúdio, edite um componente e clique em **Salvar visual**. O design é
publicado no Firestore e carregado por todos os visitantes, incluindo quem não
tem conta, quando utilizam o modo realista. Cada publicação cria uma versão; no
botão **Histórico de versões**, selecione uma versão e salve novamente para
republicá-la. Se outro administrador publicar enquanto você edita, o salvamento
será recusado: reabra o estúdio para começar a partir da versão atual.

Designs feitos antes desta integração continuam no armazenamento local do
navegador. No mesmo navegador e origem onde foram criados, entre como
administrador e escolha **Importar designs locais** no menu. A importação
publica os designs locais e substitui os designs publicados dos mesmos tipos,
sem apagar os dados locais. O histórico antigo armazenado apenas no navegador
não é importado; o desenho local atual passa a ser uma versão publicada. Se o
estúdio era usado em `localhost`, configure o Firebase e faça a importação nessa
mesma origem antes de trocar para o domínio público. Se ocorrer erro durante o
processo, alguns designs anteriores à falha já podem ter sido publicados.

## Projetos dos usuários

No simulador, **Salvar Projeto** abre a lista de projetos da conta, com opções
para salvar, salvar como novo e abrir. Os projetos ficam em
`usuarios/{uid}/projetos/{id}`; as regras limitam o acesso ao dono. O salvamento
informa um conflito se outra sessão tiver alterado o mesmo projeto, evitando
sobrescrevê-lo silenciosamente. O autossalvamento local anterior é independente
da conta e é compartilhado por quem usar o mesmo navegador e perfil: não o
considere privado em dispositivos compartilhados. A exportação e a abertura de
JSON continuam disponíveis no menu.

## Referências oficiais

[Configurar um app Web](https://firebase.google.com/docs/web/setup),
[Authentication](https://firebase.google.com/docs/auth/web/start),
[login com Google](https://firebase.google.com/docs/auth/web/google-signin) e
[regras do Firestore](https://firebase.google.com/docs/firestore/security/get-started).

## Assistente de IA (Firebase AI Logic)

O botão **Assistente IA** do simulador usa o **Firebase AI Logic** (`firebase-ai.js` no SDK `13.4.0`) com `GoogleAIBackend` para permitir que cada usuário tire dúvidas sobre o circuito sem expor chaves secretas de API no frontend.

Para ativá-lo no projeto `arandua-eb9ef`:

1. No [Console do Firebase](https://console.firebase.google.com/), abra o projeto `arandua-eb9ef`.
2. No menu lateral, entre em **AI Logic** (ou **Build → AI Logic**).
3. Clique em **Get started** e ative o provedor **Gemini Developer API** (recomendado ativar também **Firebase App Check** em produção para proteger sua cota contra uso fora do domínio autorizado).
