# Referência da API

Base URL: `http://localhost:3000/api/v1`

Todas as respostas são JSON. Não há autenticação nesta versão (fora do escopo
do exercício) — ver [ideias de evolução](../README.md#ideias-de-evolução) no
README para como adicionar.

## Convenções

- **Paginação**: `GET`s de listagem aceitam `?page=1&pageSize=10` (máx. 100) e
  devolvem `{ items: [...], meta: { page, pageSize, total, totalPages } }`.
- **Erros**: sempre `{ "error": { "message": "...", "details": [...] } }`.
  `details` só aparece em erros de validação (400), com um item por campo
  inválido: `{ "campo": "email", "mensagem": "email inválido" }`.
- **Datas**: ISO 8601 (`2026-08-06T12:00:00.000Z`).

---

## Autores

### `POST /authors`

**Body:**

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `name` | string | sim | 2–150 caracteres |
| `bio` | string | não | até 2000 caracteres |
| `birthDate` | data ISO | não | |
| `nationality` | string | não | até 80 caracteres |

**201 Created:**
```json
{ "id": 1, "name": "Machado de Assis", "bio": null, "birthDate": null, "nationality": "Brasileira", "createdAt": "...", "updatedAt": "..." }
```

### `GET /authors`

**Query:** `page`, `pageSize`, `search` (por nome).

### `GET /authors/:id`

Inclui a lista de livros do autor (`id`, `title`). `404` se não existir.

### `PUT /authors/:id`

Mesmo body do `POST`, todos os campos opcionais (atualização parcial).

### `DELETE /authors/:id`

`204 No Content`. **`409 Conflict`** se o autor tiver livros cadastrados.

---

## Livros

### `POST /books`

**Body:**

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `title` | string | sim | até 300 caracteres |
| `isbn` | string | sim | único; 10–17 caracteres (dígitos, `X`, `-`) |
| `authorId` | number | sim | precisa existir |
| `publishedYear` | number | não | entre 1450 e o ano atual |
| `totalCopies` | number | não | padrão 1; define `availableCopies` inicial |

**201 Created** — `availableCopies` nasce igual a `totalCopies`.

**Erros:** `400` se `authorId` não existir · `409` se `isbn` já estiver cadastrado.

### `GET /books`

**Query:** `page`, `pageSize`, `search` (por título), `authorId`,
`available` (`true`/`false` — filtra por `availableCopies > 0` ou `= 0`).

### `GET /books/:id`

Inclui `author: { id, name }`. `404` se não existir.

### `PUT /books/:id`

Mesmo body do `POST`, todos os campos opcionais. Se `totalCopies` mudar,
`availableCopies` é ajustado pela mesma diferença — **`422 Unprocessable
Entity`** se a redução deixaria `availableCopies` negativo (ou seja, reduzir
abaixo do que já está emprestado).

### `DELETE /books/:id`

`204 No Content`. `409` se o livro tiver empréstimos no histórico.

---

## Membros

### `POST /members`

**Body:**

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `name` | string | sim | 2–150 caracteres |
| `email` | string | sim | único, formato de e-mail |
| `phone` | string | não | até 30 caracteres |

**201 Created** — `active: true` por padrão. **`409`** se `email` já existir.

### `GET /members`

**Query:** `page`, `pageSize`, `search` (nome ou e-mail).

### `GET /members/:id`

`404` se não existir.

### `PUT /members/:id`

Todos os campos opcionais, incluindo `active` (boolean) — usado para
desativar um membro sem apagar seu histórico.

### `DELETE /members/:id`

`204 No Content`. `409` se o membro tiver empréstimos no histórico.

---

## Empréstimos

### `POST /loans`

**Body:**

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `bookId` | number | sim | livro a emprestar |
| `memberId` | number | sim | membro que está pegando emprestado |
| `days` | number | não | prazo em dias (1–90); padrão: `LOAN_PERIOD_DAYS` (14) |

**201 Created:**
```json
{
  "id": 10, "bookId": 3, "memberId": 7,
  "loanDate": "2026-08-06T12:00:00.000Z",
  "dueDate": "2026-08-20T12:00:00.000Z",
  "returnDate": null, "status": "ACTIVE", "overdue": false
}
```

**Regras de negócio (todas retornam `409 Conflict`):**

| Condição | Mensagem |
|---|---|
| Livro sem cópia disponível | "Nenhuma cópia disponível para este livro no momento" |
| Membro inativo | "Membro está inativo e não pode realizar empréstimos" |
| Membro com empréstimo em atraso | "Membro possui empréstimo em atraso e não pode realizar novos empréstimos até regularizar" |

`400` se `bookId`/`memberId` não existirem.

### `GET /loans`

**Query:** `page`, `pageSize`, `status` (`ACTIVE`/`RETURNED`), `overdue`
(`true`/`false`), `bookId`, `memberId`. Cada item inclui `book` e `member`
resumidos e o campo calculado `overdue`.

### `GET /loans/:id`

`404` se não existir.

### `PATCH /loans/:id/return`

Marca o empréstimo como devolvido (`returnDate` = agora, `status` =
`RETURNED`) e devolve uma cópia ao `availableCopies` do livro.

**`409 Conflict`** se o empréstimo já estava `RETURNED`.

---

## Exemplo de fluxo completo (curl)

```bash
AUTHOR_ID=$(curl -s -X POST localhost:3000/api/v1/authors \
  -H "Content-Type: application/json" \
  -d '{"name":"Machado de Assis"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

BOOK_ID=$(curl -s -X POST localhost:3000/api/v1/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Dom Casmurro\",\"isbn\":\"9788535910692\",\"authorId\":$AUTHOR_ID}" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

MEMBER_ID=$(curl -s -X POST localhost:3000/api/v1/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Ana Silva","email":"ana@exemplo.com"}' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

LOAN_ID=$(curl -s -X POST localhost:3000/api/v1/loans \
  -H "Content-Type: application/json" \
  -d "{\"bookId\":$BOOK_ID,\"memberId\":$MEMBER_ID}" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

curl -X PATCH localhost:3000/api/v1/loans/$LOAN_ID/return
```
