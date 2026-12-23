import express from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import * as c from './core.js';
import { mountGenie } from './genie.js';

const s = z.string(), n = z.number(), opt = x => x.optional(), list = z.array(s);
const item = z.object({ dish_id: s, name: s, quantity: n, price: n, line_total: n });
const cart = { items: z.array(item), total: n };
const dishes = { dishes: z.array(z.object({ dish_id: s, name: s, restaurant_id: s, restaurant: s, cuisine: s,
  price: n, spice_level: n, allergens: list, rating: n, eta_minutes: n })) };
const order = { order_id: s, status: s, total: n, items: z.array(item) };
const q = { cuisine: opt(s), max_price: opt(n), min_rating: opt(n), max_eta: opt(n), min_spice: opt(n), max_spice: opt(n), exclude_allergens: opt(list) };
const tools = [
  ['search_restaurants', 'Find dishes from open restaurants that are safe for this user', q, dishes, (t, a) => ({ dishes: c.search(t, a) })],
  ['get_menu', 'Safe dishes (top 15) for one restaurant', { restaurant_id: s }, dishes, (t, a) => ({ dishes: c.search(t, a) })],
  ['add_to_cart', 'Set a dish quantity (0 removes)', { dish_id: s, quantity: n, exclude_allergens: opt(list) }, cart, c.addToCart],
  ['view_cart', 'Show the cart', {}, cart, c.viewCart],
  ['preview_order', 'Preview the order. Show it and wait for the user to say yes', {}, { ...cart, confirmation_id: s, over_budget: z.boolean(), needs_high_value_ack: z.boolean() }, t => c.preview(t)],
  ['place_order', 'Place only after the user confirms', { confirmation_id: s, high_value_ack: opt(z.boolean()) }, order, c.place],
  ['track_order', 'Order status', { order_id: s }, order, c.track],
  ['cancel_order', 'Cancel an order', { order_id: s }, order, c.cancel],
];

const app = express();
app.use(express.json(), express.static('public'));
for (const [path, fn] of [['/api/signup', c.signup], ['/api/login', c.login]])
  app.post(path, (req, res) => {
    try { res.json({ token: fn(req.body) }); }
    catch (e) { res.status(400).json({ error: e.message }); }
  });
app.post('/api/eval/token', (req, res) => {
  try { res.json({ token: c.createUser(req.body) }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.all('/mcp', async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  try { c.auth(token); } catch { return res.status(401).json({ error: 'Unauthorized' }); }
  if (req.method !== 'POST') return res.status(405).end();
  const server = new McpServer({ name: 'twiggy', version: '0.1.0' });
  for (const [name, description, inputSchema, outputSchema, run] of tools)
    server.registerTool(name, { description, inputSchema, outputSchema }, async args => {
      try { const out = run(token, args);
        return { structuredContent: out, content: [{ type: 'text', text: JSON.stringify(out) }] }; }
      catch (e) { return { isError: true, content: [{ type: 'text', text: e.message }] }; }
    });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.post('/api/logout', (req, res) => {
  try { c.logout(req.body.token); res.json({ ok: true }); }
  catch (e) { res.status(401).json({ error: e.message }); }
});
const PORT = process.env.PORT || 3000;
mountGenie(app, `http://127.0.0.1:${PORT}`);
app.listen(PORT, () => console.log(`Twiggy on http://localhost:${PORT}`));
