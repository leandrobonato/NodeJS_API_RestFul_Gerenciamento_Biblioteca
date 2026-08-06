const prisma = require('../lib/prisma');
const AppError = require('../errors/AppError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const create = (data) => prisma.member.create({ data });

const list = async (query) => {
  const { page, pageSize, skip, take } = parsePagination(query);
  const where = query.search
    ? {
        OR: [
          { name: { contains: query.search } },
          { email: { contains: query.search } },
        ],
      }
    : undefined;

  const [items, total] = await Promise.all([
    prisma.member.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
    prisma.member.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(page, pageSize, total) };
};

const getById = async (id) => {
  const member = await prisma.member.findUnique({ where: { id } });
  if (!member) throw AppError.notFound('Membro');
  return member;
};

const update = async (id, data) => {
  await getById(id);
  return prisma.member.update({ where: { id }, data });
};

const remove = async (id) => {
  await getById(id);
  return prisma.member.delete({ where: { id } });
};

module.exports = { create, list, getById, update, remove };
