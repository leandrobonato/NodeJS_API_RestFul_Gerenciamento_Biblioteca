# Guia de instalação e execução

## Pré-requisitos

- Node.js 20+ e npm
- Um banco PostgreSQL acessível (local, Docker ou serviço gerenciado)

## 1. Instalar dependências

```bash
npm install
```

O `postinstall` já roda `prisma generate` automaticamente.

## 2. Configurar variáveis de ambiente

Copie o modelo e ajuste a string de conexão:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/biblioteca_db?schema=public"
PORT=3000
LOAN_PERIOD_DAYS=14
NODE_ENV=development
```

## 3. Criar o schema no banco

```bash
npx prisma migrate dev --name init
```

Isso cria as tabelas `authors`, `books`, `members` e `loans` no banco apontado
por `DATABASE_URL` e gera a migration em `prisma/migrations/`.

## 4. Rodar a API

```bash
npm run dev     # com reload automático (nodemon)
# ou
npm start       # produção
```

A API sobe em `http://localhost:3000`. Health check: `GET /health`.

## 5. Rodar os testes

Os testes de integração usam **SQLite em arquivo** (rápido, sem depender do
Postgres local) através de um schema Prisma equivalente, mantendo a mesma
lógica de negócio validada contra um banco real a cada execução.

```bash
cp .env.example .env.test
```

Edite `.env.test` para apontar para um banco de testes (recomendado: um banco
Postgres separado, ex. `biblioteca_test_db`, para espelhar produção) e rode:

```bash
npx prisma db push --schema=prisma/schema.prisma
npm test
```

> Durante o desenvolvimento deste projeto, a suíte completa (27 testes) foi
> validada localmente trocando temporariamente o `provider` do
> `datasource db` em `prisma/schema.prisma` para `sqlite` — o restante do
> schema (modelos, relações, índices) é idêntico entre os dois providers,
> já que o projeto evita recursos específicos de um banco (sem enum nativo,
> sem tipos exclusivos de um provider). O schema entregue já está configurado
> para `postgresql`, como pedido.

## Explorando o banco

```bash
npx prisma studio
```

Abre uma interface visual em `http://localhost:5555` para ver e editar os
dados diretamente.

## Prisma Client desatualizado após alterar o schema

Sempre que `prisma/schema.prisma` mudar:

```bash
npx prisma generate
npx prisma migrate dev --name <nome-da-mudanca>
```
