import { http } from './http.js';

export const getDashboardStats = async ({ signal } = {}) =>
  (await http('/stats/dashboard', { signal })).data;
