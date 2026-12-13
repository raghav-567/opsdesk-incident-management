import * as teamService from './team.service.js';

export async function list(req, res) {
  res.json({ data: await teamService.listMembers(req.valid.query) });
}

export async function create(req, res) {
  res.status(201).json({ data: await teamService.createMember(req.valid.body) });
}

export async function update(req, res) {
  res.json({ data: await teamService.updateMember(req.valid.params.id, req.valid.body) });
}
