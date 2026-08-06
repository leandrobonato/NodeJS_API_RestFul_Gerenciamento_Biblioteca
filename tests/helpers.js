const prisma = require('../src/lib/prisma');

// Ordem respeita as FKs: loans depende de books/members.
const resetDb = async () => {
  await prisma.loan.deleteMany();
  await prisma.book.deleteMany();
  await prisma.author.deleteMany();
  await prisma.member.deleteMany();
};

const createAuthor = (overrides = {}) =>
  prisma.author.create({
    data: { name: 'Machado de Assis', nationality: 'Brasileira', ...overrides },
  });

const createBook = async (overrides = {}) => {
  let authorId = overrides.authorId;
  if (!authorId) {
    const author = await createAuthor();
    authorId = author.id;
  }
  return prisma.book.create({
    data: {
      title: 'Dom Casmurro',
      isbn: `978-85-${Math.floor(Math.random() * 1e7)}`,
      totalCopies: 3,
      availableCopies: 3,
      ...overrides,
      authorId,
    },
  });
};

const createMember = (overrides = {}) =>
  prisma.member.create({
    data: {
      name: 'Ana Silva',
      email: `ana${Math.floor(Math.random() * 1e7)}@exemplo.com`,
      ...overrides,
    },
  });

module.exports = { resetDb, createAuthor, createBook, createMember };
