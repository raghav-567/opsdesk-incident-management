import assert from 'node:assert/strict';

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);

/**
 * Asserts that `actual` contains everything in `expected` (a recursive subset match, like Jest's
 * toMatchObject). Arrays must match in length; objects may have extra keys. Node 20 has no
 * assert.partialDeepStrictEqual, hence this helper.
 */
export function assertMatch(actual, expected, path = 'value') {
  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), `${path}: expected an array, got ${JSON.stringify(actual)}`);
    assert.equal(actual.length, expected.length, `${path}: array length`);
    expected.forEach((item, i) => assertMatch(actual[i], item, `${path}[${i}]`));
    return;
  }
  if (isPlainObject(expected)) {
    assert.ok(isPlainObject(actual), `${path}: expected an object, got ${JSON.stringify(actual)}`);
    for (const [key, value] of Object.entries(expected)) {
      assertMatch(actual[key], value, `${path}.${key}`);
    }
    return;
  }
  assert.deepStrictEqual(actual, expected, `${path}`);
}

export const assertHas = (obj, key) => assert.ok(Object.hasOwn(obj, key), `expected property "${key}"`);
export const assertLacks = (obj, key) =>
  assert.ok(!Object.hasOwn(obj, key), `expected no property "${key}"`);

/** Asserts an API error envelope with the given status and code. */
export function assertApiError(res, status, code) {
  assert.equal(res.status, status, `status for ${res.req?.method} ${res.req?.path}`);
  assert.equal(res.body?.error?.code, code);
}

export { assert };
