const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { resetDb, createAuthor, createBook } = require('./helpers');

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/v1/authors', () => {
  it('cria um autor válido', async () => {
    const res = await request(app)
      .post('/api/v1/authors')
      .send({ name: 'Clarice Lispector', nationality: 'Brasileira' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Clarice Lispector' });
  });

  it('rejeita nome muito curto', async () => {
    const res = await request(app).post('/api/v1/authors').send({ name: 'A' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].campo).toBe('name');
  });
});

describe('GET /api/v1/authors', () => {
  it('lista autores paginados', async () => {
    await createAuthor({ name: 'Autor 1' });
    await createAuthor({ name: 'Autor 2' });

    const res = await request(app).get('/api/v1/authors?pageSize=1&page=1');

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.meta.total).toBe(2);
    expect(res.body.meta.totalPages).toBe(2);
  });

  it('filtra por search', async () => {
    await createAuthor({ name: 'Jorge Amado' });
    await createAuthor({ name: 'Cecília Meireles' });

    const res = await request(app).get('/api/v1/authors?search=Jorge');

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Jorge Amado');
  });
});

describe('GET /api/v1/authors/:id', () => {
  it('retorna 404 para autor inexistente', async () => {
    const res = await request(app).get('/api/v1/authors/9999');
    expect(res.status).toBe(404);
  });

  it('retorna o autor com seus livros', async () => {
    const author = await createAuthor();
    await createBook({ authorId: author.id });

    const res = await request(app).get(`/api/v1/authors/${author.id}`);

    expect(res.status).toBe(200);
    expect(res.body.books).toHaveLength(1);
  });
});

describe('PUT /api/v1/authors/:id', () => {
  it('atualiza campos parciais', async () => {
    const author = await createAuthor();

    const res = await request(app)
      .put(`/api/v1/authors/${author.id}`)
      .send({ bio: 'Nova bio' });

    expect(res.status).toBe(200);
    expect(res.body.bio).toBe('Nova bio');
  });
});

describe('DELETE /api/v1/authors/:id', () => {
  it('remove autor sem livros', async () => {
    const author = await createAuthor();

    const res = await request(app).delete(`/api/v1/authors/${author.id}`);

    expect(res.status).toBe(204);
  });

  it('bloqueia remoção de autor com livros (409)', async () => {
    const author = await createAuthor();
    await createBook({ authorId: author.id });

    const res = await request(app).delete(`/api/v1/authors/${author.id}`);

    expect(res.status).toBe(409);
  });
});
