# Oásis

Plataforma web para empresas encontrarem, analisarem e compararem desenvolvedores a partir de dados públicos do GitHub. Projeto de TCC do curso de Desenvolvimento de Sistemas (SENAI).

## Funcionalidades

- Cadastro e login da empresa (uma conta por empresa), com perfis de recrutador protegidos por PIN
- Busca de candidatos por nome, usuário, linguagem, região, repositórios e seguidores, com filtros personalizados
- Perfil técnico com linguagens e repositórios públicos
- Favoritos organizados em pastas, avaliações e notificações entre recrutadores
- Comparação lado a lado, comparações salvas com comentários e perfis semelhantes
- Histórico de buscas, painel com o uso do plano e tema claro ou escuro
- Área do administrador com relatórios, gestão dos recrutadores e assinatura simulada (cartão, Pix ou boleto)

**Tecnologias:** Next.js, TypeScript, Tailwind CSS, Prisma e MySQL. Dados do GitHub via Octokit.

---

## Passo a passo para rodar (Windows)

### 1. Instale os programas

| Programa | Para que serve | Onde baixar |
|---|---|---|
| **Node.js 22 (LTS)** ou mais novo | Roda o site | https://nodejs.org |
| **MySQL Server 8.0** e **MySQL Workbench** | Banco de dados | https://dev.mysql.com/downloads/installer/ |
| **Git** | Baixa o projeto | https://git-scm.com/download/win |

- Na instalação do MySQL, marque **MySQL Server** e **MySQL Workbench**. Anote a **senha do usuário `root`** que você criar.
- Depois de instalar, feche e abra o terminal de novo.

Confira se deu certo (no PowerShell):

```powershell
node -v
git --version
```

O Node precisa mostrar `v22.12` ou um número maior.

### 2. Baixe o projeto

```powershell
git clone https://github.com/CauaCostaSena/oasis-tcc.git
cd oasis-tcc
```

Sem Git: no GitHub, clique em **Code > Download ZIP**, extraia e abra o terminal dentro da pasta.

**Todos os comandos a partir daqui são executados dentro da pasta do projeto.**

### 3. Instale as dependências

```powershell
npm install
```

Demora alguns minutos na primeira vez.

### 4. Crie o banco de dados

Siga a seção [Banco de dados](#banco-de-dados), logo abaixo, e volte para o passo 5.

### 5. Crie o arquivo `.env`

O `.env` guarda as senhas do seu computador. Ele **não** vai para o GitHub.

```powershell
copy .env.example .env
notepad .env
```

Preencha as três linhas:

```env
DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/oasis"
GITHUB_TOKEN="seu_token_do_github"
SESSION_SECRET="gere_um_valor_aleatorio_longo"
```

**`DATABASE_URL`**: troque `SUA_SENHA` pela senha do `root` do seu MySQL.
- Sem senha: `mysql://root@localhost:3306/oasis`
- Senha com símbolos: troque `@` por `%40`, `#` por `%23`, `/` por `%2F`, `?` por `%3F`, `:` por `%3A` e `%` por `%25`.

**`GITHUB_TOKEN`**: cada pessoa cria o seu.
1. Entre no GitHub e abra https://github.com/settings/personal-access-tokens/new
2. Dê um nome (exemplo: `oasis`) e escolha a validade.
3. Em **Repository access**, deixe **Public repositories** (somente leitura). Não adicione outras permissões.
4. Clique em **Generate token**, copie e cole no `.env`.

Nunca mande o token para outra pessoa nem o coloque no GitHub.

**`SESSION_SECRET`**: rode o comando abaixo e cole o resultado no `.env`.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Salve o arquivo e feche o Bloco de Notas.

### 6. Rode o site

```powershell
npm run dev
```

Abra http://localhost:3000. Deixe o terminal aberto enquanto usa o site. Para parar, aperte `Ctrl + C`.

### 7. Primeiro acesso

O banco começa vazio.

1. Clique em **Cadastrar** e crie a conta da empresa. O CNPJ precisa ter dígitos válidos; para teste, use `11.222.333/0001-81`. O cadastro pede dois acessos: o dos recrutadores e o do administrador, cada um com e-mail e senha. As duas senhas precisam ser diferentes e ter pelo menos 8 caracteres, uma letra maiúscula, uma minúscula, um número e um símbolo. Escolha o plano Gratuito (os pagos levam ao pagamento simulado).
2. Crie um **perfil de recrutador** com um PIN de 4 números.
3. Faça uma busca.

Nas próximas vezes, basta conferir se o MySQL está ligado, rodar `npm run dev` e fazer login.

---

## Banco de dados

O arquivo do banco é o [`banco/oasis.sql`](banco/oasis.sql). Ele cria o banco `oasis` com todas as tabelas, **sem nenhum dado**.

### Pelo MySQL Workbench

1. Abra o **MySQL Workbench** e clique na conexão local (**Local instance MySQL80**). Digite a senha do `root`.
2. No menu, vá em **File > Open SQL Script** e escolha o arquivo `banco/oasis.sql`, dentro da pasta do projeto.
3. Clique no ícone do **raio** (Execute), sem selecionar nenhum trecho.
4. No painel **Schemas**, clique em atualizar. O banco `oasis` deve aparecer com as tabelas.

Execute o arquivo **uma única vez**. Se aparecer `Table ... already exists`, o banco já foi criado.

### Alternativa pelo terminal (Prisma)

Use este caminho **no lugar** do anterior. Faça antes o passo 5 (`.env`) e depois rode:

```powershell
npx prisma migrate deploy
```

O comando cria o banco `oasis`, se não existir, e aplica as tabelas. Também serve para **atualizar** um banco antigo depois de um `git pull`.

---

## Recebendo atualizações

```powershell
git pull
npm install
npx prisma migrate deploy
npm run dev
```

## Problemas comuns

| Mensagem ou sintoma | O que fazer |
|---|---|
| `npm : ... execução de scripts foi desabilitada` | Use o **Prompt de Comando (cmd)** no lugar do PowerShell. |
| `Access denied for user 'root'` | A senha no `DATABASE_URL` está errada. |
| `ECONNREFUSED` ou `pool timeout` | O MySQL está desligado. Abra **Serviços** do Windows e inicie o **MySQL80**. Confira também a senha. |
| `RSA public key is not available` | Abra a conexão no MySQL Workbench (digitando a senha), deixe aberta e rode `npm run dev` de novo. Pode voltar a acontecer depois de reiniciar o computador. |
| `Unknown database 'oasis'` ou `Table ... doesn't exist` | Faça a seção [Banco de dados](#banco-de-dados). |
| Busca não consulta o GitHub | Confira o `GITHUB_TOKEN` (pode ter vencido) e reinicie com `npm run dev`. |
| `Port 3000 is in use` | Use o endereço que o terminal mostrar, ou feche o outro programa. |
| Mudei o `.env` e nada aconteceu | Pare com `Ctrl + C` e rode `npm run dev` de novo. |

## Testes automáticos

```powershell
npm test
```

## Estrutura das pastas

| Pasta | Conteúdo |
|---|---|
| `src/app` | Páginas e ações do servidor |
| `src/components` | Componentes visuais |
| `src/lib` | Regras de busca, sessão e acesso ao GitHub |
| `prisma` | Modelo do banco e migrations |
| `banco` | Arquivo SQL para criar o banco |

## Observações

- Os dados do GitHub são públicos e podem estar incompletos; a plataforma apoia a análise e não substitui a avaliação humana.
- Os planos e limites (Gratuito, Profissional, Empresarial) são provisórios.
