const bookService = require('../services/book.service');

const create = async (req, res) => {
  const book = await bookService.create(req.body);
  res.status(201).json(book);
};

const list = async (req, res) => {
  const result = await bookService.list(req.query);
  res.json(result);
};

const getById = async (req, res) => {
  const book = await bookService.getById(req.params.id);
  res.json(book);
};

const update = async (req, res) => {
  const book = await bookService.update(req.params.id, req.body);
  res.json(book);
};

const remove = async (req, res) => {
  await bookService.remove(req.params.id);
  res.status(204).send();
};

module.exports = { create, list, getById, update, remove };
