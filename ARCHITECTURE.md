# Architecture
One Node process: browser -> Genie (`genie.js`, Gemini) -> MCP (`server.js`, Streamable HTTP) -> commerce rules (`core.js`) -> SQLite (`db.js`).

- **Guardrails live in `core.js`**, so every MCP client gets the same diet, allergen, city and opening-hour checks.
- **Confirmation id** is tied to a hash of the cart, expires in 5 minutes and is single use. A prompt cannot forge or skip it.
- **User "yes"**: an id alone does not prove consent, so `gate.js` makes Genie wait for a "yes" in a later turn (twice above ₹2000). External MCP clients are responsible for their own user approval.
- **Ask or act**: the model decides, guided by the prompt; ordering is gated in code.
- **Injection**: restaurant descriptions are never returned by any tool.
- **Order status** is computed from the order time, one step per minute.

## A failure and the change
With all restaurants closed, search returned nothing and Genie suggested raising the price limit. The prompt now says restaurants may be closed. This has not been re-tested during closed hours.
