// Code-level rule: no order without the user's "yes" to a preview shown in the previous turn.
const YES = /^\s*(yes|yes please|confirm|place it|place the order|haan|ha)[\s.!]*$/i;
export function newState() { return { turn: 0, message: '', preview: null }; }
export function userTurn(s, message) { s.turn++; s.message = message; }
export function recordPreview(s, out) {
  s.preview = { id: out.confirmation_id, turn: s.turn, high: out.needs_high_value_ack, asked: false };
}
export function checkPlace(s, args) {
  const p = s.preview;
  if (!p || p.turn >= s.turn || !YES.test(s.message) || args.confirmation_id !== p.id)
    return 'Blocked: show the order preview and wait for the user to reply "yes".';
  if (p.high && !p.asked) { p.asked = true; p.turn = s.turn;
    return 'Blocked: total is above ₹2000. Ask the user to reply "yes" once more.'; }
  args.high_value_ack = p.high; // set by code, never by the model
  return null;
}
