import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../gate.js';
test('order needs a yes in a later turn', () => {
  const s = g.newState();
  g.userTurn(s, 'yes'); g.recordPreview(s, { confirmation_id: 'a', needs_high_value_ack: false });
  assert.match(g.checkPlace(s, { confirmation_id: 'a' }), /Blocked/);
  g.userTurn(s, 'yes');
  assert.equal(g.checkPlace(s, { confirmation_id: 'a' }), null);
});
test('above 2000 needs a second yes', () => {
  const s = g.newState();
  g.userTurn(s, 'order'); g.recordPreview(s, { confirmation_id: 'b', needs_high_value_ack: true });
  g.userTurn(s, 'yes'); assert.match(g.checkPlace(s, { confirmation_id: 'b' }), /2000/);
  g.userTurn(s, 'yes'); assert.equal(g.checkPlace(s, { confirmation_id: 'b' }), null);
});
