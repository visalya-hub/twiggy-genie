import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DB_PATH = ':memory:';
const c = await import('../core.js');
const noon = new Date('2026-12-22T12:00:00+05:30');
const t = c.createUser({ diet: 'veg', allergens: ['peanut'], city: 'Bengaluru' });
test('search respects diet and allergens', () => {
  const found = c.search(t, {}, noon);
  assert.ok(found.length);
  for (const x of found) { assert.equal(c.D.get(x.dish_id).veg_type, 'veg'); assert.ok(!x.allergens.includes('peanut')); }
});
test('unsafe dish is blocked', () => {
  const bad = [...c.D.values()].find(d => d.veg_type === 'nonveg' && c.R.get(d.restaurant_id).city === 'Bengaluru' && c.isOpen(c.R.get(d.restaurant_id), noon));
  assert.throws(() => c.addToCart(t, { dish_id: bad.id, quantity: 1 }, noon), /Blocked/);
});
test('confirmation is required, expires and is single use', () => {
  const id = c.search(t, {}, noon)[0].dish_id;
  c.addToCart(t, { dish_id: id, quantity: 1 }, noon);
  assert.throws(() => c.place(t, { confirmation_id: 'x' }, noon), /confirmation/);
  const p = c.preview(t, noon);
  assert.throws(() => c.place(t, p, new Date(+noon + 6 * 60000)), /confirmation/);
  assert.equal(c.place(t, p, noon).status, 'PLACED');
  assert.throws(() => c.place(t, p, noon), /confirmation/);
});
