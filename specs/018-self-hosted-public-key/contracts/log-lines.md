# Contract: log lines

One JSON object per line, on the function's normal log output. `time` is ISO 8601 in UTC.

| Event | Fields | When |
|-------|--------|------|
| `public_refused` | `time`, `status` (400, 401, 404, 405 or 413) | once per refused request at the public address or a look-alike |
| `public_thought_saved` | `time`, `thought_id` | at the moment the capture tool stores a thought, or may have stored it, before any reply is sent |
| `public_tool_call` | `time`, `tool`, `ok` | once per accepted `tools/call` request, when its reply is complete or has failed |

```json
{"event":"public_refused","time":"2026-12-17T05:00:00.000Z","status":401}
{"event":"public_thought_saved","time":"2026-12-17T05:00:01.000Z","thought_id":"6f0c0c5e-0000-4000-8000-000000000000"}
{"event":"public_tool_call","time":"2026-12-17T05:00:01.000Z","tool":"capture_thought","ok":true}
{"event":"public_tool_call","time":"2026-12-17T05:00:02.000Z","tool":"unknown","ok":false}
```

- `tool` is one of the six names, or `unknown`.
- `ok` is false when the tool reports an error, the arguments are invalid, the tool is unknown, or the reply is missing or can't be read.
- `public_thought_saved` is written when the thought is, or may be, in the brain, even if the call then fails or its reply is never read (spec Q5). A thought ID may name an existing thought whose metadata was refreshed (VP-007).
- Batches never reach this point: the public address refuses them (FR-026).
- No line holds a key, a path, a query, a header, an argument or a result.
- Requests that are not tool calls, such as `tools/list`, and anything at the original address write no line.
