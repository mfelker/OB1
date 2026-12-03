# Contract: calls the harness makes

These are the only network calls. Tests replace each one with a fake that records the request, so the exact request shapes below are what the offline tests assert.

## MCP (brain's remote URL)

`POST {OB1_MCP_URL}` with headers `content-type: application/json`, `accept: application/json, text/event-stream`, `x-brain-key: {OB1_MCP_KEY}`. Each request is a single JSON-RPC 2.0 call. The reply is plain JSON or SSE `data:` lines.

| Call | Params | Count |
|------|--------|-------|
| `tools/list` | `{}` | 1 (preflight) |
| `tools/call` | `{"name":"capture_thought","arguments":{"content": <corpus text, verbatim>}}` | 19, in corpus order |
| `tools/call` | `{"name":"search","arguments":{"query": <question, verbatim>}}` | 10, in questions order; no other argument |

A `search` reply is ok when it has no JSON-RPC error, no `isError`, and text that parses to an object with a `results` list. Every other reply is an error case (R3).

## Supabase REST (`{SUPABASE_URL}/rest/v1/thoughts`)

Headers: `apikey: {key}`, plus `authorization: Bearer {key}` only when the key has JWT form (R4).

| Purpose | Request | Expect |
|---------|---------|--------|
| count | `HEAD ?select=id`, `prefer: count=exact` | `content-range: */N` |
| export | `GET ?select=id,content` | JSON array |
| embedding dims | `GET ?select=embedding&limit=1` | one row; the vector's length |
| cleanup | `DELETE ?id=in.(u1,…,u19)` | 2xx, then count 0 |
| wipe | `DELETE ?id=not.is.null` | 2xx, then count 0 |

No DELETE is ever sent without a filter.

## OpenRouter

Preflight: `GET https://openrouter.ai/api/v1/key` with the same `authorization` header; 200 passes, and nothing from the body is recorded (R11).

`POST https://openrouter.ai/api/v1/chat/completions` with `authorization: Bearer {OPENROUTER_API_KEY}`. The body is `{"model", "messages":[{"role":"system","content":<ob1-consumer-v1 text>},{"role":"user","content":<json {question,evidence}>}], …consumer settings}`. From the reply the harness reads only `choices[0].message.content`, `model`, `provider` and `usage`, or `error.message` (R5, FR-025).

## Child processes

- `python -I -B verify_mapping.py <run>/stored-rows.json` (FR-005)
- `python -I -B score.py --observations <run>/observations.json` (stdout goes to `report.json`)

Both use the interpreter running the harness.
