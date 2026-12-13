import { http } from './http.js';

const path = (key) => `/incidents/${encodeURIComponent(key)}/comments`;

export const listComments = async (key, { signal } = {}) =>
  (await http(path(key), { signal })).data;

export const addComment = async (key, body) =>
  (await http(path(key), { method: 'POST', body: { body } })).data;
