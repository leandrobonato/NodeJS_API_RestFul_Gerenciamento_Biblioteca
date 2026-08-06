const { Router } = require('express');
const controller = require('../controllers/book.controller');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { idParamSchema } = require('../validators/common.schema');
const {
  createBookSchema,
  updateBookSchema,
  listBooksQuerySchema,
} = require('../validators/book.schema');

const router = Router();

router.post('/', validate({ body: createBookSchema }), asyncHandler(controller.create));
router.get('/', validate({ query: listBooksQuerySchema }), asyncHandler(controller.list));
router.get('/:id', validate({ params: idParamSchema }), asyncHandler(controller.getById));
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateBookSchema }),
  asyncHandler(controller.update)
);
router.delete('/:id', validate({ params: idParamSchema }), asyncHandler(controller.remove));

module.exports = router;
