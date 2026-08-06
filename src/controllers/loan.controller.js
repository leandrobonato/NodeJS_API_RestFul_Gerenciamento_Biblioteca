const loanService = require('../services/loan.service');

const create = async (req, res) => {
  const loan = await loanService.create(req.body);
  res.status(201).json(loan);
};

const list = async (req, res) => {
  const result = await loanService.list(req.query);
  res.json(result);
};

const getById = async (req, res) => {
  const loan = await loanService.getById(req.params.id);
  res.json(loan);
};

const returnLoan = async (req, res) => {
  const loan = await loanService.returnLoan(req.params.id);
  res.json(loan);
};

module.exports = { create, list, getById, returnLoan };
