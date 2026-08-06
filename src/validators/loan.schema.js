const { z } = require('zod');
const { paginationQuerySchema } = require('./common.schema');

const createLoanSchema = z.object({
  bookId: z.coerce.number().int().positive('bookId é obrigatório'),
  memberId: z.coerce.number().int().positive('memberId é obrigatório'),
  days: z.coerce.number().int().min(1).max(90).optional(),
});

const listLoansQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['ACTIVE', 'RETURNED']).optional(),
  overdue: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  bookId: z.coerce.number().int().positive().optional(),
  memberId: z.coerce.number().int().positive().optional(),
});

module.exports = { createLoanSchema, listLoansQuerySchema };
