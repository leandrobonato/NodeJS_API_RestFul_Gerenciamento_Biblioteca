require('../config/env');
const { PrismaClient } = require('@prisma/client');

const logLevels = {
  development: ['warn', 'error'],
  test: [],
};

const prisma = new PrismaClient({
  log: logLevels[process.env.NODE_ENV] ?? ['error'],
});

module.exports = prisma;
