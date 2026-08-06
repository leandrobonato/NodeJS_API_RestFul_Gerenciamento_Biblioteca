# API RESTful de Gerenciamento de Biblioteca

> Não é um CRUD de quatro tabelas. É um CRUD de quatro tabelas que **sabe
> dizer não**: livro sem cópia disponível, membro em atraso, autor com livros
> cadastrados — cada uma dessas regras é código testado, não um comentário
> "// TODO: validar depois".

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Zod](https://img.shields.io/badge/Valida%C3%A7%C3%A3o-Zod-3E67B1)](https://zod.dev/)
[![Testes](https://img.shields.io/badge/testes-27%2F27-brightgreen)](tests/)

---

## O problema

Todo tutorial de "API de biblioteca" resolve a metade fácil: cadastrar livro,
cadastrar autor, `POST`/`GET`/`PUT`/`DELETE`. A metade que separa um exercício
de um sistema usável é a outra: **o que acontece quando alguém tenta
emprestar o último exemplar duas vezes?** Quando um membro com três livros em
atraso tenta pegar um quarto? Quando alguém tenta apagar um autor que ainda
tem livros no catálogo?

Sem essas respostas, "gerenciar empréstimos" vira uma tabela sem regra —
qualquer client pode deixar o sistema num estado inconsistente.

## A solução

As regras de negócio moram na camada de serviço, não espalhadas entre rotas —
e cada uma delas roda dentro de uma transação Prisma, para não haver janela
onde duas requisições concorrentes emprestem o mesmo último exemplar:

```js
// src/services/loan.service.js
return prisma.$transaction(async (tx) => {
  const book = await tx.book.findUnique({ where: { id: data.bookId } });
  if (book.availableCopies <= 0) {
    throw AppError.conflict('Nenhuma cópia disponível para este livro no momento');
  }

  const overdueLoan = await tx.loan.findFirst({
    where: { memberId: data.memberId, status: 'ACTIVE', dueDate: { lt: new Date() } },
  });
  if (overdueLoan) {
    throw AppError.conflict('Membro possui empréstimo em atraso e não pode realizar novos empréstimos até regularizar');
  }

  await tx.book.update({ where: { id: data.bookId }, data: { availableCopies: { decrement: 1 } } });
  return tx.loan.create({ data: { ...data, dueDate: addDays(new Date(), days) } });
});
```

Um único middleware de erro traduz cada regra de negócio, cada violação de
constraint do Prisma e cada erro de validação do Zod para o código HTTP certo
— o controller nunca vê um `try/catch`.

## Regras de negócio implementadas

| Ação | Bloqueio | Código |
|---|---|---|
| Emprestar livro sem cópia disponível | `availableCopies <= 0` | `409` |
| Emprestar para membro inativo | `member.active === false` | `409` |
| Emprestar para membro com atraso | existe `Loan` `ACTIVE` com `dueDate < hoje` | `409` |
| Devolver empréstimo já devolvido | `status === 'RETURNED'` | `409` |
| Apagar autor com livros cadastrados | FK `Restrict` | `409` |
| Apagar livro/membro com histórico de empréstimo | FK `Restrict` | `409` |
| Cadastrar ISBN ou e-mail duplicado | constraint `UNIQUE` | `409` |
| Reduzir `totalCopies` abaixo do que já está emprestado | validação no service | `422` |

Cada linha desta tabela tem um teste correspondente em `tests/`.

## Prova de funcionamento

27 testes de integração (Jest + Supertest), rodando a API real por cima de um
banco real — sem mocks no meio do caminho:

```
PASS tests/loan.test.js     (7 testes — a parte que importa: as regras de empréstimo)
PASS tests/book.test.js     (7 testes)
PASS tests/author.test.js   (9 testes)
PASS tests/member.test.js   (4 testes)

Test Suites: 4 passed, 4 total
Tests:       27 passed, 27 total
```

E o fluxo completo validado também na mão, com o servidor de pé e `curl` de
verdade — cria autor → livro → membro → empréstimo, confirma que
`availableCopies` cai para `0`, confirma que um segundo empréstimo do mesmo
exemplar é recusado com `409`, devolve, confirma que `availableCopies` volta a
`1`.

## Rodando em poucos minutos

```bash
npm install
cp .env.example .env        # ajuste DATABASE_URL para o seu Postgres
npx prisma migrate dev --name init
npm run dev
```

```bash
curl -X POST localhost:3000/api/v1/authors \
  -H "Content-Type: application/json" \
  -d '{"name":"Machado de Assis"}'
```

Passo a passo completo, incluindo como rodar a suíte de testes, em
[docs/SETUP.md](docs/SETUP.md).

## Endpoints

| Recurso | Rotas |
|---|---|
| Autores | `POST /authors` · `GET /authors` · `GET /authors/:id` · `PUT /authors/:id` · `DELETE /authors/:id` |
| Livros | `POST /books` · `GET /books` · `GET /books/:id` · `PUT /books/:id` · `DELETE /books/:id` |
| Membros | `POST /members` · `GET /members` · `GET /members/:id` · `PUT /members/:id` · `DELETE /members/:id` |
| Empréstimos | `POST /loans` · `GET /loans` · `GET /loans/:id` · `PATCH /loans/:id/return` |

Todos os `GET` de listagem suportam paginação e busca. Referência completa,
com exemplos de request/response e todos os códigos de erro, em
[docs/API.md](docs/API.md).

## Stack

| Camada | Tecnologia | Por quê |
|---|---|---|
| Servidor HTTP | Express 4 | maduro, sem mágica, direto ao ponto |
| Banco | PostgreSQL | integridade referencial e constraints reais por trás das regras de negócio |
| ORM | Prisma | migrations versionadas, client tipado, transações explícitas |
| Validação | Zod | schemas declarativos para body/query/params, reaproveitados entre criação e atualização |
| Testes | Jest + Supertest | testes de integração batendo na API real, não só na função isolada |
| Segurança básica | Helmet, CORS | headers HTTP corretos por padrão |

## Estrutura

```
src/
├── routes/        um arquivo por recurso
├── controllers/    tradução HTTP ↔ service
├── services/       regra de negócio + Prisma
├── validators/     schemas Zod
├── middlewares/     validate, asyncHandler, errorHandler, notFound
└── errors/          AppError (erro de domínio com statusCode)
prisma/schema.prisma  modelos Author, Book, Member, Loan
tests/                 Jest + Supertest, um arquivo por recurso
docs/                  documentação técnica, API e setup
```

Decisões de arquitetura (por que transação no empréstimo, por que o atraso é
calculado em leitura e não persistido, por que `status` é `String` e não
`enum`) documentadas em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Aplicações comerciais diretas

O mesmo desenho — cadastro com relações, controle de disponibilidade e regras
de bloqueio testadas — atende qualquer sistema de **empréstimo ou reserva de
recursos limitados**:

- Bibliotecas escolares, universitárias e corporativas
- Locação de equipamentos (ferramentas, EPIs, notebooks corporativos)
- Reserva de salas, veículos de frota ou espaços compartilhados
- Sistemas de check-out interno (material de almoxarifado, brindes de evento)
- Qualquer catálogo com "quantidade disponível" que precisa ficar correto sob
  requisições concorrentes

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/API.md](docs/API.md) | referência completa de endpoints, payloads e erros |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | camadas, modelo de dados, decisões de design |
| [docs/SETUP.md](docs/SETUP.md) | instalação, configuração e como rodar os testes |

## Ideias de evolução

Fora do escopo deste exercício, mas seriam os próximos passos naturais para
produção: autenticação (JWT) e autorização por papel (bibliotecário vs.
membro), rate limiting, um job agendado para notificar empréstimos vencidos,
documentação OpenAPI/Swagger gerada a partir dos schemas Zod, e um
`docker-compose.yml` com Postgres para onboarding de um clique.

---

## Autor

**Leandro Miozzo Bonato** — desenvolvedor sênior com 14 anos de experiência
(desde 2012) em sistemas empresariais e bancos de dados (Oracle, Firebird,
SQL Server, MySQL), com foco recente em ampliar essa base para o ecossistema
Node.js e APIs REST modernas.

- 14 anos otimizando consultas, procedures e modelagem de dados em ambientes
  onde inconsistência não é opção — a mesma disciplina aplicada aqui nas
  regras de negócio e nas constraints do schema Prisma
- Certificação **Oracle Database: Program with PL/SQL** · 4 artigos técnicos
  publicados na comunidade Oracle Brasil
- Pós-graduação em **Banco de Dados** (Unyleya) e em **Ciência de Dados,
  Analytics, ML e Deep Learning** (PUC-Rio, em andamento)
- Desenvolvimento e consumo de APIs REST/SOAP em sistemas empresariais ao
  longo de toda a carreira

**GitHub:** [github.com/leandrobonato](https://github.com/leandrobonato) ·
**LinkedIn:** [linkedin.com/in/leandro-miozzo-bonato](https://linkedin.com/in/leandro-miozzo-bonato)

---

<div align="center">

**Precisa de uma API com regras de negócio reais, não só endpoints CRUD?**
Vamos conversar.

</div>
