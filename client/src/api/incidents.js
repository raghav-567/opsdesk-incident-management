import { http } from './http.js';

const path = (key) => `/incidents/${encodeURIComponent(key)}`;

/** Returns `{ data: Incident[], meta: { page, limit, total, totalPages } }`. */
export const listIncidents = (params, { signal } = {}) =>
  http('/incidents', { query: params, signal });

export const getIncident = async (key, { signal } = {}) => (await http(path(key), { signal })).data;

export const createIncident = async (body) =>
  (await http('/incidents', { method: 'POST', body })).data;

export const updateIncident = async (key, body) =>
  (await http(path(key), { method: 'PATCH', body })).data;

export const deleteIncident = (key) => http(path(key), { method: 'DELETE' });
