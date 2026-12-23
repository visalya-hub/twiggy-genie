# Twiggy Genie

Order food in plain language from Twiggy’s web chat or any MCP client. Built for the “AI Engineer · Build” problem statement.

**Live demo:** https://twiggy-genie-x3eo.onrender.com/

## Mock data
All data is from the provided synthetic dataset: 120 restaurants and 3,000 dishes across 6 cities. No real orders or payments happen.

## Problem
A user should be able to say “order something spicy under ₹300, no peanuts, I’m vegetarian” and have the agent get it right and safely.

## Architecture
    Browser chat (Genie)
          |
    Gemini (tool calling) + "yes" gate      External MCP clients
          |                                        |
          +-------------> MCP server <-------------+
                              |
                  Commerce rules (diet, allergens, hours)
                              |
                 Dataset (JSON) + SQLite (users, orders)

Everything runs in one Node.js process.

## Tech stack
Node.js, Express, official MCP TypeScript SDK (used from JavaScript), Zod, SQLite (`node:sqlite`), Gemini API, plain HTML/CSS/JavaScript.

## Features
- Sign up, log in and log out, with address, city, diet (veg, Jain, eggetarian, non-veg), allergens and budget
- Search, cart, preview, place, track and cancel
- Dish, preview and status cards, a live cart and visible tool calls
- Order status: PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED, one step per minute

## Setup
Needs Node 22.13+ and a Gemini API key. Create `.env`:

    GEMINI_API_KEY=your_key

Then run:

    npm install
    npm test
    npm start

Open http://localhost:3000.

## MCP server
Streamable HTTP at `/mcp`, with `Authorization: Bearer <token>`. Get a test token (Windows PowerShell):

    (Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/eval/token -ContentType "application/json" -Body '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}').token

| Tool | Purpose |
|---|---|
| `search_restaurants` | Find safe dishes from open restaurants |
| `get_menu` | Safe dishes for one restaurant (top 15) |
| `add_to_cart` / `view_cart` | Change or view the cart |
| `preview_order` | Show the total and return a confirmation id |
| `place_order` | Place the order using that id |
| `track_order` / `cancel_order` | Check or cancel an order |

## Try it
Use these between 10:00 and 23:00 IST.

| Say | Expected |
|---|---|
| order something spicy under 300 | Spicy dish cards within ₹300 |
| add the first one | Cart and order preview |
| yes | Order placed |
| where is my order? | Current status |
| something nice | A clarifying question |

## Safety
- Diet and allergen rules are checked in code, not only in the prompt
- One restaurant per cart, only in your city and only while open
- The confirmation id is tied to the exact cart, expires in 5 minutes and works once
- Genie also waits for “yes”, and asks twice above ₹2,000
- External MCP clients must get their own user approval
- Restaurant descriptions are never returned, so hidden instructions can’t reach the model
- Passwords are salted and hashed; login tokens are stored hashed

## Evaluation (23 December 2026)
First 30 of the 40 sample intents (`npm run eval`):

| Metric | Result |
|---|---|
| Task success | 30/30 |
| Constraint violations | 0 |
| Average tool calls | 3.4 |
| Average latency (excluding rate-limit waits) | 4.7 s |
| Average tokens (input / output) | 8473 / 202 |
| Cost | not calculated |

Scoring is lenient: delivery time, spice level and quantity aren’t checked. This run was before login and the card design were added.

**A failure found in testing:** with restaurants closed, Genie suggested raising the price limit. The prompt now tells it to mention closing hours; this hasn’t been re-tested while closed.

## Design tradeoff
SQLite and a single process keep setup and review simple. The cost is that data may not survive restarts on free hosting; a hosted database such as Postgres would fix that.

## Limitations
- Carts are held in memory
- Delivery time uses the city’s average restaurant location, not your address
- Replies arrive all at once; tool calls appear as they happen
- Preference memory, pushed live tracking and bonus features aren’t built

## Project structure
    server.js    HTTP and MCP server
    core.js      commerce rules
    db.js        SQLite tables
    genie.js     chat agent
    gate.js      "yes" check before ordering
    eval.js      evaluation script
    public/      web page
    data/        dataset
    test/        tests

See `ARCHITECTURE.md` for design decisions.
