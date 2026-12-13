import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assert, assertApiError } from './helpers/assert.js';
import { useTestDb } from './helpers/db.js';

useTestDb();

describe('serving the built client (production, single origin)', () => {
  let dist;
  let app;

  before(async () => {
    dist = await mkdtemp(join(tmpdir(), 'opsdesk-dist-'));
    await mkdir(join(dist, 'assets'));
    await writeFile(join(dist, 'index.html'), '<!doctype html><div id="root"></div>');
    await writeFile(join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
    await writeFile(join(dist, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    app = createApp({ nodeEnv: 'test', clientDist: dist });
  });

  after(() => rm(dist, { recursive: true, force: true }));

  it('serves index.html for the root and for client-side routes, uncached', async () => {
    for (const path of ['/', '/incidents/INC-0042', '/team']) {
      const res = await request(app).get(path);
      assert.equal(res.status, 200, path);
      assert.match(res.headers['content-type'], /text\/html/);
      assert.match(res.text, /id="root"/);
      assert.equal(res.headers['cache-control'], 'no-cache');
    }
  });

  it('serves hashed assets with a long immutable cache, other files normally', async () => {
    const asset = await request(app).get('/assets/index-abc123.js');
    assert.equal(asset.status, 200);
    assert.match(asset.headers['cache-control'], /max-age=31536000, immutable/);
    const icon = await request(app).get('/favicon.svg');
    assert.equal(icon.status, 200);
    assert.doesNotMatch(icon.headers['cache-control'], /immutable/);
  });

  it('leaves the API alone: unknown API routes and non-GET requests stay JSON 404s', async () => {
    assertApiError(await request(app).get('/api/v1/nope'), 404, 'NOT_FOUND');
    assertApiError(await request(app).get('/api'), 404, 'NOT_FOUND');
    assertApiError(await request(app).post('/somewhere'), 404, 'NOT_FOUND');
    assert.equal((await request(app).get('/api/v1/health')).status, 200);
  });

  it('is off unless clientDist is given', async () => {
    assertApiError(await request(createApp({ nodeEnv: 'test' })).get('/'), 404, 'NOT_FOUND');
  });
});
