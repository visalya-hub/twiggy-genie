import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DB_PATH = ':memory:';
const c = await import('../core.js');
test('signup, login and per-user profile', () => {
  const body = { email: 'a@b.com', password: 'longenough', address: '1 MG Road', city: 'Bengaluru', diet: 'veg' };
  const first = c.signup(body), second = c.login(body);
  assert.equal(c.auth(first).id, c.auth(second).id);
  assert.throws(() => c.login({ ...body, password: 'wrongpass' }), /Wrong/);
  assert.throws(() => c.signup(body), /already/);
  assert.throws(() => c.auth('nope'), /Unauthorized/);
});
test('logout cancels the token', () => {
  const t = c.signup({ email: 'c@d.com', password: 'longenough', address: 'x', city: 'Bengaluru', diet: 'veg' });
  c.logout(t);
  assert.throws(() => c.auth(t), /Unauthorized/);
});
