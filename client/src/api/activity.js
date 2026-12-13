import { http } from './http.js';

export const listActivity = async (key, { signal } = {}) =>
  (await http(`/incidents/${encodeURIComponent(key)}/activity`, { signal })).data;
