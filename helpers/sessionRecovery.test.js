const assert = require('node:assert/strict');
const test = require('node:test');
const { discardRejectedSession } = require('../src/services/sessionRecovery.ts');

function session(token) {
  const data = new Map([['token', token]]);
  return { getItem: key => data.get(key), removeItem: key => data.delete(key) };
}

test('parallel rejected requests trigger recovery only once', () => {
  const storage = session('old');
  const reject = () => discardRejectedSession(storage, 'token', 'old', 'old');
  assert.deepEqual([reject(), reject(), reject()], [true, false, false]);
  assert.equal(storage.getItem('token'), undefined);
});

test('anonymous requests and late responses cannot clear a newer login', () => {
  const storage = session('new');
  assert.equal(discardRejectedSession(storage, 'token', undefined, 'new'), false);
  assert.equal(discardRejectedSession(storage, 'token', 'old', 'new'), false);
  assert.equal(discardRejectedSession(storage, 'token', 'old', 'old'), false);
  assert.equal(storage.getItem('token'), 'new');
});
