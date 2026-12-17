# Contract: additions to the setup check

`GET F/setup-check`, with the original key. The report of spec 004 keeps every field it has and gains one.

```json
{ "public_access": { "state": "off" } }
{ "public_access": { "state": "on" } }
{ "public_access": { "state": "misconfigured", "reason": "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY." } }
```

| Reason | When |
|--------|------|
| `MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY.` | equal keys |
| `MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters.` | too short |
| `MCP_PUBLIC_ACCESS_KEY contains a space or a character that can't be sent in a header.` | unusable characters |
| `MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.` | a public key is set and the original key is short (spec Q8) |

- If several apply, the first in this order is given.
- `misconfigured` makes the report's `ok` false and the status 503. `off` and `on` don't affect `ok`.
- New warning: `{ "id": "weak_access_key", "message": "MCP_ACCESS_KEY is shorter than 32 characters; use a longer random key." }`. It doesn't affect `ok`.
- Both are reported even when the model settings are incomplete: `public_access` and the `weak_access_key` warning.
- The report never contains either key or its length.
