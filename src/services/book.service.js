const prisma = require('../lib/prisma');
const AppError = require('../errors/AppError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const create = async (data) => {
  const author = await prisma.author.findUnique({ where: { id: data.authorId } });
  if (!author) throw AppError.badRequest('authorId não corresponde a um autor existente');

  return prisma.book.create({
    data: { ...data, availableCopies: data.totalCopies },
  });
};

const list = async (query) => {
  const { page, pageSize, skip, take } = parsePagination(query);
  const where = {
    ...(query.search ? { title: { contains: query.search } } : {}),
    ...(query.authorId ? { authorId: query.authorId } : {}),
    ...(query.available !== undefined
      ? { availableCopies: query.available ? { gt: 0 } : { lte: 0 } }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.book.findMany({
      where,
      skip,
      take,
      orderBy: { title: 'asc' },
      include: { author: { select: { id: true, name: true } } },
    }),
    prisma.book.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, pageSize, total) };
};

const getById = async (id) => {
  const book = await prisma.book.findUnique({
    where: { id },
    include: { author: { select: { id: true, name: true } } },
  });
  if (!book) throw AppError.notFound('Livro');
  return book;
};

const update = async (id, data) => {
  const current = await getById(id);

  if (data.authorId) {
    const author = await prisma.author.findUnique({ where: { id: data.authorId } });
    if (!author) throw AppError.badRequest('authorId não corresponde a um autor existente');
  }

  // Se totalCopies mudar, ajusta availableCopies pela mesma diferença,
  // sem derrubar o número de cópias já emprestadas.
  const updateData = { ...data };
  if (data.totalCopies !== undefined) {
    const diff = data.totalCopies - current.totalCopies;
    const newAvailable = current.availableCopies + diff;
    if (newAvailable < 0) {
      throw AppError.unprocessable(
        'Não é possível reduzir totalCopies abaixo do número de cópias atualmente emprestadas'
      );
    }
    updateData.availableCopies = newAvailable;
  }

  return prisma.book.update({ where: { id }, data: updateData });
};

const remove = async (id) => {
  await getById(id);
  return prisma.book.delete({ where: { id } });
};

module.exports = { create, list, getById, update, remove };
