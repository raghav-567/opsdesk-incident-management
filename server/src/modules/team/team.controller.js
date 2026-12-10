import * as teamService from './team.service.js';

export async function list(_req, res) {
  res.json({ data: await teamService.listActiveMembers() });
}

export async function create(req, res) {
  res.status(201).json({ data: await teamService.createMember(req.valid.body) });
}
