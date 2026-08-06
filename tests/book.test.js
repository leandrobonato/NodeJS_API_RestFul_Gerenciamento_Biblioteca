const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { resetDb, createAuthor, createBook } = require('./helpers');

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/v1/books', () => {
  it('cria um livro válido e inicializa availableCopies = totalCopies', async () => {
    const author = await createAuthor();

    const res = await request(app).post('/api/v1/books').send({
      title: 'O Alienista',
      isbn: '9788535910692',
      authorId: author.id,
      totalCopies: 5,
    });

    expect(res.status).toBe(201);
    expect(res.body.availableCopies).toBe(5);
  });

  it('rejeita authorId inexistente', async () => {
    const res = await request(app).post('/api/v1/books').send({
      title: 'Livro Órfão',
      isbn: '9788535910693',
      authorId: 9999,
    });

    expect(res.status).toBe(400);
  });

  it('rejeita isbn duplicado (409)', async () => {
    const author = await createAuthor();
    await createBook({ authorId: author.id, isbn: '9780000000001' });

    const res = await request(app).post('/api/v1/books').send({
      title: 'Outro título',
      isbn: '9780000000001',
      authorId: author.id,
    });

    expect(res.status).toBe(409);
  });
});

describe('GET /api/v1/books', () => {
  it('filtra por disponibilidade', async () => {
    const author = await createAuthor();
    await createBook({ authorId: author.id, availableCopies: 0, totalCopies: 1 });
    await createBook({ authorId: author.id, availableCopies: 2, totalCopies: 2 });

    const res = await request(app).get('/api/v1/books?available=true');

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
  });
});

describe('PUT /api/v1/books/:id', () => {
  it('aumenta totalCopies e reflete em availableCopies', async () => {
    const book = await createBook({ totalCopies: 2, availableCopies: 2 });

    const res = await request(app).put(`/api/v1/books/${book.id}`).send({ totalCopies: 5 });

    expect(res.status).toBe(200);
    expect(res.body.availableCopies).toBe(5);
  });

  it('bloqueia reduzir totalCopies abaixo do emprestado (422)', async () => {
    const book = await createBook({ totalCopies: 2, availableCopies: 0 });

    const res = await request(app).put(`/api/v1/books/${book.id}`).send({ totalCopies: 1 });

    expect(res.status).toBe(422);
  });
});

describe('DELETE /api/v1/books/:id', () => {
  it('remove livro sem empréstimos', async () => {
    const book = await createBook();

    const res = await request(app).delete(`/api/v1/books/${book.id}`);

    expect(res.status).toBe(204);
  });
});
