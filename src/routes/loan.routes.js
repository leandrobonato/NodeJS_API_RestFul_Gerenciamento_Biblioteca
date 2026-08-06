const { Router } = require('express');
const controller = require('../controllers/loan.controller');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { idParamSchema } = require('../validators/common.schema');
const { createLoanSchema, listLoansQuerySchema } = require('../validators/loan.schema');

const router = Router();

router.post('/', validate({ body: createLoanSchema }), asyncHandler(controller.create));
router.get('/', validate({ query: listLoansQuerySchema }), asyncHandler(controller.list));
router.get('/:id', validate({ params: idParamSchema }), asyncHandler(controller.getById));
router.patch(
  '/:id/return',
  validate({ params: idParamSchema }),
  asyncHandler(controller.returnLoan)
);

module.exports = router;
