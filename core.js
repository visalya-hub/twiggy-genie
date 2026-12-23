import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { db } from './db.js';
import { readFileSync } from 'node:fs';
const load = f => JSON.parse(readFileSync(new URL(`./data/${f}.json`, import.meta.url)));
export const R = new Map(load('restaurants').map(r => [r.id, r]));
export const D = new Map(load('dishes').map(d => [d.id, d]));
const sessions = new Map(); // carts and previews are per token, in memory
const sha = x => createHash('sha256').update(x).digest('hex');
const fail = m => { throw new Error(m); };
const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'];

function makeProfile({ diet, allergens = [], city, budget = 500, address = '', lat, lng }) {
  if (!DIETS.includes(diet)) fail('Invalid diet');
  const local = [...R.values()].filter(r => r.city === city);
  if (!local.length) fail('Unknown city');
  const avg = k => local.reduce((s, r) => s + r[k], 0) / local.length;
  return { diet, city, address, budget, allergens: allergens.map(a => a.toLowerCase()), lat: lat ?? avg('lat'), lng: lng ?? avg('lng') };
}
function issue(userId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO tokens VALUES (?,?)').run(sha(token), userId);
  return token;
}
function insert(email, password, profile) {
  const id = randomUUID();
  db.prepare('INSERT INTO users VALUES (?,?,?,?)').run(id, email, password, JSON.stringify(profile));
  return issue(id);
}
export const createUser = body => insert(null, null, makeProfile(body));
export function signup({ email, password, ...body }) {
  email = String(email ?? '').trim().toLowerCase();
  if (!email.includes('@') || String(password ?? '').length < 8) fail('Enter an email and a password of 8+ characters');
  if (!String(body.address ?? '').trim()) fail('Address is required');
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) fail('Email already registered');
  const salt = randomBytes(16).toString('hex');
  return insert(email, `${salt}:${scryptSync(password, salt, 32).toString('hex')}`, makeProfile(body));
}
export function login({ email, password }) {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(email ?? '').trim().toLowerCase());
  const [salt, key] = u?.password?.split(':') ?? [];
  if (!key || !timingSafeEqual(Buffer.from(key, 'hex'), scryptSync(String(password ?? ''), salt, 32))) fail('Wrong email or password');
  return issue(u.id);
}
export function logout(token) {
  auth(token);
  sessions.delete(token);
  db.prepare('DELETE FROM tokens WHERE hash=?').run(sha(token));
}
export function auth(token) {
  if (sessions.has(token)) return sessions.get(token);
  const u = token && db.prepare('SELECT u.id, u.profile FROM tokens t JOIN users u ON u.id=t.user_id WHERE t.hash=?').get(sha(token));
  if (!u) fail('Unauthorized');
  const s = { ...JSON.parse(u.profile), id: u.id, cart: [], preview: null };
  sessions.set(token, s);
  return s;
}

export function isOpen(r, now = new Date()) {
  const t = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).slice(0, 5);
  const [a, b] = r.open_hours.split('-');
  return r.is_open && (a <= b ? t >= a && t < b : t >= a || t < b);
}
export function eta(u, r, d) {
  const km = 111 * Math.hypot(r.lat - u.lat, (r.lng - u.lng) * Math.cos(u.lat * Math.PI / 180));
  return Math.ceil(d.prep_minutes + km * 3); // assumes 20 km/h
}
export function allowed(u, d, extra = []) {
  const diet = { veg: d.veg_type === 'veg', jain: d.veg_type === 'veg' && d.jain_friendly,
    eggetarian: d.veg_type !== 'nonveg', nonveg: true }[u.diet];
  const bad = [...u.allergens, ...extra.map(a => a.toLowerCase())];
  return diet && !d.allergens.some(a => bad.includes(a));
}
// Restaurant descriptions are never returned, so injected text cannot reach the model.
const view = (u, d) => { const r = R.get(d.restaurant_id);
  return { dish_id: d.id, name: d.name, restaurant_id: r.id, restaurant: r.name, cuisine: r.cuisine,
    price: d.price, spice_level: d.spice_level, allergens: d.allergens, rating: d.rating, eta_minutes: eta(u, r, d) }; };

export function search(t, q = {}, now) {
  const u = auth(t);
  return [...D.values()].filter(d => { const r = R.get(d.restaurant_id);
    return r.city === u.city && isOpen(r, now) && allowed(u, d, q.exclude_allergens)
      && (!q.cuisine || r.cuisine.toLowerCase() === q.cuisine.toLowerCase())
      && (!q.restaurant_id || r.id === q.restaurant_id)
      && d.price <= (q.max_price ?? Infinity) && d.rating >= (q.min_rating ?? 0)
      && d.spice_level >= (q.min_spice ?? 1) && d.spice_level <= (q.max_spice ?? 5)
      && eta(u, r, d) <= (q.max_eta ?? Infinity); })
    .sort((a, b) => b.rating - a.rating).slice(0, 15).map(d => view(u, d));
}

export function addToCart(t, { dish_id, quantity, exclude_allergens = [] }, now) {
  const u = auth(t), d = D.get(dish_id) ?? fail('Unknown dish');
  const r = R.get(d.restaurant_id);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) fail('Quantity must be 0-20');
  if (quantity && r.city !== u.city) fail('Restaurant is not in your city');
  if (quantity && !isOpen(r, now)) fail('Restaurant is closed');
  if (quantity && !allowed(u, d, exclude_allergens)) fail('Blocked by your diet or allergens');
  if (quantity && u.cart.some(i => D.get(i.dish_id).restaurant_id !== r.id)) fail('Cart has another restaurant; remove it first');
  u.cart = u.cart.filter(i => i.dish_id !== dish_id);
  if (quantity) u.cart.push({ dish_id, quantity });
  u.preview = null;
  return viewCart(t);
}
export function viewCart(t) {
  const items = auth(t).cart.map(i => { const d = D.get(i.dish_id);
    return { ...i, name: d.name, price: d.price, line_total: d.price * i.quantity }; });
  return { items, total: items.reduce((s, i) => s + i.line_total, 0) };
}
const hash = c => sha(JSON.stringify(c));
export function preview(t, now = new Date()) {
  const u = auth(t), cart = viewCart(t);
  if (!cart.items.length) fail('Cart is empty');
  u.preview = { id: randomUUID(), hash: hash(cart), expires: +now + 5 * 60000 };
  return { ...cart, confirmation_id: u.preview.id, over_budget: cart.total > u.budget,
    needs_high_value_ack: cart.total > 2000 };
}
export function place(t, { confirmation_id, high_value_ack }, now = new Date()) {
  const u = auth(t), p = u.preview, cart = viewCart(t);
  if (!p || p.id !== confirmation_id || +now > p.expires || p.hash !== hash(cart)) fail('Invalid or expired confirmation; preview again');
  if (cart.total > 2000 && high_value_ack !== true) fail('Over ₹2000: ask the user again');
  if (!isOpen(R.get(D.get(cart.items[0].dish_id).restaurant_id), now)) fail('Restaurant is closed');
  const id = randomUUID();
  db.prepare('INSERT INTO orders(id,user_id,cart,at) VALUES (?,?,?,?)').run(id, u.id, JSON.stringify(cart), +now);
  u.cart = []; u.preview = null;
  return track(t, { order_id: id }, now);
}
const STATES = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const own = (t, id) => { const o = db.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').get(id, auth(t).id);
  return o ? { ...o, cart: JSON.parse(o.cart) } : fail('Order not found'); };
export function track(t, { order_id }, now = new Date()) {
  const o = own(t, order_id); // simulator: one step per minute
  const status = o.cancelled ? 'CANCELLED' : STATES[Math.min(4, Math.floor((now - o.at) / 60000))];
  return { order_id, status, total: o.cart.total, items: o.cart.items };
}
export function cancel(t, { order_id }, now = new Date()) {
  if (!['PLACED', 'ACCEPTED'].includes(track(t, { order_id }, now).status)) fail('Too late to cancel');
  own(t, order_id);
  db.prepare('UPDATE orders SET cancelled=1 WHERE id=?').run(order_id);
  return track(t, { order_id }, now);
}
