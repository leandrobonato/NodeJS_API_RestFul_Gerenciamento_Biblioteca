const { Router } = require('express');
const controller = require('../controllers/author.controller');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { idParamSchema } = require('../validators/common.schema');
const {
  createAuthorSchema,
  updateAuthorSchema,
  listAuthorsQuerySchema,
} = require('../validators/author.schema');

const router = Router();

router.post('/', validate({ body: createAuthorSchema }), asyncHandler(controller.create));
router.get('/', validate({ query: listAuthorsQuerySchema }), asyncHandler(controller.list));
router.get('/:id', validate({ params: idParamSchema }), asyncHandler(controller.getById));
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateAuthorSchema }),
  asyncHandler(controller.update)
);
router.delete('/:id', validate({ params: idParamSchema }), asyncHandler(controller.remove));

module.exports = router;
