const { z } = require('zod');
const { paginationQuerySchema } = require('./common.schema');

const currentYear = new Date().getFullYear();

const createBookSchema = z.object({
  title: z.string().trim().min(1, 'title é obrigatório').max(300),
  isbn: z
    .string()
    .trim()
    .regex(/^[0-9X-]{10,17}$/, 'isbn inválido'),
  publishedYear: z.coerce.number().int().min(1450).max(currentYear).optional(),
  totalCopies: z.coerce.number().int().min(1, 'totalCopies deve ser ao menos 1').default(1),
  authorId: z.coerce.number().int().positive('authorId é obrigatório'),
});

const updateBookSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    isbn: z
      .string()
      .trim()
      .regex(/^[0-9X-]{10,17}$/, 'isbn inválido'),
    publishedYear: z.coerce.number().int().min(1450).max(currentYear),
    totalCopies: z.coerce.number().int().min(1, 'totalCopies deve ser ao menos 1'),
    authorId: z.coerce.number().int().positive(),
  })
  .partial();

const listBooksQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(),
  authorId: z.coerce.number().int().positive().optional(),
  available: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

module.exports = { createBookSchema, updateBookSchema, listBooksQuerySchema };
