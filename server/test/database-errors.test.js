import { afterEach, describe, it, mock } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb } from '../src/db/connect.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { Counter, Incident } from '../src/models/index.js';
import { assert, assertApiError } from './helpers/assert.js';
import { createMember } from './helpers/fixtures.js';
import { useTestDb } from './helpers/db.js';

const db = useTestDb();
const app = createApp({ nodeEnv: 'test' });
const API = '/api/v1/incidents';
const { MongoNetworkError, MongoServerSelectionError } = mongoose.mongo;

afterEach(() => mock.restoreAll());

/** Replaces a model method with one that rejects with `err`. */
const failWith = (model, method, err) =>
  mock.method(model, method, async () => {
    throw err;
  });

describe('database errors raised by queries', () => {
  it('maps a server-selection failure to 503 DATABASE_UNAVAILABLE', async () => {
    // The driver's constructor takes the topology description it gave up on.
    const err = new MongoServerSelectionError('Server selection timed out', { error: undefined });
    failWith(Incident, 'findOne', err);
    assertApiError(await request(app).get(`${API}/INC-0001`), 503, 'DATABASE_UNAVAILABLE');
  });

  it('maps a dropped connection during a write to 503', async () => {
    const actor = await createMember();
    failWith(Counter, 'next', new MongoNetworkError('connection reset'));
    const res = await request(app)
      .post(API)
      .set('X-User-Id', String(actor._id))
      .send({ title: 'Network blip', severity: 'Low' });
    assertApiError(res, 503, 'DATABASE_UNAVAILABLE');
    assert.equal(await Incident.countDocuments(), 0);
  });

  it('maps a duplicate-key error to 409 CONFLICT, naming the field but not the value', async () => {
    const actor = await createMember();
    const dup = Object.assign(new Error('E11000 duplicate key'), {
      code: 11000,
      keyValue: { key: 'INC-0001' },
    });
    failWith(Incident, 'create', dup);
    const res = await request(app)
      .post(API)
      .set('X-User-Id', String(actor._id))
      .send({ title: 'Duplicate key', severity: 'Low' });
    assertApiError(res, 409, 'CONFLICT');
    assert.deepEqual(res.body.error.details, { fields: ['key'] });
    assert.ok(!JSON.stringify(res.body).includes('INC-0001'));
  });

  it('maps a Mongoose CastError to 400 INVALID_ID', async () => {
    failWith(Incident, 'findOne', new mongoose.Error.CastError('ObjectId', 'zzz', '_id'));
    assertApiError(await request(app).get(`${API}/INC-0001`), 400, 'INVALID_ID');
  });

  it('maps a Mongoose ValidationError to 400 VALIDATION_ERROR with field errors', async () => {
    const actor = await createMember();
    const err = new mongoose.Error.ValidationError();
    err.addError('title', new mongoose.Error.ValidatorError({ message: 'Title is too long', path: 'title' }));
    failWith(Incident, 'create', err);
    const res = await request(app)
      .post(API)
      .set('X-User-Id', String(actor._id))
      .send({ title: 'Valid title', severity: 'Low' });
    assertApiError(res, 400, 'VALIDATION_ERROR');
    assert.deepEqual(res.body.error.details.fieldErrors, { title: ['Title is too long'] });
  });

  it('maps anything unexpected to a generic 500 without leaking details', async () => {
    failWith(Incident, 'findOne', new Error('secret internal detail'));
    const res = await request(app).get(`${API}/INC-0001`);
    assertApiError(res, 500, 'INTERNAL_ERROR');
    assert.equal(res.body.error.message, 'Something went wrong');
    assert.equal(res.body.error.stack, undefined);
  });
});

describe('database disconnected', () => {
  it('fails fast with 503 on every data route, reports degraded health, and recovers', async () => {
    const actor = await createMember();
    await mongoose.disconnect();

    const started = Date.now();
    const calls = [
      request(app).get(API),
      request(app).get(`${API}/INC-0001`),
      request(app).post(API).set('X-User-Id', String(actor._id)).send({ title: 'Down', severity: 'Low' }),
      request(app).get('/api/v1/team-members'),
      request(app).get('/api/v1/stats/dashboard'),
    ];
    for (const res of await Promise.all(calls)) {
      assertApiError(res, 503, 'DATABASE_UNAVAILABLE');
    }
    // Fail fast: no waiting on Mongoose's ~10 s command buffer.
    assert.ok(Date.now() - started < 2000, `took ${Date.now() - started} ms`);

    const health = await request(app).get('/api/v1/health');
    assert.equal(health.status, 503);
    assert.equal(health.body.data.db, 'disconnected');

    await connectDb(db.uri());
    assert.equal((await request(app).get('/api/v1/health')).status, 200);
    assert.equal((await request(app).get(API)).status, 200);
  });

  it('a query that bypasses requireDb still fails fast (bufferCommands off) and maps to 503', async () => {
    const bare = express();
    bare.get('/raw', async (_req, res) => res.json(await Incident.find()));
    bare.use(errorHandler('test'));

    await mongoose.disconnect();
    const started = Date.now();
    const res = await request(bare).get('/raw');
    assertApiError(res, 503, 'DATABASE_UNAVAILABLE');
    assert.ok(Date.now() - started < 2000, `took ${Date.now() - started} ms`);
    await connectDb(db.uri());
  });
});
