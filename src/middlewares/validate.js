const AppError = require('../errors/AppError');

// schemas: { body?: ZodSchema, query?: ZodSchema, params?: ZodSchema }
const validate = (schemas) => (req, res, next) => {
  for (const key of ['params', 'query', 'body']) {
    const schema = schemas[key];
    if (!schema) continue;

    const result = schema.safeParse(req[key]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensagem: issue.message,
      }));
      return next(AppError.badRequest('Dados de entrada inválidos', details));
    }
    req[key] = result.data;
  }
  next();
};

module.exports = validate;
