const memberService = require('../services/member.service');

const create = async (req, res) => {
  const member = await memberService.create(req.body);
  res.status(201).json(member);
};

const list = async (req, res) => {
  const result = await memberService.list(req.query);
  res.json(result);
};

const getById = async (req, res) => {
  const member = await memberService.getById(req.params.id);
  res.json(member);
};

const update = async (req, res) => {
  const member = await memberService.update(req.params.id, req.body);
  res.json(member);
};

const remove = async (req, res) => {
  await memberService.remove(req.params.id);
  res.status(204).send();
};

module.exports = { create, list, getById, update, remove };
