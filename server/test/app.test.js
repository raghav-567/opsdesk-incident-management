import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { assert, assertMatch } from './helpers/assert.js';
import { useTestDb } from './helpers/db.js';

useTestDb();
const app = createApp({ nodeEnv: 'test' });

describe('app skeleton', () => {
  it('GET /api/v1/health reports ok and a connected DB', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assertMatch(res.body.data, { status: 'ok', db: 'connected' });
  });

  it('sets security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('returns the error envelope for an unknown route', async () => {
    const res = await request(app).get('/api/v1/nope');
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, {
      error: { code: 'NOT_FOUND', message: 'Route GET /api/v1/nope not found' },
    });
  });

  it('returns 400 INVALID_JSON for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"bad"');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_JSON');
  });

  it('returns 413 for a body over 100kb', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .send({ blob: 'x'.repeat(110 * 1024) });
    assert.equal(res.status, 413);
    assert.equal(res.body.error.code, 'PAYLOAD_TOO_LARGE');
  });
});

describe('loadEnv', () => {
  it('applies defaults', () => {
    assert.deepEqual(loadEnv({ MONGODB_URI: 'mongodb://localhost:27017/x' }), {
      NODE_ENV: 'production',
      PORT: 4000,
      MONGODB_URI: 'mongodb://localhost:27017/x',
      CLIENT_ORIGIN: 'http://localhost:5173',
    });
  });

  it('fails fast with a readable message', () => {
    assert.throws(() => loadEnv({ PORT: 'abc' }), /MONGODB_URI is required/);
  });
});
