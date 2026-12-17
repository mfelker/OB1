---
feature: 018-self-hosted-public-key
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 13
planned_at: 508714fc
updated_at: 508714fc # + security review (Q5–Q8), not yet committed
suite_baseline: green
---

# Test List: Public access key for the self-hosted MCP server

Code tree: `/Users/mfelker/Projects/ob1/.worktrees/contrib-self-hosted-public-key`, folder `integrations/self-hosted-llm-mcp` (`F`). Baseline at `0e2512e7`: 253 passed, 0 failed.

Ids continue the folder's existing series (spec 004 ended at U207 and A24), so a test name prefix is never shared by two tests in the folder.

## Trace ids used here

The spec's acceptance scenarios and edge cases have no ids of their own. This list uses:

- `US1.1`–`US1.3`, `US2.1`–`US2.6`, `US3.1`–`US3.4`: the numbered acceptance scenarios of each user story, in spec order (13 criteria).
- `EC-1`–`EC-10`: the spec's Edge Cases bullets, in order:
  1. `Authorization` scheme, empty value, extra spaces, case
  2. right Bearer plus a key in the URL or `x-brain-key`
  3. bad key and oversized body together: 401
  4. GET or DELETE at the public address: 401, or 405 with the key
  5. public key at the original address
  6. one trailing slash
  7. look-alike paths (FR-023)
  8. a gateway rewrites `/public/../` into the original address
  9. more than one `Authorization` value
  10. model server down during a public call
- `FR-001`–`FR-027`, `SC-001`–`SC-005` from spec.md; `R2`–`R8` from research.md; `Q5`–`Q8` from spec.md Clarifications (Session 2026-12-17, the security review of this list).

## Outer loop: acceptance behaviors

Entry point: `createApp(deps).fetch(request)`, the same function `index.ts` serves, with `FakeStore`, `FakeFetch` and a captured log. There is no separate acceptance runner (profile `acceptance: null`); these are ordinary Deno tests in `tests/public_acceptance_test.ts`, written first as `todo(...)` (T006).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| A25 | With a public key set, a client using only `Authorization: Bearer <public key>` at `F/public` lists the same six tools, with the same schemas and annotations, as the original address, and a capture and a search through it both succeed | US1.1, FR-001, FR-002, FR-007, SC-001 | example | DONE | `tests/public_acceptance_test.ts` "A25 …" |
| A26 | A thought captured through `F/public` is found by `search_thoughts` at the original address with the original key | US1.2, FR-018, SC-001 | example | DONE | `tests/public_acceptance_test.ts` "A26 …" |
| A27 | With only today's settings (no `MCP_PUBLIC_ACCESS_KEY`), a right `x-brain-key` and a right `?key=` work as before, the setup check answers, and every request to `F/public` gets 401 | US1.3, FR-019, SC-004 | example | DONE | `tests/public_acceptance_test.ts` "A27 …" |
| A28 | At `F/public`, no key, a wrong key and a key of another length each get 401 with `WWW-Authenticate: Bearer`, the request body is never read, and no store or model call happens | US2.1, FR-008, FR-009, SC-002 | example | DONE | `tests/public_acceptance_test.ts` "A28 …" |
| A29 | At `F/public`, the original key as Bearer, as `x-brain-key` and as `?key=` each get 401 | US2.2, FR-004 | example | DONE | `tests/public_acceptance_test.ts` "A29 …" |
| A30 | At `F/public`, the right public key sent as `?key=` or as `x-brain-key` gets 401 | US2.3, FR-004 | example | DONE | `tests/public_acceptance_test.ts` "A30 …" |
| A31 | At `F/public` with the right key, a body over 256 KiB gets 413 with a stated length and without one, and no more than the limit plus one chunk is read | US2.4, FR-012 | example | DONE | `tests/public_acceptance_test.ts` "A31 …" |
| A32 | `F/public/setup-check` gets 401 without the public key and 404 with it, and neither reply holds any configuration detail | US2.5, FR-014, FR-023 | example | DONE | `tests/public_acceptance_test.ts` "A32 …" |
| A33 | At the original address, a caller without the original key gets 401 with the body unread and no store or model call, and with the right key a body over the limit gets 413 | US2.6, FR-020, FR-021 | example | DONE | `tests/public_acceptance_test.ts` "A33 …" |
| A34 | After the public key is replaced between two requests, the old key gets 401, the new key works, and the original key is unaffected | US3.1, FR-003, FR-024, SC-003 | example | DONE | `tests/public_acceptance_test.ts` "A34 …" |
| A35 | With the public key unset, empty, or blank, every request to `F/public` gets 401 | US3.2, FR-003 | example | DONE | `tests/public_acceptance_test.ts` "A35 …" |
| A36 | With the public key equal to the original key, 31 characters long, or set while the original key is 31 characters, every request to `F/public` gets 401 (even one carrying that value), and the setup check at the original address answers 503 with the contract's reason and neither key | US3.3, FR-006, FR-017, Q8 | example | DONE | `tests/public_acceptance_test.ts` "A36 …" |
| A37 | After a public capture and a public search, the captured log equals exactly, with the fixed clock: one `public_thought_saved` line with the capture's ID, then one `public_tool_call` line each for the capture and the search, and nothing else | US3.4, FR-025, Q5 | example | DONE | `tests/public_acceptance_test.ts` "A37 …" |
| A38 | Across every request kind of contracts/public-address.md, with both keys set, neither key nor its first 8 characters appears in any reply status, header or body, or in any log line, and nothing is written to `console.*` during public requests except through `deps.log` | SC-005, R8 | example | DONE | `tests/public_acceptance_test.ts` "A38 …" |

## Inner loop: unit behaviors

### `lib/access.ts` (stream K)

`classifyPath` (data-model.md "Address kinds"). `<fn>` is any first segment.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U208 | `/<fn>/public` and `/<fn>/public/` are `public` | FR-001, FR-023, EC-6 | example | DONE | `tests/access_test.ts` "U208 …" |
| U209 | `/<fn>`, `/<fn>/`, `/<fn>/setup-check` and `/<fn>/other` are `original` | FR-023 | example | DONE | `tests/access_test.ts` "U209 …" |
| U210 | `/<fn>/PUBLIC` and `/<fn>/Public` are `lookalike` | FR-023, EC-7 | example | DONE | `tests/access_test.ts` "U210 …" |
| U211 | `/<fn>/%70ublic` and the double-encoded `/<fn>/%2570ublic` are `lookalike` (decoded until it stops changing) | FR-023, R2, EC-7 | example | DONE | `tests/access_test.ts` "U211 …" |
| U212 | `/<fn>/public//` and `/<fn>//public` are `lookalike` (two trailing slashes; an empty segment) | FR-023, R2, EC-6, EC-7 | example | DONE | `tests/access_test.ts` "U212 …" |
| U213 | `/<fn>/public/setup-check`, `/<fn>/public/x` and `/<fn>/x/public` are `lookalike` | FR-014, FR-023, EC-7 | example | DONE | `tests/access_test.ts` "U213 …" |
| U214 | `/<fn>/publicx`, `/<fn>/Publicity`, `/<fn>/public;a=b` and `/<fn>/public%20` are `lookalike` (a segment that starts with `public`); `/<fn>/xpublic`, `/<fn>/pub` and `/<fn>/other` are `original` (the other side of the rule) | FR-023, Q7 | example | DONE | `tests/access_test.ts` "U214 …" |
| U215 | A segment that can't be decoded (`/<fn>/%E0%A4%A`) is compared as it is and doesn't throw; `/<fn>/%ZZ` is `original` | FR-023, R2 | example | DONE | `tests/access_test.ts` "U215 …" |
| U216 | A function deployed as `public` fails closed: `/public` and `/public/setup-check` are `lookalike` | R2 (limit) | example | DONE | `tests/access_test.ts` "U216 …" |
| U308 | A segment still changing after 5 decoding rounds is `lookalike`, whatever it decodes to (a 6-times encoded `public` and a 6-times encoded `other`), and a 40 KB segment of `%25…` is classified after at most 5 rounds | FR-023, Q7 | example | DONE | `tests/access_test.ts` "U308 …" |
| U309 | A decoded `/` or `\` inside a segment is split on: `/<fn>/public%2Fsetup-check`, `/<fn>/x%2Fpublic` and `/<fn>/x%5Cpublic` are `lookalike` | FR-023, Q7 | example | DONE | `tests/access_test.ts` "U309 …" |

`keysMatch` (research R6).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U217 | Equal keys match | FR-011 | example | DONE | `tests/access_test.ts` "U217 …" |
| U218 | A different key of the same length, the key in another letter case, a prefix, a longer key and an empty given key don't match | FR-011 | example | DONE | `tests/access_test.ts` "U218 …" |
| U219 | An unset, empty or blank expected key never matches, even a given key that is the same empty or blank value | FR-003, FR-019 | example | DONE | `tests/access_test.ts` "U219 …" |
| U220 | Two keys whose SHA-256 digests share their first two bytes (a found pair, kept as a fixture) don't match, so a mutant that compares only the start of the digest dies | FR-011 | example | DONE | `tests/access_test.ts` "U220 …" |

`publicAccessState` (data-model.md "Public access state", contracts/setup-check.md).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U221 | Unset, empty and whitespace-only give `off` | FR-003 | example | DONE | `tests/access_test.ts` "U221 …" |
| U222 | A 32-character key gives `on` (the boundary), and so does a 64-character one | FR-006 | example | DONE | `tests/access_test.ts` "U222 …" |
| U223 | A 31-character key gives `misconfigured` with exactly `MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters.` | FR-006 | example | DONE | `tests/access_test.ts` "U223 …" |
| U224 | A key equal to `MCP_ACCESS_KEY` gives `misconfigured` with exactly `MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY.` | FR-006 | example | DONE | `tests/access_test.ts` "U224 …" |
| U225 | A 32+ character key containing a space, a tab, a control character, DEL or a non-ASCII character gives `misconfigured` with exactly the contract's "contains a space…" reason | FR-006 | example | DONE | `tests/access_test.ts` "U225 …" |
| U226 | A 32+ character key made of `!` and `~` (the edges of printable ASCII) gives `on` | FR-006 | example | DONE | `tests/access_test.ts` "U226 …" |
| U227 | When several reasons apply, the first in contract order is given: equal and short gives "same as"; short and spaced gives "shorter"; a short public key with a short original key gives the public key's reason | FR-006, contracts/setup-check.md | example | DONE | `tests/access_test.ts` "U227 …" |
| U310 | With a valid public key set, an original key of 31 characters gives `misconfigured` with exactly `MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.`, and one of 32 characters gives `on` | FR-006, Q8 | example | DONE | `tests/access_test.ts` "U310 …" |

`publicKeyAccepted` (FR-002, FR-004, research R4).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U228 | `Authorization: Bearer <public key>` is accepted when the state is `on` | FR-002 | example | DONE | `tests/access_test.ts` "U228 …" |
| U229 | The scheme is accepted in any case: `bearer`, `BEARER`, `bEaReR` | FR-002, EC-1 | example | DONE | `tests/access_test.ts` "U229 …" |
| U230 | More than one space between the scheme and the key is accepted | FR-002, R4, EC-1 | example | DONE | `tests/access_test.ts` "U230 …" |
| U231 | No `Authorization` header, an empty one, `Bearer` alone and `Bearer` followed only by spaces are refused | FR-002, FR-008, EC-1 | example | DONE | `tests/access_test.ts` "U231 …" |
| U232 | Another scheme (`Basic <key>`, `Token <key>`), the key with no scheme, and `Bearer <key> junk` are refused | FR-002, EC-1 | example | DONE | `tests/access_test.ts` "U232 …" |
| U233 | A wrong key, and the key one character short or one character long, are refused | FR-002, FR-008 | example | DONE | `tests/access_test.ts` "U233 …" |
| U234 | Two `Authorization` values, appended to one `Headers` (joined as `Bearer k, Bearer k`), both right, are refused | R4, EC-9 | example | DONE | `tests/access_test.ts` "U234 …" |
| U235 | The right Bearer with `?key=<anything>`, and with an empty `?key=`, is refused | FR-004, EC-2 | example | DONE | `tests/access_test.ts` "U235 …" |
| U236 | The right Bearer with an `x-brain-key` header (right, wrong or empty) is refused | FR-004, EC-2 | example | DONE | `tests/access_test.ts` "U236 …" |
| U237 | The original key as Bearer is refused | FR-004 | example | DONE | `tests/access_test.ts` "U237 …" |
| U238 | With the state `misconfigured` (same as the original key, 31 characters, a space inside, a short original key), a Bearer equal to the configured value is refused; the `off` cases can't carry the configured value and are covered by U231 and U286 (narrowed in T061) | FR-003, FR-006 | example | DONE | `tests/access_test.ts` "U238 …" |
| U320 | The right public key sent only in `x-api-key`, `x-auth-token`, `Proxy-Authorization` or the request body is refused | FR-002, contracts/public-address.md | example | DONE | `tests/access_test.ts` "U320 …" |

`originalKeyAccepted` (FR-005, FR-019).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U239 | A right `x-brain-key`, and a right `?key=` alone, are accepted | FR-019 | example | DONE | `tests/access_test.ts` "U239 …" |
| U318 | An 8-character original key still authenticates: the original address has no length floor (only a warning) | FR-019, FR-022, SC-004 | example | DONE | `tests/access_test.ts` "U318 …" |
| U240 | A non-empty header wins over the query (wrong header + right query is refused); an empty header falls through to the query | FR-019 | example | DONE | `tests/access_test.ts` "U240 …" |
| U241 | The public key as `x-brain-key`, as `?key=` and as Bearer is refused | FR-005, EC-5 | example | DONE | `tests/access_test.ts` "U241 …" |
| U242 | With `MCP_ACCESS_KEY` unset or blank, every given key is refused, including an empty one | FR-019 | example | DONE | `tests/access_test.ts` "U242 …" |
| U243 | The original key sent only as `Authorization: Bearer` is refused (the original address doesn't take Bearer) | Key Entities, FR-020 | example | DONE | `tests/access_test.ts` "U243 …" |

### `lib/body_limit.ts` (stream B)

`readBounded`, limit 262,144 bytes (research R3).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U244 | A body of exactly 262,144 bytes with no stated length is accepted and returned whole | FR-012 | example | DONE | `tests/body_limit_test.ts` "U244 …" |
| U245 | A body of 262,145 bytes with no stated length gets 413 | FR-012 | example | DONE | `tests/body_limit_test.ts` "U245 …" |
| U246 | A stated length of exactly 262,144, with that body, is accepted | FR-012 | example | DONE | `tests/body_limit_test.ts` "U246 …" |
| U247 | A stated length of 262,145 gets 413 before a single byte is pulled | FR-012, R3 | example | DONE | `tests/body_limit_test.ts` "U247 …" |
| U248 | A 1 MB body with no stated length, in 16 KiB chunks, gets 413 having pulled at most the limit plus one chunk, and the stream is cancelled | FR-012, R3 | example | DONE | `tests/body_limit_test.ts` "U248 …" |
| U249 | A false stated length (says 10, sends 300 KB) gets 413, with the same bound on bytes pulled | FR-012 | example | DONE | `tests/body_limit_test.ts` "U249 …" |
| U250 | The limit counts bytes, not characters: 131,073 two-byte characters (262,146 bytes) get 413 | FR-012 | example | DONE | `tests/body_limit_test.ts` "U250 …" |
| U251 | An empty body, and a request with no body, are accepted as `""` | FR-012 | example | DONE | `tests/body_limit_test.ts` "U251 …" |

### `lib/public_log.ts` (stream B)

Line shapes (contracts/log-lines.md).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U252 | `refusedLine` gives exactly `{"event":"public_refused","time":"<ISO UTC>","status":<n>}` for 400, 401, 404, 405 and 413 | FR-016, FR-026 | example | DONE | `tests/public_log_test.ts` "U252 …" |
| U253 | Every refused line has the same length, whatever the status | FR-016 | example | DONE | `tests/public_log_test.ts` "U253 …" |
| U254 | `toolCallLine` gives exactly `{"event":"public_tool_call","time":…,"tool":"capture_thought","ok":true}`, and the same with `ok:false`; no other field is ever added | FR-025 | example | DONE | `tests/public_log_test.ts` "U254 …" |
| U255 | `savedLine` gives exactly `{"event":"public_thought_saved","time":…,"thought_id":"…"}` | FR-025, Q5 | example | DONE | `tests/public_log_test.ts` "U255 …" |

`toolCallEvents` (research R7).

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U256 | One `tools/call` with a successful JSON reply gives one event, `ok: true`, with its tool name | FR-025 | example | DONE | `tests/public_log_test.ts` "U256 …" |
| U257 | The same call answered as an SSE stream gives the same event | FR-025, R7 | example | DONE | `tests/public_log_test.ts` "U257 …" |
| U258 | A reply with `isError: true` gives `ok: false` | FR-025 | example | DONE | `tests/public_log_test.ts` "U258 …" |
| U259 | A JSON-RPC error reply (bad arguments) gives `ok: false` | FR-025, R7 | example | DONE | `tests/public_log_test.ts` "U259 …" |
| U260 | A tool name that isn't one of the six, isn't a string, or is `constructor` or `__proto__`, becomes `"unknown"`, never the name the caller sent | FR-025 | example | DONE | `tests/public_log_test.ts` "U260 …" |
| U261 | A batch of two calls gives two events, matched to their replies by id | FR-025, R7 | example | DROPPED (batches refused at the public address, Q5, FR-026) | |
| U262 | `tools/list`, `initialize` and notifications give no event | contracts/log-lines.md | example | DONE | `tests/public_log_test.ts` "U262 …" |
| U263 | The saved thought ID is taken from the map by the call's request id | FR-025, R7 | example | DROPPED (the ID is logged when stored, Q5) | |
| U264 | A parseable `tools/call` request whose reply is missing, empty or unparseable gives one event with `ok: false`, and nothing throws; an unparseable request gives no events | FR-025, Q5 | example | DONE | `tests/public_log_test.ts` "U264 …" |

### `lib/tools.ts` (stream S)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U265 | `PUBLIC_TOOLS` is exactly the six names | FR-007 | example | DONE | `tests/tools_test.ts` "U265 …" |
| U266 | A server built with `{ tools: PUBLIC_TOOLS }` lists exactly those six, with schemas and annotations equal to a server built without options | FR-007 | example | DONE | `tests/tools_test.ts` "U266 …" |
| U267 | A server built with a subset lists only that subset, one built with `[]` lists nothing, and calling a tool outside its list gets the unknown-tool error with no store or model call | FR-007 | example | DONE | `tests/tools_test.ts` "U267 …" |
| U268 | A capture through a server built with the public options stores the same row (content, metadata, embedding) as one without | FR-018 | example | DONE | `tests/tools_test.ts` "U268 …" |
| U269 | An error that echoes `MCP_PUBLIC_ACCESS_KEY` reaches the tool reply as `[redacted]` | R8, SC-005 | example | DONE | `tests/tools_test.ts` "U269 …" |
| U317 | With the public option, a model error's text has the values of `EMBEDDING_API_BASE` and `CHAT_API_BASE` replaced by `[model server]`; without it, the text is unchanged | FR-027, Q6 | example | DONE | `tests/tools_test.ts` "U317 …" |
| U270 | A successful capture calls `onSaved` once with the thought ID, before the reply is returned; search and the other tools never call it | FR-025, R7, Q5 | example | DONE | `tests/tools_test.ts` "U270 …" |
| U271 | When the embedding fails and the row couldn't be removed, `onSaved` is called (the thought may be in the brain) | R7 | example | DONE | `tests/tools_test.ts` "U271 …" |
| U272 | When the embedding fails and the read-back fails, `onSaved` is called | R7 | example | DONE | `tests/tools_test.ts` "U272 …" |
| U273 | When the text was already in the brain (metadata updated) and the embedding fails, `onSaved` is called | R7 | example | DONE | `tests/tools_test.ts` "U273 …" |
| U274 | When the row was removed again, `onSaved` is not called | R7 | example | DONE | `tests/tools_test.ts` "U274 …" |
| U275 | When nothing was stored (the embedding failed first, or the upsert failed), `onSaved` is not called | R7 | example | DONE | `tests/tools_test.ts` "U275 …" |
| U321 | With `hideModelAddress`, a model error that names the server in another form shows no part of its address: Deno's unreachable error with the URL normalized (host lowercased), and a server reply that names the address and is cut at 200 characters inside it; without the option the text is unchanged; a stored thought's own URL comes back untouched in search results either way | FR-027, code review 2026-12-17 | example | DONE | `tests/tools_test.ts` "U321 …" |
| U322 | A capture whose store throws after the upsert stored the row (for example `setEmbedding` rejects) still calls `onSaved` once with the thought ID | FR-025, R7, code review 2026-12-17 | example | DONE | `tests/tools_test.ts` "U322 …" |

### `lib/setup_check.ts` (stream S)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U276 | `public_access` is `{ "state": "off" }` when the setting is unset or blank, and `ok` is unchanged | FR-017 | example | DONE | `tests/setup_check_test.ts` "U276 …" |
| U277 | `public_access` is `{ "state": "on" }` for a valid key, and `ok` is unchanged | FR-017 | example | DONE | `tests/setup_check_test.ts` "U277 …" |
| U278 | Each misconfigured reason appears as `{ "state": "misconfigured", "reason": … }` and makes `ok` false | FR-017, FR-006 | example | DONE | `tests/setup_check_test.ts` "U278 …" |
| U279 | `public_access` is reported even when the model settings are incomplete | contracts/setup-check.md | example | DONE | `tests/setup_check_test.ts` "U279 …" |
| U280 | A 31-character `MCP_ACCESS_KEY` adds exactly the `weak_access_key` warning, and `ok` is unchanged | FR-022 | example | DONE | `tests/setup_check_test.ts` "U280 …" |
| U281 | A 32-character `MCP_ACCESS_KEY` adds no `weak_access_key` warning, and neither does an unset one (an unset key can't reach the setup check) | FR-022 | example | DONE | `tests/setup_check_test.ts` "U281 …" |
| U311 | With the model settings incomplete, the report still holds `public_access` and, for a 31-character original key, the `weak_access_key` warning | contracts/setup-check.md | example | DONE | `tests/setup_check_test.ts` "U311 …" |
| U282 | With both keys set, in each state, the whole report equals the expected report (fixed fakes), so no key or key length can appear in it | FR-017, SC-005 | example | DONE | `tests/setup_check_test.ts` "U282 …" |

### `lib/app.ts` (stream R)

Public address. Refusals come first, so the first green can't be an open route.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U286 | The 401 is byte for byte the same, comparing every header and the body, for a missing key, a wrong key, public access off, misconfigured, a key in the URL, an `x-brain-key`, another scheme, and each of those at a look-alike path | FR-010, R5 | example | DONE | `tests/app_test.ts` "U286 …" |
| U287 | POST, GET, DELETE, PUT, PATCH, OPTIONS and HEAD without the key all get that 401 (HEAD with no body) | FR-008, EC-4 | example | DONE | `tests/app_test.ts` "U287 …" |
| U288 | On every 401, the tripwire body is never read and `FakeStore` and `FakeFetch` record no call | FR-009, SC-002 | example | DONE | `tests/app_test.ts` "U288 …" |
| U289 | A bad key with an oversized body gets 401, not 413, and the body is never read | EC-3, FR-009 | example | DONE | `tests/app_test.ts` "U289 …" |
| U290 | Each look-alike path gets 401 without the public key and exactly `404 {"error":"Not found."}` with it, for every method including OPTIONS and HEAD | FR-023, EC-7 | example | DONE | `tests/app_test.ts` "U290 …" |
| U291 | `/<fn>/public/setup-check` with the key gets the 404, never a setup report | FR-014 | example | DONE | `tests/app_test.ts` "U291 …" |
| U292 | GET, DELETE, PUT, PATCH, OPTIONS and HEAD with the key get exactly `405`, `Allow: POST`, `{"error":"Method not allowed."}` (no body for HEAD) and no CORS headers | FR-013, EC-4 | example | DONE | `tests/app_test.ts` "U292 …" |
| U293 | With the key, a body over the limit gets exactly `413 {"error":"Request body too large."}` with a stated length, without one, and with a false one, and no store or model call | FR-012 | example | DONE | `tests/app_test.ts` "U293 …" |
| U293b | With the key, a body of exactly 262,144 bytes is served (the at-limit side of U293), added by stream R | FR-012 | example | DONE | `tests/app_test.ts` "U293b …" |
| U294 | Each refused request at the public address or a look-alike writes exactly one `public_refused` line with its status, and nothing else is logged for it | FR-016 | example | DONE | `tests/app_test.ts` "U294 …" |
| U312 | With the key, a body that is a JSON array (empty, one call, or a capture plus its cancellation) gets exactly `400 {"error":"Batch requests are not accepted."}`, nothing is stored, no model call happens, and one `public_refused` 400 line is logged | FR-026, Q5 | example | DONE | `tests/app_test.ts` "U312 …" |
| U315 | A `tools/call` sent as a notification (no id) at the public address stores nothing and writes no `public_thought_saved` line | FR-025, Q5 | example | DONE | `tests/app_test.ts` "U315 …" |
| U283 | With an injected two-tool public list, a POST to `/<fn>/public` with the right Bearer lists exactly those two and `initialize` advertises only tools, while the original address lists six; by default the public list is `PUBLIC_TOOLS` | FR-001, FR-007 | example | DONE | `tests/app_test.ts` "U283 …" |
| U284 | `/<fn>/public/` behaves the same as `/<fn>/public` | EC-6 | example | DONE | `tests/app_test.ts` "U284 …" |
| U285 | No reply from the public address or a look-alike (accepted, 401, 404, 405, 413) carries an `Access-Control-*` header | FR-015 | example | DONE | `tests/app_test.ts` "U285 …" |

Original address.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U295 | No key or a wrong key gets 401 with `WWW-Authenticate: Bearer`, today's CORS headers and the contract body, for POST, GET and DELETE on `""`, `/`, `/fn`, `/fn/tools`, `/setup-check/fn` and `/fn/setup-check` | FR-020 | example | DONE | `tests/app_test.ts` "U295 …" |
| U296 | That 401 leaves the tripwire body unread and causes no store or model call | FR-020, FR-009 | example | DONE | `tests/app_test.ts` "U296 …" |
| U297 | The public key in any form (Bearer, `x-brain-key`, `?key=`) gets 401 | FR-005, EC-5 | example | DONE | `tests/app_test.ts` "U297 …" |
| U298 | A request arriving as `/<fn>/setup-check` (what `/public/../setup-check` becomes behind the gateway) with only the public key gets 401 | EC-8, R2 | example | DONE | `tests/app_test.ts` "U298 …" |
| U299 | With the right key, a body over the limit gets 413 with CORS headers, and a body at the limit is served | FR-021 | example | DONE | `tests/app_test.ts` "U299 …" |
| U313 | With the right key, a batch at the original address is still served as before | FR-019, FR-026 | example | DONE | `tests/app_test.ts` "U313 …" |
| U300 | `OPTIONS` still gets 200 `ok` with CORS headers, and no request at the original address writes a log line | FR-019, contracts/log-lines.md | example | DONE | `tests/app_test.ts` "U300 …" |
| U301 | With a misconfigured public key, the setup check with the original key answers 503 and its whole `public_access` block equals the contract's | FR-017 | example | DONE | `tests/app_test.ts` "U301 …" |

Every request, settings and the tool-call log.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U302 | A right request followed by a keyless one: the second gets 401, at both addresses | FR-024 | example | DONE | `tests/app_test.ts` "U302 …" |
| U303 | A `getEnv` changed between two requests takes effect on the second, for both the public key's value and its state | FR-003, FR-024, SC-003 | example | DONE | `tests/app_test.ts` "U303 …" |
| U304 | An accepted public `capture_thought` logs, in order, one `public_thought_saved` line and one `public_tool_call` line; a search logs one `public_tool_call` line; `tools/list` logs none; and the client's reply equals the reply without logging | FR-025, Q5 | example | DONE | `tests/app_test.ts` "U304 …" |
| U305 | Through the real server, an unknown tool and a call with bad arguments are each logged as one `public_tool_call` line with `ok:false`, the unknown one as `"unknown"` | FR-025, R7, plan Risks | example | DONE | `tests/app_test.ts` "U305 …" |
| U306 | A public capture whose embedding fails after storing, with the row not removed, logs the `public_thought_saved` line and a `public_tool_call` line with `ok:false` | FR-025, R7 | example | DONE | `tests/app_test.ts` "U306 …" |
| U314 | A public capture whose reply the client cancels unread still logs its `public_thought_saved` line and its `public_tool_call` line | FR-025, Q5 | example | DONE | `tests/app_test.ts` "U314 …" |
| U319 | `productionDeps()` passes a `log` that writes to `console.log` and a `now` that returns the current time | FR-016, FR-025 | example | DONE | `tests/app_test.ts` "U319 …" |
| U307 | With the model server failing, a public tool call's error equals the original address's error with the model server's address replaced by `[model server]`, and holds neither key | EC-10, FR-027, Q6 | example | DONE | `tests/app_test.ts` "U307 …" |

## Existing tests that change on purpose

These are spec 004 tests in the same folder. Each is changed only in the cycle named here, and the cycle log gives the reason. A changed test never accepts something the old one refused.

| existing test | file | change | reason | done in |
| --- | --- | --- | --- | --- |
| U181 POST with no key gets the 200 envelope | `tests/app_test.ts` | removed, superseded by U295 | FR-020 | U295 |
| U182 envelope echoes the JSON-RPC id | `tests/app_test.ts` | removed: no envelope exists any more (plan Design Notes) | FR-020 | U295 |
| U183 GET with a wrong key gets the envelope | `tests/app_test.ts` | removed, superseded by U295 (GET is in its matrix) | FR-020 | U295 |
| U184 unauthorized response equals core's golden 200 | `tests/app_test.ts` | removed, superseded by U286 and U295 | FR-020 | U295 |
| U202 look-alike setup-check paths get the 200 envelope without a key | `tests/app_test.ts` | the no-key half asserts 401; the with-key half is unchanged | FR-020 | U295 |
| U203 POST setup-check without a key gets the 200 envelope | `tests/app_test.ts` | asserts 401; the with-key half is unchanged | FR-020 | U295 |
| U204 a wrong key on any non-setup-check path gets 200, never 401 | `tests/app_test.ts` | removed, superseded by U295 (same paths and methods) | FR-020 | U295 |
| A22 an MCP request with a wrong key gets the JSON-RPC error | `tests/acceptance_test.ts` | asserts the 401 and its body | FR-020 | U295 |
| U185, U187, U188, U189 (refusal through `isRefused` / a 200 check) | `tests/app_test.ts` | same cases; the refusal check becomes "401 with the contract body" | FR-020 | U295 |
| A19, U201 and any test that runs the setup check through the app with `KEY = "test-key"` | `tests/acceptance_test.ts`, `tests/app_test.ts` | the fixture key becomes 64 characters, the assertions are unchanged, so FR-022's warning doesn't appear | FR-022 | T005, before any cycle |

## Invariants and edge cases still to place

None. Every edge case of spec.md has a row: EC-1 U229–U233, EC-2 U235–U236, EC-3 U289, EC-4 U287 and U292, EC-5 U241 and U297, EC-6 U208, U212 and U284, EC-7 U210–U213 and U290, EC-8 U298, EC-9 U234, EC-10 U307.

## Out of scope

- **FR-011 timing:** checked by review of `keysMatch` (T044), not by measuring time, as the spec says. U217–U220 pin what can be pinned.
- **Platform 503 on a cut-off upload (FR-012, VP-009):** produced by the platform, not the function. Seen in the live check (T052) only.
- **The gateway's path tidying (VP-008) and `Authorization` pass-through (VP-004):** properties of the pinned gateway, checked live (T052). U298 covers what the function does with the result.
- **A stalled caller holding a connection with under 64 KB (R3):** accepted in research R3; no requirement.
- **Log retention:** belongs to the deployment (FR-016).
- **The tunnel, `/.well-known/*` 404s, the outside-in check, the iOS connector test:** the recipe spec.
- **Rate limiting, OAuth, two public keys at once:** spec Out of Scope.
- **README wording (T039–T040):** a documentation gate (T047), not a behavior.
- **`property`, `approval` and `contract` kinds:** no such tool in the profile; boundaries are sampled on both sides instead.

## Verification commands

Copied from `.specify/memory/tdd-profile.md` at planning time:

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"` (Deno `single` is a substring match and can select more than one test; streams use the anchored form below)
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Mutation: `node .fork/ci/bin/mutate.mjs` (mutants in `tdd/mutants.json`)
- Coverage: none (profile `coverage: null`)

Stream form, from `F` inside the stream worktree (tasks.md):

- Single: `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read --filter "/^<id> /" tests/` (exactly `1 passed` or `1 failed`)
- Full: `deno task test`
- Outer-loop reds: `RUN_TODO=1 deno test --node-modules-dir=none --no-prompt --allow-env --allow-read tests/public_acceptance_test.ts`
