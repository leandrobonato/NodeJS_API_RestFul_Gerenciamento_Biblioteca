const { Prisma } = require('@prisma/client');
const AppError = require('../errors/AppError');

const handlePrismaError = (err) => {
  switch (err.code) {
    case 'P2002': {
      const fields = err.meta?.target ?? [];
      return AppError.conflict(`Já existe um registro com o mesmo valor em: ${fields}`, { fields });
    }
    case 'P2025':
      return AppError.notFound();
    case 'P2003':
    case 'P2014':
      return AppError.conflict(
        'Operação bloqueada: existem registros relacionados que dependem deste recurso'
      );
    default:
      return null;
  }
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = handlePrismaError(err) ?? error;
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: { message: error.message, details: error.details },
    });
  }

  console.error(err);
  return res.status(500).json({
    error: { message: 'Erro interno do servidor' },
  });
};

module.exports = errorHandler;
