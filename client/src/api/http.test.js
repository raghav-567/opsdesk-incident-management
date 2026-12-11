import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_BASE, ApiError, buildQuery, http, setActorId } from './http.js';

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => {
  setActorId(null);
  vi.restoreAllMocks();
});

describe('buildQuery', () => {
  it('skips empty values and joins arrays', () => {
    expect(buildQuery({ q: '', status: ['Open', 'Resolved'], page: 2, x: undefined, y: [] })).toBe(
      '?status=Open%2CResolved&page=2',
    );
    expect(buildQuery({})).toBe('');
  });
});

describe('http (Axios)', () => {
  it('sends JSON and the acting user header, and returns the envelope', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(201, { data: { id: 1 } }));
    setActorId('abc');

    const out = await http('/incidents', { method: 'POST', body: { title: 'x' } });

    expect(out).toEqual({ data: { id: 1 } });
    const [request] = fetchMock.mock.calls[0];
    expect(request.url).toBe(`${API_BASE}/incidents`);
    expect(request.method).toBe('POST');
    expect(request.headers.get('X-User-Id')).toBe('abc');
    expect(request.headers.get('Content-Type')).toMatch(/^application\/json/);
    expect(await request.text()).toBe('{"title":"x"}');
  });

  it('encodes query params as comma lists and drops empty ones', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(200, { data: [] }));
    await http('/incidents', { query: { status: ['Open', 'Investigating'], q: '', page: 2 } });
    const [request] = fetchMock.mock.calls[0];
    expect(request.url).toBe(`${API_BASE}/incidents?status=Open%2CInvestigating&page=2`);
  });

  it('does not send X-User-Id when no one is acting', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(200, { data: [] }));
    await http('/team-members');
    expect(fetchMock.mock.calls[0][0].headers.has('X-User-Id')).toBe(false);
  });

  it('returns null for 204', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    expect(await http('/incidents/1', { method: 'DELETE' })).toBeNull();
  });

  it('throws ApiError with the server error envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(400, {
        error: { code: 'VALIDATION_ERROR', message: 'Bad', details: { fieldErrors: { title: ['x'] } } },
      }),
    );
    const err = await http('/incidents').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', message: 'Bad' });
    expect(err.details.fieldErrors.title).toEqual(['x']);
  });

  it('surfaces 503 DATABASE_UNAVAILABLE as an ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(503, { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' } }),
    );
    const err = await http('/incidents').catch((e) => e);
    expect(err).toMatchObject({ status: 503, code: 'DATABASE_UNAVAILABLE' });
  });

  it('falls back to HTTP_ERROR when the body is not the error envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html>Bad gateway</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }),
    );
    const err = await http('/incidents').catch((e) => e);
    expect(err).toMatchObject({ status: 502, code: 'HTTP_ERROR', message: 'Request failed (502)' });
  });

  it('maps a network failure to status 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await http('/health').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
