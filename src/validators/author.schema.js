const { z } = require('zod');
const { paginationQuerySchema } = require('./common.schema');

const createAuthorSchema = z.object({
  name: z.string().trim().min(2, 'name deve ter ao menos 2 caracteres').max(150),
  bio: z.string().trim().max(2000).optional(),
  birthDate: z.coerce.date().optional(),
  nationality: z.string().trim().max(80).optional(),
});

const updateAuthorSchema = createAuthorSchema.partial();

const listAuthorsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(),
});

module.exports = { createAuthorSchema, updateAuthorSchema, listAuthorsQuerySchema };
