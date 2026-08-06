const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { resetDb, createMember } = require('./helpers');

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/v1/members', () => {
  it('cria um membro válido', async () => {
    const res = await request(app)
      .post('/api/v1/members')
      .send({ name: 'João Souza', email: 'joao@exemplo.com' });

    expect(res.status).toBe(201);
    expect(res.body.active).toBe(true);
  });

  it('rejeita email inválido', async () => {
    const res = await request(app)
      .post('/api/v1/members')
      .send({ name: 'João Souza', email: 'não-é-email' });

    expect(res.status).toBe(400);
  });

  it('rejeita email duplicado (409)', async () => {
    await createMember({ email: 'dup@exemplo.com' });

    const res = await request(app)
      .post('/api/v1/members')
      .send({ name: 'Outra Pessoa', email: 'dup@exemplo.com' });

    expect(res.status).toBe(409);
  });
});

describe('PUT /api/v1/members/:id', () => {
  it('desativa um membro', async () => {
    const member = await createMember();

    const res = await request(app)
      .put(`/api/v1/members/${member.id}`)
      .send({ active: false });

    expect(res.status).toBe(200);
    expect(res.body.active).toBe(false);
  });
});
