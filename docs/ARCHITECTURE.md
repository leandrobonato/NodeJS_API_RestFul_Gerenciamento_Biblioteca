# Arquitetura

## Visão geral

```
requisição HTTP
  → middlewares globais (helmet, cors, json, morgan)
  → router do recurso (src/routes)
  → validate(schema)         — valida params/query/body com Zod, 400 em caso de erro
  → asyncHandler(controller) — encaminha erros assíncronos para o errorHandler
  → controller               — só traduz HTTP ↔ chamada de serviço
  → service                  — regra de negócio + acesso a dado via Prisma
  → errorHandler             — único lugar que formata a resposta de erro
```

Cada camada tem uma responsabilidade e não pula a anterior: um controller
nunca chama o Prisma diretamente, e um service nunca lê `req`/`res`.

## Modelo de dados

```
Author 1 ──── N Book 1 ──── N Loan N ──── 1 Member
```

- **Author** → **Book**: `onDelete: Restrict`. Não é possível apagar um autor
  com livros cadastrados (a API responde `409`).
- **Book** → **Loan** / **Member** → **Loan**: também `Restrict`. O histórico
  de empréstimos nunca é apagado em cascata por engano.
- `Book.availableCopies` é mantido em sincronia com `totalCopies` e com os
  empréstimos ativos — nunca calculado por contagem em tempo real, para evitar
  uma query extra em cada leitura de livro.

## Decisões de design

### Status do empréstimo como `String`, não enum nativo

`status` (`ACTIVE` / `RETURNED`) é uma `String` no schema, não um `enum` do
Prisma. Enums nativos do Prisma não são suportados da mesma forma em todos os
providers (SQLite, por exemplo, os emula de forma diferente do PostgreSQL).
Manter como string com valores validados no Zod deixa o schema portável entre
bancos sem abrir mão de validação — o preço é não ter o enum refletido no
banco como `CHECK`/tipo nativo.

### Atraso (`overdue`) calculado em leitura, não persistido

Um empréstimo "atrasado" é `status === 'ACTIVE' && dueDate < now`. Isso é
calculado a cada resposta (`withOverdueFlag` em `loan.service.js`), em vez de
um status `LATE` gravado no banco. Gravar o status exigiria um job agendado
rodando periodicamente para "virar" empréstimos vencidos — complexidade extra
sem necessidade real, já que o cálculo em leitura é O(1) e sempre correto.

### Transações no empréstimo e na devolução

`loan.service.js#create` e `#returnLoan` rodam dentro de `prisma.$transaction`:
verificar disponibilidade, decrementar `availableCopies` e criar o empréstimo
(ou o inverso, na devolução) precisam ser atômicos — sem transação, duas
requisições simultâneas para o último exemplar de um livro poderiam ambas
"ver" uma cópia disponível antes de qualquer uma decrementar.

### Regra de bloqueio por atraso

Um membro com qualquer empréstimo `ACTIVE` vencido não consegue pegar outro
livro emprestado (`409 Conflict`) até devolver o que está em atraso. Regra de
negócio comum em sistemas de biblioteca reais, testada em
`tests/loan.test.js`.

### Paginação e busca

Todos os `GET` de listagem aceitam `page`/`pageSize` (padrão 10, máximo 100) e
devolvem `{ items, meta: { page, pageSize, total, totalPages } }`. Busca por
texto usa `contains` do Prisma — sem `mode: 'insensitive'` de propósito, já
que esse modo só existe no provider PostgreSQL/MongoDB, e o objetivo aqui é um
schema que funciona sem alteração em qualquer um dos providers suportados.

## Tratamento de erros

Um único middleware (`src/middlewares/errorHandler.js`) traduz:

| Origem | Exemplo | HTTP |
|---|---|---|
| `AppError` explícito no service | "Nenhuma cópia disponível" | conforme definido (400/404/409/422) |
| Prisma `P2002` (unique constraint) | ISBN ou e-mail duplicado | 409 |
| Prisma `P2025` (registro não encontrado) | update/delete em id inexistente | 404 |
| Prisma `P2003`/`P2014` (FK) | apagar autor com livros | 409 |
| Erro de validação Zod | body/query/params inválidos | 400, com lista de campos em `details` |
| Qualquer outro erro | bug não previsto | 500, logado no servidor |

## Estrutura de pastas

```
src/
├── app.js              monta o Express (middlewares globais + rotas)
├── server.js            ponto de entrada, sobe o servidor HTTP
├── config/env.js        carrega .env / .env.test conforme NODE_ENV
├── routes/               um arquivo por recurso + agregador (index.js)
├── controllers/          tradução HTTP ↔ service, sem regra de negócio
├── services/             regra de negócio + Prisma
├── validators/           schemas Zod (body/query/params) por recurso
├── middlewares/          validate, asyncHandler, errorHandler, notFound
├── errors/AppError.js    erro de domínio com statusCode e details
├── lib/prisma.js         instância única do PrismaClient
└── utils/pagination.js   helpers de paginação
prisma/schema.prisma      modelos Author, Book, Member, Loan
tests/                    Jest + Supertest, um arquivo por recurso
docs/                     esta documentação
```
