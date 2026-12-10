import * as incidentService from './incident.service.js';

export async function list(req, res) {
  const { items, meta } = await incidentService.listIncidents(req.valid.query);
  res.json({ data: items, meta });
}

export async function create(req, res) {
  const incident = await incidentService.createIncident(req.valid.body, req.actor);
  res.status(201).json({ data: incident });
}

export async function get(req, res) {
  res.json({ data: await incidentService.getIncident(req.valid.params.id) });
}

export async function update(req, res) {
  const incident = await incidentService.updateIncident(
    req.valid.params.id,
    req.valid.body,
    req.actor,
  );
  res.json({ data: incident });
}

export async function remove(req, res) {
  await incidentService.deleteIncident(req.valid.params.id, req.actor);
  res.status(204).end();
}
