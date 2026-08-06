const { Router } = require('express');
const controller = require('../controllers/member.controller');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { idParamSchema } = require('../validators/common.schema');
const {
  createMemberSchema,
  updateMemberSchema,
  listMembersQuerySchema,
} = require('../validators/member.schema');

const router = Router();

router.post('/', validate({ body: createMemberSchema }), asyncHandler(controller.create));
router.get('/', validate({ query: listMembersQuerySchema }), asyncHandler(controller.list));
router.get('/:id', validate({ params: idParamSchema }), asyncHandler(controller.getById));
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateMemberSchema }),
  asyncHandler(controller.update)
);
router.delete('/:id', validate({ params: idParamSchema }), asyncHandler(controller.remove));

module.exports = router;
