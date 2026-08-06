const { Router } = require('express');

const authorRoutes = require('./author.routes');
const bookRoutes = require('./book.routes');
const memberRoutes = require('./member.routes');
const loanRoutes = require('./loan.routes');

const router = Router();

router.use('/authors', authorRoutes);
router.use('/books', bookRoutes);
router.use('/members', memberRoutes);
router.use('/loans', loanRoutes);

module.exports = router;
