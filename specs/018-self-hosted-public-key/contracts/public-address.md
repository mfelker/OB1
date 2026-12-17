# Contract: the two addresses

`F` is the function's URL. The limit is 262,144 bytes (256 KiB).

## Public address: `POST F/public`

| Request | Status | Headers | Body |
|---------|--------|---------|------|
| Right public key as `Authorization: Bearer`, body within the limit | as the MCP transport answers | no `Access-Control-*` | MCP reply |
| No key, a wrong or misconfigured key, another scheme, two `Authorization` values, a `key` in the URL, or any `x-brain-key` header | 401 | `WWW-Authenticate: Bearer`, `Content-Type: application/json` | `{"error":"Unauthorized: missing or invalid authentication."}` |
| Right key, any method but POST | 405 | `Allow: POST` | `{"error":"Method not allowed."}` |
| Right key, body above the limit | 413 | | `{"error":"Request body too large."}` |
| Right key, a look-alike path | 404 | | `{"error":"Not found."}` |
| Right key, a body that is a JSON array (a batch), empty or not | 400 | | `{"error":"Batch requests are not accepted."}` |

- The 401 is byte for byte the same in every case, for every method including `OPTIONS` and `HEAD` (which has no body).
- The 401 is decided without reading the body, and causes no database or model server call.
- `tools/list` returns exactly `search`, `fetch`, `search_thoughts`, `list_thoughts`, `thought_stats`, `capture_thought`, with the same schemas and annotations as the original address.
- An empty `key` in the URL (`?key=`) still counts as a key in the URL.
- No reply holds the address of a model server (`EMBEDDING_API_BASE`, `CHAT_API_BASE`); a tool error shows `[model server]` in its place (spec FR-027). The original address keeps the full message.
- The key is accepted only as `Authorization: Bearer`. The same key in `x-api-key`, `x-auth-token`, `Proxy-Authorization` or the body is not a credential, and the request gets 401.

## Original address: `F`

| Request | Status | Change from #533 |
|---------|--------|------------------|
| Right `x-brain-key` or `?key=` | as today | none |
| No key or a wrong key, on any path | 401, `WWW-Authenticate: Bearer`, today's CORS headers, the same JSON body as above | was 200 with a JSON-RPC error, except at the setup check |
| Right key, body above the limit | 413 with today's CORS headers | new |
| Right key, a batch | as today | none |
| The public key, in any form | 401 | new |
| `OPTIONS` | 200 `ok` with CORS headers | none |
