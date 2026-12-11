import { vi } from 'vitest';

export const MEMBERS = [
  { id: '65a1f0c2e4b0a1b2c3d4e501', name: 'Ava Patel', email: 'ava@opsdesk.dev', role: 'lead' },
  { id: '65a1f0c2e4b0a1b2c3d4e502', name: 'Ben Okafor', email: 'ben@opsdesk.dev', role: 'engineer' },
];

/**
 * Stubs fetch with a tiny router. `handlers` maps "METHOD /path" (path without /api/v1 and
 * query string) to a response body, or to `(req) => body | { status, body }`.
 * GET /team-members defaults to MEMBERS. Returns the spy; `calls` lists each request.
 */
export function mockApi(handlers = {}) {
  const all = { 'GET /team-members': { data: MEMBERS }, ...handlers };
  const calls = [];
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init = {}) => {
    // Axios's fetch adapter passes a Request; plain fetch calls pass a URL string and init.
    const request =
      input instanceof Request ? input : new Request(new URL(String(input), 'http://localhost'), init);
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = request.method;
    const text = await request.text();
    const rawHeaders = Object.fromEntries(request.headers);
    const req = {
      method,
      path,
      query: Object.fromEntries(url.searchParams),
      // Header lookups are case-insensitive, as on the server: headers['X-User-Id'] works.
      headers: new Proxy(rawHeaders, {
        get: (target, key) => (typeof key === 'string' ? target[key.toLowerCase()] : target[key]),
      }),
      body: text ? JSON.parse(text) : undefined,
    };
    calls.push(req);

    let handler = all[`${method} ${path}`];
    if (handler === undefined) {
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'No mock' } }), {
        status: 404,
      });
    }
    if (typeof handler === 'function') handler = await handler(req);
    const { status, body } =
      handler && 'status' in handler ? handler : { status: 200, body: handler };
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  spy.calls = calls;
  return spy;
}
