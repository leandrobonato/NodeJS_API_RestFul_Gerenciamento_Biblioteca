const { z } = require('zod');

const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id deve ser um número inteiro positivo'),
});

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(100).optional(),
});

module.exports = { idParamSchema, paginationQuerySchema };
