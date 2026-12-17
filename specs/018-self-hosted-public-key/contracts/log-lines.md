# Contract: log lines

One JSON object per line, on the function's normal log output. `time` is ISO 8601 in UTC.

| Event | Fields | When |
|-------|--------|------|
| `public_refused` | `time`, `status` (401, 404, 405 or 413) | once per refused request at the public address or a look-alike |
| `public_tool_call` | `time`, `tool`, `ok`, and `thought_id` when there is one | once per `tools/call` in an accepted request, including each call of a batch |

```json
{"event":"public_refused","time":"2026-12-17T05:00:00.000Z","status":401}
{"event":"public_tool_call","time":"2026-12-17T05:00:01.000Z","tool":"capture_thought","ok":true,"thought_id":"6f0c0c5e-0000-4000-8000-000000000000"}
{"event":"public_tool_call","time":"2026-12-17T05:00:02.000Z","tool":"unknown","ok":false}
```

- `tool` is one of the six names, or `unknown`.
- `ok` is false when the tool reports an error, the arguments are invalid, or the tool is unknown.
- `thought_id` is there when the thought is, or may be, in the brain, even if `ok` is false.
- No line holds a key, a path, a query, a header, an argument or a result.
- Requests that are not tool calls, such as `tools/list`, and anything at the original address write no line.
