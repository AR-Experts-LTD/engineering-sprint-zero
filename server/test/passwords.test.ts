import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, matchesPassword } from '../src/passwords.js';

test('password hashes use distinct salts and verify the submitted password', async () => {
  const password = 'fixture for a local test';
  const [first, second] = await Promise.all([hashPassword(password), hashPassword(password)]);
  assert.notEqual(first, second);
  assert.equal(await matchesPassword(password, first), true);
  assert.equal(await matchesPassword('other input', first), false);
});
