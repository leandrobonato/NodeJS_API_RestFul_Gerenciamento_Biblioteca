const { z } = require('zod');
const { paginationQuerySchema } = require('./common.schema');

const createMemberSchema = z.object({
  name: z.string().trim().min(2, 'name deve ter ao menos 2 caracteres').max(150),
  email: z.string().trim().email('email inválido'),
  phone: z.string().trim().max(30).optional(),
});

const updateMemberSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    email: z.string().trim().email('email inválido'),
    phone: z.string().trim().max(30),
    active: z.boolean(),
  })
  .partial();

const listMembersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(),
});

module.exports = { createMemberSchema, updateMemberSchema, listMembersQuerySchema };
