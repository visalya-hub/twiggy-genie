# Twiggy Genie
Food ordering over MCP, plus a web agent that uses the same tools.

## Run
Node 22.13+. Put `GEMINI_API_KEY=...` in `.env`, then `npm install`, `npm test`, `npm start`. Open http://localhost:3000.

## Use the MCP server
Endpoint `/mcp`, header `Authorization: Bearer <token>`. Get a test token:

    curl -X POST localhost:3000/api/eval/token -H 'content-type: application/json' -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'

## Evals (automatic, approximate scoring), 2026-12-23
30 of 40 intents: 30/30 passed, 0 constraint violations, 3.4 tool calls, 4.7 s latency (excluding rate-limit waits), 8473 input / 202 output tokens on average. Cost not calculated.
Scoring is lenient: it does not check delivery time, spice level or quantity, and refusal cases are only checked for unsafe carts and unconfirmed orders. These numbers were measured before login was added.
Run with `npm run eval` while restaurants are open (IST).

## Limits
Carts and previews are in memory. Delivery time assumes 20 km/h from the city's average restaurant location (the address is stored, not geocoded). On a host without a persistent disk, accounts and orders reset on redeploy.
