const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { resetDb, createAuthor, createBook, createMember } = require('./helpers');

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/v1/loans', () => {
  it('cria um empréstimo e decrementa availableCopies', async () => {
    const book = await createBook({ totalCopies: 1, availableCopies: 1 });
    const member = await createMember();

    const res = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: book.id, memberId: member.id });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('ACTIVE');

    const updatedBook = await prisma.book.findUnique({ where: { id: book.id } });
    expect(updatedBook.availableCopies).toBe(0);
  });

  it('bloqueia empréstimo sem cópias disponíveis (409)', async () => {
    const book = await createBook({ totalCopies: 1, availableCopies: 0 });
    const member = await createMember();

    const res = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: book.id, memberId: member.id });

    expect(res.status).toBe(409);
  });

  it('bloqueia empréstimo para membro inativo (409)', async () => {
    const book = await createBook();
    const member = await createMember({ active: false });

    const res = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: book.id, memberId: member.id });

    expect(res.status).toBe(409);
  });

  it('bloqueia novo empréstimo se membro tem empréstimo em atraso (409)', async () => {
    const author = await createAuthor();
    const overdueBook = await createBook({ authorId: author.id });
    const newBook = await createBook({ authorId: author.id });
    const member = await createMember();

    // Empréstimo já vencido, criado diretamente via Prisma (a API não permite setar dueDate no passado).
    await prisma.loan.create({
      data: {
        bookId: overdueBook.id,
        memberId: member.id,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    });

    const res = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: newBook.id, memberId: member.id });

    expect(res.status).toBe(409);
  });
});

describe('PATCH /api/v1/loans/:id/return', () => {
  it('devolve o empréstimo e incrementa availableCopies', async () => {
    const book = await createBook({ totalCopies: 1, availableCopies: 1 });
    const member = await createMember();

    const created = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: book.id, memberId: member.id });

    const res = await request(app).patch(`/api/v1/loans/${created.body.id}/return`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('RETURNED');

    const updatedBook = await prisma.book.findUnique({ where: { id: book.id } });
    expect(updatedBook.availableCopies).toBe(1);
  });

  it('bloqueia devolução duplicada (409)', async () => {
    const book = await createBook();
    const member = await createMember();

    const created = await request(app)
      .post('/api/v1/loans')
      .send({ bookId: book.id, memberId: member.id });

    await request(app).patch(`/api/v1/loans/${created.body.id}/return`);
    const res = await request(app).patch(`/api/v1/loans/${created.body.id}/return`);

    expect(res.status).toBe(409);
  });
});

describe('GET /api/v1/loans', () => {
  it('filtra empréstimos em atraso via overdue=true', async () => {
    const book = await createBook();
    const member = await createMember();

    await prisma.loan.create({
      data: {
        bookId: book.id,
        memberId: member.id,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    });

    const res = await request(app).get('/api/v1/loans?overdue=true');

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].overdue).toBe(true);
  });
});
