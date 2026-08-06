const prisma = require('../lib/prisma');
const AppError = require('../errors/AppError');
const env = require('../config/env');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// Empréstimo em aberto (ACTIVE) com prazo vencido — calculado em leitura,
// não persistido, para não depender de um job agendado para "ficar em dia".
const withOverdueFlag = (loan) => ({
  ...loan,
  overdue: loan.status === 'ACTIVE' && loan.dueDate < new Date(),
});

const create = async (data) => {
  const days = data.days ?? env.loanPeriodDays;

  return prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: data.bookId } });
    if (!book) throw AppError.badRequest('bookId não corresponde a um livro existente');
    if (book.availableCopies <= 0) {
      throw AppError.conflict('Nenhuma cópia disponível para este livro no momento');
    }

    const member = await tx.member.findUnique({ where: { id: data.memberId } });
    if (!member) throw AppError.badRequest('memberId não corresponde a um membro existente');
    if (!member.active) throw AppError.conflict('Membro está inativo e não pode realizar empréstimos');

    const overdueLoan = await tx.loan.findFirst({
      where: { memberId: data.memberId, status: 'ACTIVE', dueDate: { lt: new Date() } },
    });
    if (overdueLoan) {
      throw AppError.conflict(
        'Membro possui empréstimo em atraso e não pode realizar novos empréstimos até regularizar'
      );
    }

    await tx.book.update({
      where: { id: data.bookId },
      data: { availableCopies: { decrement: 1 } },
    });

    const loan = await tx.loan.create({
      data: {
        bookId: data.bookId,
        memberId: data.memberId,
        dueDate: addDays(new Date(), days),
      },
    });

    return withOverdueFlag(loan);
  });
};

const list = async (query) => {
  const { page, pageSize, skip, take } = parsePagination(query);
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.bookId ? { bookId: query.bookId } : {}),
    ...(query.memberId ? { memberId: query.memberId } : {}),
    ...(query.overdue ? { status: 'ACTIVE', dueDate: { lt: new Date() } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      skip,
      take,
      orderBy: { loanDate: 'desc' },
      include: {
        book: { select: { id: true, title: true, isbn: true } },
        member: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.loan.count({ where }),
  ]);

  return { items: items.map(withOverdueFlag), meta: buildPaginationMeta(page, pageSize, total) };
};

const getById = async (id) => {
  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      book: { select: { id: true, title: true, isbn: true } },
      member: { select: { id: true, name: true, email: true } },
    },
  });
  if (!loan) throw AppError.notFound('Empréstimo');
  return withOverdueFlag(loan);
};

const returnLoan = async (id) => {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });
    if (!loan) throw AppError.notFound('Empréstimo');
    if (loan.status === 'RETURNED') {
      throw AppError.conflict('Este empréstimo já foi devolvido');
    }

    const updated = await tx.loan.update({
      where: { id },
      data: { status: 'RETURNED', returnDate: new Date() },
    });

    await tx.book.update({
      where: { id: loan.bookId },
      data: { availableCopies: { increment: 1 } },
    });

    return withOverdueFlag(updated);
  });
};

module.exports = { create, list, getById, returnLoan };
