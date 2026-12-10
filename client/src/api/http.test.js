import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, buildQuery, http, setActorId } from './http.js';

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => setActorId(null));

describe('buildQuery', () => {
  it('skips empty values and joins arrays', () => {
    expect(buildQuery({ q: '', status: ['Open', 'Resolved'], page: 2, x: undefined, y: [] })).toBe(
      '?status=Open%2CResolved&page=2',
    );
    expect(buildQuery({})).toBe('');
  });
});

describe('http', () => {
  it('sends JSON and the acting user header, and returns the envelope', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(201, { data: { id: 1 } }));
    setActorId('abc');

    const out = await http('/incidents', { method: 'POST', body: { title: 'x' } });

    expect(out).toEqual({ data: { id: 1 } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/incidents');
    expect(init.method).toBe('POST');
    expect(init.headers['X-User-Id']).toBe('abc');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"title":"x"}');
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

  it('maps a network failure to status 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await http('/health').catch((e) => e);
    expect(err).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
