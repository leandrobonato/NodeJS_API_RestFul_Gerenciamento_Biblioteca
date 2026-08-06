const authorService = require('../services/author.service');

const create = async (req, res) => {
  const author = await authorService.create(req.body);
  res.status(201).json(author);
};

const list = async (req, res) => {
  const result = await authorService.list(req.query);
  res.json(result);
};

const getById = async (req, res) => {
  const author = await authorService.getById(req.params.id);
  res.json(author);
};

const update = async (req, res) => {
  const author = await authorService.update(req.params.id, req.body);
  res.json(author);
};

const remove = async (req, res) => {
  await authorService.remove(req.params.id);
  res.status(204).send();
};

module.exports = { create, list, getById, update, remove };
