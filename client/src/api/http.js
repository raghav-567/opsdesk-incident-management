import axios from 'axios';

/**
 * Absolute base URL on the page's own origin. Relative in effect (Vite proxies /api in dev; the
 * built app is served beside the API), but absolute so the fetch adapter can build a Request in
 * any environment, including tests.
 */
export const API_BASE = `${globalThis.location?.origin ?? 'http://localhost'}/api/v1`;

/** Error thrown for any failed request; mirrors the server's `{ error: { code, message } }`. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let actorId = null;

/** Sets the team member sent as `X-User-Id` on every request (the "Acting as" user). */
export function setActorId(id) {
  actorId = id || null;
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(','));
    } else {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/** Converts an Axios failure into an ApiError carrying the server's error envelope. */
export function toApiError(err) {
  if (err instanceof ApiError || axios.isCancel(err)) return err;
  const res = err?.response;
  if (!res) return new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the OpsDesk server');
  const e = res.data?.error;
  return new ApiError(
    res.status,
    e?.code ?? 'HTTP_ERROR',
    e?.message ?? `Request failed (${res.status})`,
    e?.details,
  );
}

/** The single Axios instance every API module goes through. */
export const apiClient = axios.create({
  baseURL: API_BASE,
  // The fetch adapter keeps AbortSignal support and lets tests stub global fetch.
  adapter: 'fetch',
  headers: { Accept: 'application/json' },
  // Same encoding as before: arrays as comma lists, empty values dropped.
  paramsSerializer: { serialize: (params) => buildQuery(params).slice(1) },
});

apiClient.interceptors.request.use((config) => {
  if (actorId) config.headers.set('X-User-Id', actorId);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (err) => Promise.reject(toApiError(err)),
);

/**
 * Calls the OpsDesk API and returns the parsed envelope `{ data, meta? }` (or null for 204).
 * Throws ApiError for HTTP errors and for network failures (status 0); aborts are rethrown as-is.
 */
export async function http(path, { method = 'GET', body, query, signal } = {}) {
  const res = await apiClient.request({ url: path, method, data: body, params: query, signal });
  if (res.status === 204) return null;
  return res.data === '' ? null : res.data;
}
