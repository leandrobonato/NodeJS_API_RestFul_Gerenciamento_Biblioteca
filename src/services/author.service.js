const prisma = require('../lib/prisma');
const AppError = require('../errors/AppError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const create = (data) => prisma.author.create({ data });

const list = async (query) => {
  const { page, pageSize, skip, take } = parsePagination(query);
  const where = query.search
    ? { name: { contains: query.search } }
    : undefined;

  const [items, total] = await Promise.all([
    prisma.author.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
    prisma.author.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, pageSize, total) };
};

const getById = async (id) => {
  const author = await prisma.author.findUnique({
    where: { id },
    include: { books: { select: { id: true, title: true } } },
  });
  if (!author) throw AppError.notFound('Autor');
  return author;
};

const update = async (id, data) => {
  await getById(id);
  return prisma.author.update({ where: { id }, data });
};

const remove = async (id) => {
  await getById(id);
  return prisma.author.delete({ where: { id } });
};

module.exports = { create, list, getById, update, remove };
