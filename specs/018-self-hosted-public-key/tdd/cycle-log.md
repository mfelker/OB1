# Cycle Log: Public access key for the self-hosted MCP server

Append only. Newest last. Every entry's `red` block is the evidence that the test existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> `tests=253 pass=253 fail=0 → pass` (deno, `integrations/self-hosted-llm-mcp`)
- code tree: `/Users/mfelker/Projects/ob1/.worktrees/contrib-self-hosted-public-key` at `0e2512e7`
- spec tree: `508714fc`
- recorded: cycle 0, before any change

## Notes

- 2026-12-17, T003: the owner chose parallel streams (K, B, S and D in wave 1, then R in wave 2). It doesn't affect the upstream PR, so `upstream-pr-notes.md` is unchanged.

## Phase 2 (integrator)

- T004 `11d7c94d` seams: `lib/types.ts` types, throwing stubs in `lib/access.ts`, `lib/body_limit.ts`, `lib/public_log.ts`; `buildServer(deps, options)`, an empty `PUBLIC_TOOLS`, `createApp(deps, options)`, `log`/`now` in `productionDeps()`. Existing test `Deps` get them through `tests/helpers/clock.ts` (`quietClock`), no assertion changed. 253 passed.
- T005 `6cbc8aef` helpers `keys.ts`, `requests.ts`, `log.ts`, proved by H20–H25 in `tests/helpers/helpers_test.ts`.
  - red: `TS2307 Cannot find module '…/tests/helpers/keys.ts'` (and `requests.ts`, `log.ts`).
  - second red, a real helper bug: H20 failed (`bodyWasRead()` true with nothing reading) because a `ReadableStream` with the default `highWaterMark` pulls on construction. Fixed with `highWaterMark: 0`.
  - green: 6 passed. The suite is 259 (253 + the 6 self-checks; the task's "stays at 253" didn't count them).
  - fixture `KEY` in `tests/app_test.ts` and `tests/acceptance_test.ts` is now `ORIGINAL_KEY` (64 characters), FR-022, no assertion changed.
  - U220 fixture pair: `DIGEST_PAIR`, digests both start `14 2a`.
- T006 `76d542bc` `tests/public_acceptance_test.ts`, A25–A38 as `todo`. Under `RUN_TODO=1`: `0 passed | 14 failed`, each for the missing feature:
  - A25, A34: `Cannot read properties of undefined (reading 'tools')` (the public request gets today's JSON-RPC refusal, no result)
  - A26: `store.rows.length` 0, expected 1
  - A27: `public_access` undefined, expected `{ state: "off" }`
  - A28, A29, A30, A33, A35, A36: status 200, expected 401
  - A31: status 200, expected 413
  - A32: `WWW-Authenticate` null, expected `Bearer`
  - A37: `store.rows[0]` undefined (nothing captured)
  - A38: "the sweep logged its refusals and calls" (no log lines)
  - normal run: `259 passed | 0 failed | 14 ignored`. T006 stays unticked until A25–A38 are DONE.
- T007 fork-ci `run-folder.mjs --mode strict --origin fork`: `pass (all tests passed)`.
- T008 stream worktrees `spk-access`, `spk-bodylog`, `spk-tools`, `spk-docs` on `contrib/mfelker/self-hosted-public-key-<stream>`, all at `76d542bc`.
- Known, not ours: `deno lint` flags `require-await` on H19 in `tests/helpers/helpers_test.ts` (spec 004).

## Stream D (docs), merged `00715f42`

- T039 `04cbed12` README: public address, key, setup check, logs, accepted risks, troubleshooting. markdownlint 0 issues. Relative links resolve except `../kubernetes-deployment/`, which was already there and is absent on this stacked branch (#533).
- T040 `95de701a` metadata 1.0.0 → 1.1.0, updated 2026-12-17; valid against `.github/metadata.schema.json` (ajv 2020), a bad version fails.
- Integrator check: only `README.md` and `metadata.json` touched, trailers present, lint 0 issues, no key-like strings. The README's `delete from thoughts where id = …` is one row by ID, and the gate's SQL rule scans `.sql` files only.
- Open for the recheck after stream R (tasks.md "D … is checked again after R merges"): the README's curl adds an `Accept` header the app would add itself; `OPTIONS` with the key (405, U292) isn't mentioned; log location for Supabase Cloud is only "the dashboard".

## Stream B (body limit and log lines), merged `60803cac`

Integrator check: 14 commits, each green alone in a detached worktree (260 → 278); only its 4 files; trailers on every commit. Reds replayed (test from the commit, code from its parent): U247 `Values are not equal`, U252 and U255 `not implemented`, U257 `SyntaxError: Unexpected token 'e', "event: mes"…`; U260 was a recorded first-run pass. Mutants re-applied and killed: U247 (`stated > limit + 1`), U248 (no `reader.cancel()`), U254 (no `ok` field), U262 (notifications counted). One equivalent mutant survived: dropping `reply.error === undefined` changes nothing, since an error reply has no `result` and fails `isRecord(reply.result)` anyway.
Stream note to revisit with stream R: `ok` reads the first message of an SSE reply; if the transport ever sent a notification first, the call would be logged `ok:false`.

### Stream bodylog (B): lib/body_limit.ts, lib/public_log.ts

Single-run command pattern: `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read --filter "/^<ID> /" tests/`. Every red/green run reported exactly 1 passed or 1 failed. Full suite after the last cycle: 278 passed, 0 failed, 14 ignored (deno check and deno lint clean).

#### U244 exactly 262,144 bytes, no stated length, accepted whole

- test: tests/body_limit_test.ts "U244 ..."
- red: single run -> `Error: not implemented` (1 failed)
- green: 1 passed; full suite 260 passed, 0 failed, 14 ignored
- commit: 8cc5fb73
- first-run pass: no
- notes: first green was a read-all stub (`request.text()`); the limit parameter was `_limit` until U245.

#### U245 262,145 bytes, no stated length, 413

- test: tests/body_limit_test.ts "U245 ..."
- red: single run -> `AssertionError: Values are not equal` (1 failed; stub returned ok:true)
- green: 1 passed; full suite 261 passed, 0 failed, 14 ignored
- commit: 984e42ba
- first-run pass: no
- notes: reads chunk by chunk, counts bytes, cancels past the limit.

#### U246 stated length exactly 262,144 accepted

- test: tests/body_limit_test.ts "U246 ..."
- red: none (passed first run, covered by U244/U245 code)
- green: 1 passed; full suite 262 passed, 0 failed, 14 ignored
- commit: dcb92482
- first-run pass: yes; mutant: `total > limit` -> `total >= limit`, `AssertionError: Values are not equal` (1 failed), restored, tree clean

#### U247 stated length 262,145 refused before any byte is pulled

- test: tests/body_limit_test.ts "U247 ..."
- red: single run -> `AssertionError: Values are not equal` (1 failed; pulledBytes was above 0 / ok:true)
- green: 1 passed; full suite 263 passed, 0 failed, 14 ignored
- commit: 90a98a82
- first-run pass: no
- notes: `Number(content-length) > limit` checked first; body cancelled without reading. A non-numeric header is NaN, which is not greater than the limit, so it falls through to counting.

#### U248 1 MB unstated, bounded pull, cancelled

- test: tests/body_limit_test.ts "U248 ..."
- red: none (passed first run)
- green: 1 passed; full suite 265 passed, 0 failed, 14 ignored (with U249)
- commit: ea1bcd7c
- first-run pass: yes; mutants: removed `await reader.cancel();` -> `AssertionError: Values are not equal` (1 failed); `total > limit` -> `total > limit * 4` -> same failure (1 failed); restored, tree clean

#### U249 false stated length (10, sends 300 KB)

- test: tests/body_limit_test.ts "U249 ..."
- red: none (passed first run)
- green: 1 passed
- commit: ea1bcd7c
- first-run pass: yes; mutants: same two as U248, both fail U249 (`AssertionError: Values are not equal`, 1 failed)

#### U250 limit counts bytes, not characters

- test: tests/body_limit_test.ts "U250 ..." (131,072 two-byte chars accepted, 131,073 refused)
- red: none (passed first run)
- green: 1 passed; full suite 267 passed, 0 failed, 14 ignored (with U251)
- commit: 0b91ce29
- first-run pass: yes; mutant: `total += value.byteLength` -> `total += value.byteLength / 2`, `RangeError: offset is out of bounds` (1 failed), restored. The failure is a crash rather than the assertion, but the test does fail.

#### U251 empty body and no body read as ""

- test: tests/body_limit_test.ts "U251 ..." (body "", GET with no body, POST with no body)
- red: none (passed first run)
- green: 1 passed
- commit: 0b91ce29
- first-run pass: yes; mutant: added `if (!reader) return { ok: false, status: 413 };`, `AssertionError: Values are not equal` (1 failed), restored

#### U252 refusedLine shape for the five statuses

- test: tests/public_log_test.ts "U252 ..."
- red: single run -> `Error: not implemented` (1 failed)
- green: 1 passed; full suite 269 passed, 0 failed, 14 ignored (with U253)
- commit: d8ba2e1b
- first-run pass: no
- notes: `JSON.stringify` of an object with the contract's field order.

#### U253 refused lines all the same length

- test: tests/public_log_test.ts "U253 ..."
- red: none (passed first run once U252 was green)
- commit: d8ba2e1b
- first-run pass: yes; mutant: appended `n:1` field for status 413, `AssertionError: Values are not equal` (1 failed), restored

#### U254 toolCallLine shape, ok true and false, no extra field

- test: tests/public_log_test.ts "U254 ..." (includes an event object carrying extra fields at runtime)
- red: single run -> `Error: not implemented` (1 failed)
- green: 1 passed; full suite 271 passed, 0 failed, 14 ignored (with U255)
- commit: 0e3452ce
- first-run pass: no

#### U255 savedLine shape

- test: tests/public_log_test.ts "U255 ..."
- red: single run -> `Error: not implemented` (1 failed)
- green: 1 passed
- commit: 0e3452ce
- first-run pass: no

#### U256 JSON tools/call success gives one ok event

- test: tests/public_log_test.ts "U256 ..."
- red: single run -> `Error: not implemented` (1 failed)
- green: 1 passed; full suite 272 passed, 0 failed, 14 ignored
- commit: 51921915
- first-run pass: no

#### U257 SSE reply gives the same event

- test: tests/public_log_test.ts "U257 ..." (also an SSE isError case, with a `; charset` content type)
- red: single run -> `SyntaxError: Unexpected token 'e', "event: mes"... is not valid JSON` (1 failed)
- green: 1 passed; full suite 273 passed, 0 failed, 14 ignored
- commit: 9088d717
- first-run pass: no

#### U258 isError true gives ok false

- test: tests/public_log_test.ts "U258 ..."
- red: none (passed first run)
- green: 1 passed
- commit: c3763f30
- first-run pass: yes; mutant: dropped `&& reply.result?.isError !== true`, `AssertionError: Values are not equal` (1 failed), restored

#### U259 JSON-RPC error reply gives ok false (JSON and SSE)

- test: tests/public_log_test.ts "U259 ..."
- red: single run -> `AssertionError: Values are not equal` (1 failed)
- green: 1 passed; full suite 275 passed, 0 failed, 14 ignored
- commit: c3763f30
- first-run pass: no

#### U260 unrecognised tool names become unknown

- test: tests/public_log_test.ts "U260 ..." (nope, constructor, `__proto__` as a name and in raw JSON text, toString, "", 7, null, array, object, missing; plus the six names pass through)
- red: none (passed first run: lookup is `Array.includes`, not an object key)
- green: 1 passed; full suite 276 passed, 0 failed, 14 ignored
- commit: d370e418
- first-run pass: yes; mutant: `const tool = name as ToolCallEvent["tool"]`, `AssertionError: Values are not equal` (1 failed), restored

#### U262 tools/list, initialize, notifications give no event

- test: tests/public_log_test.ts "U262 ..." (also a tools/call with no id)
- red: single run -> `AssertionError: Values are not equal` (1 failed)
- green: 1 passed; full suite 277 passed, 0 failed, 14 ignored
- commit: 0c749527
- first-run pass: no

#### U264 unreadable reply gives ok false; unreadable request gives none

- test: tests/public_log_test.ts "U264 ..." (null, empty, invalid JSON, bad SSE, null/array/number replies; requests: empty, invalid, null, number, string, arrays)
- red: single run -> `TypeError: Cannot read properties of undefined (reading 'error')` (1 failed)
- green: 1 passed; full suite 278 passed, 0 failed, 14 ignored
- commit: db9d9339
- first-run pass: no
- notes: the request array case is a JSON array of one tools/call; gives no events and does not throw. U261 and U263 skipped as dropped.

## Stream S part 1 (tool options), merged `297a044d`

Integrator check: 11 commits, each green alone (260 → 271); only `lib/tools.ts` and `tests/tools_test.ts`; trailers on every commit. Reds replayed: U267, U269, U317, U270, each `Values are not equal`. Mutants re-applied and killed: U267 (no `tool.remove()`), U269 (public key not redacted), U317 (slash-stripped base not blanked), U272 (no `onSaved` on a failed read-back), U270 (`onSaved` twice). Design note: the SDK only answers `tools/list` after a first `registerTool`, so every tool is registered and the unlisted ones removed. Suite after merge: 290 passed, 14 ignored.

### Stream tools (part 1: lib/tools.ts), branch contrib/mfelker/self-hosted-public-key-tools

Single-run command for every entry: `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read --filter "/^<ID> /" tests/`. Full suite after the last cycle: 271 passed, 0 failed, 14 ignored.

#### U265 PUBLIC_TOOLS is the six names

- test: tests/tools_test.ts "U265 ..."
- red: -> `AssertionError: Values are not equal` (`[]` vs the six names) (1 failed)
- green: 1 passed; full suite 260 passed, 0 failed, 14 ignored
- commit: 44cd2f6a
- first-run pass: no

#### U266 public tools list equals the plain server's

- test: tests/tools_test.ts "U266 ..."
- red: none; passed first run (options ignored, so both servers list six tools)
- green: 1 passed; full suite 261 passed
- commit: 6fd8668e
- first-run pass: yes; mutant (applied after U267 made the option effective): removed "thought_stats" from PUBLIC_TOOLS, `U266 ... FAILED (1 failed)` (AssertionError: Values are not equal), restored
- notes: the mutant was applied after U267's commit because the option had no effect before.

#### U267 tools option, subset, [] and unknown-tool call

- test: tests/tools_test.ts "U267 ..."
- red: -> `AssertionError: Values are not equal` (subset still listed six tools) (1 failed)
- green: 1 passed; full suite 262 passed
- commit: 28198d55
- first-run pass: no
- notes: first attempt (register only listed tools) failed on `[]` with `MCP error -32601: Method not found`: the SDK installs the tools/list handler on the first registerTool. So every tool is registered and the unlisted ones are removed with `RegisteredTool.remove()`. The SDK answers an unknown tool with an isError reply `MCP error -32602: Tool capture_thought not found` (not a thrown error); the test asserts that.

#### U268 same row with public options

- test: tests/tools_test.ts "U268 ..."
- red: none; passed first run
- green: 1 passed; full suite 263 passed
- commit: eda48c6c
- first-run pass: yes; mutant: `buildCaptureMetadata(extracted, options.tools ? "x" : config.embedding.model)`, `U268 ... FAILED (1 failed)` (AssertionError: Values are not equal), restored
- notes: compares reply text and the whole stored row list between a plain server and one built with tools, onSaved and hideModelAddress.

#### U269 public key redacted

- test: tests/tools_test.ts "U269 ..."
- red: -> `AssertionError: Values are not equal` (reply still held `public-secret-EEEE5555`) (1 failed)
- green: 1 passed; full suite 264 passed
- commit: 739a2ad7
- first-run pass: no

#### U317 hideModelAddress

- test: tests/tools_test.ts "U317 ..."
- red: -> `AssertionError: Values are not equal` (`...server at http://embed.test/v1 answered...` vs `[model server]`) (1 failed)
- green: 1 passed; full suite 265 passed
- commit: 689405b3
- first-run pass: no
- notes: replies show a base without trailing slashes (config strips them), so both the raw value and the stripped value are replaced; the test sets EMBEDDING_API_BASE with a trailing slash. Covers an embedding error (search) and the chat skip line (capture), with and without the option.

#### U270 onSaved on success

- test: tests/tools_test.ts "U270 ..."
- red: -> `AssertionError: Values are not equal` (saved `[]`) (1 failed)
- green: 1 passed; full suite 266 passed
- commit: 254dc9fc
- first-run pass: no
- notes: called after setEmbedding succeeds, before the reply text is built. The other five tools are exercised and never call it.

#### U271 onSaved when the row could not be removed

- red: -> `AssertionError: Values are not equal: delete errors` (1 failed)
- green: 1 passed; full suite 267 passed
- commit: 82821a89
- first-run pass: no
- notes: both cases (delete errors, deleted: false) in one test.

#### U272 onSaved when the read-back fails

- red: -> `AssertionError: Values are not equal` (1 failed)
- green: 1 passed; full suite 268 passed
- commit: 38665c82
- first-run pass: no

#### U273 onSaved when the text was already in the brain

- red: -> `AssertionError: Values are not equal` (1 failed)
- green: 1 passed; full suite 269 passed
- commit: 94f27716
- first-run pass: no
- notes: both a seeded row with an embedding and one without; onSaved gets the existing id.

#### U274 no onSaved when the row was removed again

- red: none; passed first run
- commit: 7bd190de (shared with U275)
- first-run pass: yes; mutant: `options.onSaved?.(upserted.data.id)` inserted right before setEmbedding, `U274 ... FAILED (1 failed)` (AssertionError: Values are not equal), restored

#### U275 no onSaved when nothing was stored

- red: none; passed first run
- green: full suite 271 passed
- commit: 7bd190de
- first-run pass: yes; mutant: `if ("error" in upserted) options.onSaved?.("x");` before the Failed to capture return, `U275 ... FAILED (1 failed)` (AssertionError: Values are not equal), restored
- notes: covers the embedding failing first (no upsert call) and the upsert failing.

## Stream K (keys and addresses), merged `116344cb`

Integrator check: 41 commits, one per behavior, each green alone (260 → 300); only `lib/access.ts` and `tests/access_test.ts`; trailers on every commit. U217 and U218 were committed with lint problems (`require-await`, an unused import), both gone by U220; tests green throughout. Reds replayed: U211, U219, U223 `Values are not equal`, U235 `Values are not equal: "anything"`, U239 `not implemented`. Mutants re-applied and killed: U220 (compare 2 digest bytes), U235 (no `?key=` refusal), U236 (no `x-brain-key` refusal), U232 (text after the key accepted), U308 (unbounded decode treated as stable), U309 (no split on `\`), U310 (no short-original check), U225 (space allowed in a key). Suite after merge: 331 passed, 14 ignored.

Readings the stream made, accepted by the integrator:

- An unset `MCP_ACCESS_KEY` with a valid public key gives the short-original reason (length 0); asserted in U310. It fails closed, as FR-006 and Q8 intend.
- With the public key equal to the original key, the original address still accepts the original key; only the public address is blocked.
- The stream's cycle-log red lines are generic (written at the end, not per run); the replays above are the integrator's evidence.

### Stream K entries

#### U208

- test: tests/access_test.ts "U208 ..."
- red: `deno test ... --filter "/^U208 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 7b6b40fe
- first-run pass: no
- notes: red: stub throws 'not implemented'

#### U209

- test: tests/access_test.ts "U209 ..."
- red: `deno test ... --filter "/^U209 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: d5ef5462
- first-run pass: yes; mutant: return "original" -> "lookalike": `Values are not equal: /brain`, restored
- notes:

#### U210

- test: tests/access_test.ts "U210 ..."
- red: `deno test ... --filter "/^U210 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 82682448
- first-run pass: no
- notes:

#### U211

- test: tests/access_test.ts "U211 ..."
- red: `deno test ... --filter "/^U211 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: b679b5d9
- first-run pass: no
- notes:

#### U212

- test: tests/access_test.ts "U212 ..."
- red: `deno test ... --filter "/^U212 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 8cfd0e24
- first-run pass: yes; mutant: public form `parts.length === 4 && parts[3] === ""` -> `parts.length >= 4`: `Values are not equal.`, restored
- notes:

#### U213

- test: tests/access_test.ts "U213 ..."
- red: `deno test ... --filter "/^U213 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: c5c7092a
- first-run pass: yes; mutant: `parts.slice(2)` -> `parts.slice(2, 3)`: `Values are not equal: /brain/x/public`, restored
- notes:

#### U214

- test: tests/access_test.ts "U214 ..."
- red: `deno test ... --filter "/^U214 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: feedcf00
- first-run pass: yes; mutant: `startsWith("public")` -> `=== "public"`: `Values are not equal: /brain/publicx`, restored
- notes:

#### U215

- test: tests/access_test.ts "U215 ..."
- red: `deno test ... --filter "/^U215 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: fc08e3cd
- first-run pass: yes; mutant: removed the try/catch around decodeURIComponent: `URIError: URI malformed`, restored
- notes:

#### U216

- test: tests/access_test.ts "U216 ..."
- red: `deno test ... --filter "/^U216 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 229ac30e
- first-run pass: no
- notes:

#### U308

- test: tests/access_test.ts "U308 ..."
- red: `deno test ... --filter "/^U308 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 6165f0b3
- first-run pass: no
- notes: decode() now returns {value, stable}; stable means a 6th decode would not change it

#### U309

- test: tests/access_test.ts "U309 ..."
- red: `deno test ... --filter "/^U309 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 02e9524a
- first-run pass: no
- notes:

#### U217

- test: tests/access_test.ts "U217 ..."
- red: `deno test ... --filter "/^U217 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: f46a973f
- first-run pass: no
- notes: first version was `given === expected`; lint (require-await, unused import) flagged until U220

#### U218

- test: tests/access_test.ts "U218 ..."
- red: `deno test ... --filter "/^U218 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 7ce88ba3
- first-run pass: yes; mutant: `expected.startsWith(given)`: `Values are not equal.`, restored
- notes: lint flagged until U220

#### U219

- test: tests/access_test.ts "U219 ..."
- red: `deno test ... --filter "/^U219 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 1d76ab76
- first-run pass: no
- notes:

#### U220

- test: tests/access_test.ts "U220 ..."
- red: `deno test ... --filter "/^U220 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 4460cd6d
- first-run pass: yes (passed against ===; then refactored to SHA-256 all-bytes compare); mutant: compare only 2 digest bytes (`i < 2`): `Values are not equal.`, restored
- notes: the refactor to the digest comparison was done green, in this cycle

#### U221

- test: tests/access_test.ts "U221 ..."
- red: `deno test ... --filter "/^U221 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 5ca5e193
- first-run pass: no
- notes:

#### U222

- test: tests/access_test.ts "U222 ..."
- red: `deno test ... --filter "/^U222 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 058edf6c
- first-run pass: yes (first-run pass against the U221 stub that returns on); mutant: on -> off: `Values are not equal.`, restored
- notes:

#### U223

- test: tests/access_test.ts "U223 ..."
- red: `deno test ... --filter "/^U223 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 8f807289
- first-run pass: no
- notes:

#### U224

- test: tests/access_test.ts "U224 ..."
- red: `deno test ... --filter "/^U224 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 3efcff48
- first-run pass: no
- notes:

#### U225

- test: tests/access_test.ts "U225 ..."
- red: `deno test ... --filter "/^U225 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 00806968
- first-run pass: no
- notes: regex ^[\x21-\x7e]+$

#### U226

- test: tests/access_test.ts "U226 ..."
- red: `deno test ... --filter "/^U226 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 40eb26bc
- first-run pass: yes; mutant: range `\x22-\x7d`: `Values are not equal.`, restored
- notes:

#### U227

- test: tests/access_test.ts "U227 ..."
- red: `deno test ... --filter "/^U227 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 39e28045
- first-run pass: yes; mutant: removed the same-as check: `Values are not equal.`; and after U310, original-key check moved first: `Values are not equal.`, restored
- notes:

#### U310

- test: tests/access_test.ts "U310 ..."
- red: `deno test ... --filter "/^U310 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 8a0e54cb
- first-run pass: no
- notes: an unset MCP_ACCESS_KEY counts as length 0, so misconfigured (my reading; no row covers it beyond the extra assertion I added)

#### U228

- test: tests/access_test.ts "U228 ..."
- red: `deno test ... --filter "/^U228 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 9b55191b
- first-run pass: no
- notes:

#### U229

- test: tests/access_test.ts "U229 ..."
- red: `deno test ... --filter "/^U229 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 23c2cd1b
- first-run pass: no
- notes:

#### U230

- test: tests/access_test.ts "U230 ..."
- red: `deno test ... --filter "/^U230 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 39860b08
- first-run pass: no
- notes:

#### U231

- test: tests/access_test.ts "U231 ..."
- red: `deno test ... --filter "/^U231 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: bda07eed
- first-run pass: yes; mutant: missing header treated as the expected key: `Values are not equal.`, restored
- notes:

#### U232

- test: tests/access_test.ts "U232 ..."
- red: `deno test ... --filter "/^U232 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: c7042698
- first-run pass: yes; mutant: regex end anchor dropped: `Values are not equal: Bearer ... junk`, restored
- notes:

#### U233

- test: tests/access_test.ts "U233 ..."
- red: `deno test ... --filter "/^U233 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 4462df0b
- first-run pass: yes; mutant: key truncated to 64 chars: `Values are not equal: ...0aa`, restored
- notes:

#### U234

- test: tests/access_test.ts "U234 ..."
- red: `deno test ... --filter "/^U234 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: c28e9409
- first-run pass: yes; mutant: header split on comma, first part used: `Values are not equal.`, restored
- notes:

#### U235

- test: tests/access_test.ts "U235 ..."
- red: `deno test ... --filter "/^U235 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 8e1fee9b
- first-run pass: no
- notes:

#### U236

- test: tests/access_test.ts "U236 ..."
- red: `deno test ... --filter "/^U236 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: a4b9997a
- first-run pass: no
- notes:

#### U237

- test: tests/access_test.ts "U237 ..."
- red: `deno test ... --filter "/^U237 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: bc92886b
- first-run pass: yes; mutant: compare against MCP_ACCESS_KEY: `Values are not equal.`, restored
- notes:

#### U238

- test: tests/access_test.ts "U238 ..."
- red: `deno test ... --filter "/^U238 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 808ea6ea
- first-run pass: yes; mutant: `!== "on"` -> `=== "off"`: `Values are not equal: {"MCP_PUBLIC_ACCESS_KEY":"0a1b..."}`, restored
- notes:

#### U320

- test: tests/access_test.ts "U320 ..."
- red: `deno test ... --filter "/^U320 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 91913c39
- first-run pass: yes; mutant: fall back to x-api-key: `Values are not equal: x-api-key Bearer`, restored
- notes:

#### U239

- test: tests/access_test.ts "U239 ..."
- red: `deno test ... --filter "/^U239 /" tests/` -> `Values are not equal` or `not implemented` stub error (1 failed)
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 4e1e3f01
- first-run pass: no
- notes:

#### U318

- test: tests/access_test.ts "U318 ..."
- red: `deno test ... --filter "/^U318 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 5383dba0
- first-run pass: yes; mutant: added a 32-char floor to originalKeyAccepted: `Values are not equal.`, restored
- notes:

#### U240

- test: tests/access_test.ts "U240 ..."
- red: `deno test ... --filter "/^U240 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 6ace897a
- first-run pass: yes; mutant: `||` -> `??`: `Values are not equal.`, restored
- notes:

#### U241

- test: tests/access_test.ts "U241 ..."
- red: `deno test ... --filter "/^U241 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 9e5a13ec
- first-run pass: yes (no mutant: the refusal is the comparison itself; U237 and U243 mutants cover it)
- notes:

#### U242

- test: tests/access_test.ts "U242 ..."
- red: `deno test ... --filter "/^U242 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: b23b767d
- first-run pass: yes; mutant: blank check dropped from keysMatch: `Values are not equal: ""`, restored
- notes:

#### U243

- test: tests/access_test.ts "U243 ..."
- red: `deno test ... --filter "/^U243 /" tests/` -> n/a, passed first run
- green: single run 1 passed; full suite green, 0 failed, 14 ignored
- commit: 00889a60
- first-run pass: yes; mutant: Bearer added as a fallback credential: `Values are not equal.`, restored
- notes:

## Stream S part 2 (setup check), merged `54b8473e`

Integrator check: 8 commits on top of the seam `9dab3f60`, each green alone (332 → 339); only `lib/setup_check.ts` and `tests/setup_check_test.ts`; trailers on every commit. The stream committed U282 and U281 on red (a wrong expected `chat.inherits`, a type error), then amended both; the final history has no red commit. U277's commit has two unused imports that U278 uses. Reds replayed: U276, U278, U279, U280, U311, all `Values are not equal`. Mutants re-applied and killed: U278 (`ok` ignores misconfigured), U311 (no warning on the incomplete-settings path), U279 (no `public_access` on that path), U280 (`< 31`). After the merge the integrator made `SetupReport.public_access` required (`2f19d576`), 339 passed.

T041 done: waves K, B, S and D all verified and merged.

### Stream tools, part 2 (lib/setup_check.ts), same branch

Single-run command: `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read --filter "/^<ID> /" tests/`. Full suite after the last cycle: 339 passed, 0 failed, 14 ignored.

#### U276 public_access off

- red: `AssertionError: Values are not equal` (public_access missing) (1 failed)
- green: 1 passed; suite 332 passed
- commit: 14bfd857
- first-run pass: no

#### U277 public_access on

- red: none, passed first run
- commit: f3eb8239 (unused imports left in this commit; used from U278 on)
- first-run pass: yes; mutant: `public_access: { state: "off" }`, `U277 ... FAILED (1 failed)`, restored

#### U278 misconfigured reasons make ok false

- red: `AssertionError: Values are not equal: equal keys` (ok stayed true) (1 failed)
- green: 1 passed; suite 334 passed
- commit: e191ec7e
- first-run pass: no

#### U279 public_access with incomplete model settings

- red: `AssertionError: Values are not equal: {}` (1 failed)
- green: 1 passed; suite 335 passed
- commit: 9d8286b0
- first-run pass: no

#### U282 whole report per state

- red: none (passed once an expectation of mine was corrected: chat inherits ["base"] with no key set)
- green: 1 passed; suite 336 passed
- commit: 44538c7c (amended once: I had committed before reading the run result; the first version failed on my wrong `inherits` expectation)
- first-run pass: yes (after that fix); mutant: `public_access: { state: "off" }`, `U282 ... FAILED (1 failed)`, restored

#### U280 weak_access_key warning

- red: `AssertionError: Values are not equal` (warnings []) (1 failed)
- green: 1 passed; suite 337 passed
- commit: b874c24e
- first-run pass: no

#### U281 no warning at 32 / unset

- red: none, passed first run
- commit: a44080e5 (amended: first version did not type-check)
- first-run pass: yes; mutant: `key.length < 33`, `U281 ... FAILED (1 failed)`, restored

#### U311 weak warning with incomplete settings

- red: `AssertionError: Values are not equal` (warnings []) (1 failed)
- green: 1 passed; suite 339 passed
- commit: see git log (last commit)
- first-run pass: no

## Stream R (routing), merged `c6b1e22d`

Integrator check: 13 commits, each green alone (340 → 379, ignored 14 → 0); only `lib/app.ts`, `tests/app_test.ts`, A22 in `tests/acceptance_test.ts`, and `todo(` → `Deno.test(` in `tests/public_acceptance_test.ts` (no todo body changed); trailers on every commit.

- Reds replayed: U286 `Values are not equal: missing key at /public`, U290 `… POST /Public`, U283 `Cannot read properties of undefined (reading 'tools')`, U295 `… POST`, U312 `… []`, U314 `Values are not equal`.
- Mutants re-applied and killed: look-alike before the key check (U290), no batch refusal (U312), no `WWW-Authenticate` at the original address (U295), reply returned unlogged (U304), `onSaved` that logs nothing (A37), body read without a limit at the original address (U299), CORS on public refusals (U285), log computed without reading the reply (U304, A37). One equivalent mutant: appending text after the SSE `data:` line changes neither the parse nor the client's message.
- Spec 004 tests changed by FR-020: U181–U184 and U204 removed, superseded by U286 and U295; U202, U203, U185, U187–U189 (through `isRefused`) and A22 now require status 401 with the exact contract body, stricter than the old 200 checks. `extractJsonRpcId`, `readBodyText` and `unauthorizedResponse` removed.
- Departures, accepted: several behaviors share a commit (U290+U291, U292+U293+U289, U283–U285, U295–U299, U312+U302+U307+U313+U315+U301, U304–U306+U314+U303), so per-behavior test-first evidence is weaker there; the TDD audit (T049) will judge it. The original address's 413 branch landed in U283's commit, before its test U299. The tool-call log buffers the whole reply instead of teeing it; an unreadable reply is logged `ok:false` and the client gets an empty 500 (the contract doesn't specify this). Extra test U293b (at-limit side of U293) added to the list.
- Transport check: the transport sends nothing before the response in an SSE reply, so `toolCallEvents`' first-message rule holds.
- After the merge the integrator fixed two lint errors in `tests/helpers/helpers_test.ts` (H19 `require-await`, from spec 004; H23 `no-control-regex`, from T005): `6ecf5b10`.

## T043

`deno task test` in W: 379 passed, 0 failed, 0 ignored. `deno lint` clean (34 files). Fork-ci `run-folder.mjs --mode strict --origin fork`: pass. Every behavior on the list is DONE or DROPPED.

### Stream R entries

#### U286 401 identical at the public address and look-alikes

- test: tests/app_test.ts "U286 ..."
- red: `deno test ... --filter "/^U286 /" tests/` -> assertEquals snapshot: status 200 vs 401 (1 failed)
- green: same command -> 1 passed; full suite 340 passed, 0 failed, 14 ignored
- commit: 53b9977f
- first-run pass: no
- notes: minimal: every public/look-alike request is refused (no open route yet)

#### U287 401 for every method, HEAD without a body

- test: tests/app_test.ts "U287 ..."
- red: `deno test ... --filter "/^U287 /" tests/` -> AssertionError: Values are not equal: HEAD (1 failed)
- green: same command -> 1 passed; full suite 342 passed, 0 failed, 14 ignored
- commit: 4ffc459f
- first-run pass: no
- notes: -
- notes (U287): U287 and U288 were written in one commit (4ffc459f); U288 passed on first run.

#### U288 tripwire body unread and no calls on every 401

- test: tests/app_test.ts "U288 ..."
- red: n/a, passed on first run (1 passed)
- green: `deno test ... --filter "/^U288 /" tests/` -> 1 passed; full suite 342 passed, 0 failed, 14 ignored
- commit: 4ffc459f
- first-run pass: yes; mutant: in lib/app.ts the public branch did `await request.text().catch(...)` before refusing, `AssertionError: Values are not equal: POST /public` (bodyWasRead true), restored with git checkout, tree clean
- notes: -

#### U294 one public_refused line per refusal (401 cases)

- test: tests/app_test.ts "U294 ..."
- red: `deno test ... --filter "/^U294 /" tests/` -> AssertionError: lines [] vs [public_refused 401] (1 failed)
- green: same command -> 1 passed; full suite 343 passed, 0 failed, 14 ignored
- commit: a397e92f
- first-run pass: no
- notes: 404/405/413/400 log lines are asserted inside U290, U292, U293 and U312

#### U290 look-alikes get 401 without the key and 404 with it

- test: tests/app_test.ts "U290 ..."
- red: `deno test ... --filter "/^U290 /" tests/` -> AssertionError status 401 vs 404 (U290), same for U291 (1 failed)
- green: same command -> 1 passed; full suite 345 passed, 0 failed, 14 ignored
- commit: 4bd5c900
- first-run pass: no
- notes: the public path with a right key still answers 401 until the 405/413/serve cycles

#### U291 look-alikes get 401 without the key and 404 with it

- test: tests/app_test.ts "U291 ..."
- red: `deno test ... --filter "/^U291 /" tests/` -> AssertionError status 401 vs 404 (U290), same for U291 (1 failed)
- green: same command -> 1 passed; full suite 345 passed, 0 failed, 14 ignored
- commit: 4bd5c900
- first-run pass: no
- notes: the public path with a right key still answers 401 until the 405/413/serve cycles

#### U292 405, 413 and the unread body on a bad key

- test: tests/app_test.ts "U292 ..."
- red: `deno test ... --filter "/^U292 /" tests/` -> AssertionError: status 401 vs 405 (U292) / 413 (U293) (1 failed)
- green: same command -> 1 passed; full suite 348 passed, 0 failed, 14 ignored
- commit: 1384549d
- first-run pass: U289: yes, passed on first run (mutant below)
- notes: U289 was already green when written; mutant recorded under U289

#### U293 405, 413 and the unread body on a bad key

- test: tests/app_test.ts "U293 ..."
- red: `deno test ... --filter "/^U293 /" tests/` -> AssertionError: status 401 vs 405 (U292) / 413 (U293) (1 failed)
- green: same command -> 1 passed; full suite 348 passed, 0 failed, 14 ignored
- commit: 1384549d
- first-run pass: U289: yes, passed on first run (mutant below)
- notes: U289 was already green when written; mutant recorded under U289

#### U289 405, 413 and the unread body on a bad key

- test: tests/app_test.ts "U289 ..."
- red: `deno test ... --filter "/^U289 /" tests/` -> AssertionError: status 401 vs 405 (U292) / 413 (U293) (1 failed)
- green: same command -> 1 passed; full suite 348 passed, 0 failed, 14 ignored
- commit: 1384549d
- first-run pass: U289: yes, passed on first run (mutant below)
- notes: U289 was already green when written; mutant recorded under U289
- U289 correction: the first mutant (an extra `await readBounded(request)` before the 401 in lib/app.ts) PASSED, because with a stated length over the limit readBounded cancels without pulling, so the test was too weak. Fixed in the next commit by adding bodies with no stated length; the same mutant then fails ("Values are not equal" on pulledBytes), restored, tree clean.

#### U283 serve the MCP tools at the public address with the injected tool list

- test: tests/app_test.ts "U283 ..."
- red: `deno test ... --filter "/^U283 /" tests/` -> AssertionError: status 401 vs 200 / tools list (U283, U284); U285 and U293b passed on first run (vacuous while the route answered 401) (1 failed)
- green: same command -> 1 passed; full suite 352 passed, 0 failed, 14 ignored
- commit: e49b52a9
- first-run pass: U285 and U293b passed first run; mutants below
- notes: also moved the transport to read the body through readBounded; the original address's 413 branch was added here ahead of its test U299

#### U284 serve the MCP tools at the public address with the injected tool list

- test: tests/app_test.ts "U284 ..."
- red: `deno test ... --filter "/^U284 /" tests/` -> AssertionError: status 401 vs 200 / tools list (U283, U284); U285 and U293b passed on first run (vacuous while the route answered 401) (1 failed)
- green: same command -> 1 passed; full suite 352 passed, 0 failed, 14 ignored
- commit: e49b52a9
- first-run pass: U285 and U293b passed first run; mutants below
- notes: also moved the transport to read the body through readBounded; the original address's 413 branch was added here ahead of its test U299

#### U285 serve the MCP tools at the public address with the injected tool list

- test: tests/app_test.ts "U285 ..."
- red: `deno test ... --filter "/^U285 /" tests/` -> AssertionError: status 401 vs 200 / tools list (U283, U284); U285 and U293b passed on first run (vacuous while the route answered 401) (1 failed)
- green: same command -> 1 passed; full suite 352 passed, 0 failed, 14 ignored
- commit: e49b52a9
- first-run pass: U285 and U293b passed first run; mutants below
- notes: also moved the transport to read the body through readBounded; the original address's 413 branch was added here ahead of its test U299

#### U293b serve the MCP tools at the public address with the injected tool list

- test: tests/app_test.ts "U293b ..."
- red: `deno test ... --filter "/^U293b /" tests/` -> AssertionError: status 401 vs 200 / tools list (U283, U284); U285 and U293b passed on first run (vacuous while the route answered 401) (1 failed)
- green: same command -> 1 passed; full suite 352 passed, 0 failed, 14 ignored
- commit: e49b52a9
- first-run pass: U285 and U293b passed first run; mutants below
- notes: also moved the transport to read the body through readBounded; the original address's 413 branch was added here ahead of its test U299
- mutants for the cycle above (all restored, tree clean): U293b: `readBounded(request, 262143)` -> `AssertionError: status 413`. U285: set `Access-Control-Allow-Origin` on the served public reply -> test fails (an access-control header found). U293b is an extra test (id "U293b") for the at-limit side of the 262,144 boundary at the public address, since U293 has only the over-limit side.

#### A25 flip acceptance test (tests/public_acceptance_test.ts): public Bearer access lists six tools, captures and searches

- test: tests/app_test.ts "A25 ..."
- red: `deno test ... --filter "/^A25 /" tests/` -> RUN_TODO earlier red: public route answered 401 (see U283 cycle); no separate red run at flip (1 failed)
- green: same command -> 1 passed; full suite 353 passed, 0 failed, 13 ignored
- commit: f4c19da4
- first-run pass: n/a (acceptance flip)
- notes: flip only; acceptance test is in tests/public_acceptance_test.ts

#### U300 OPTIONS and no logging at the original address; productionDeps log and now (A26, A27 flipped in the same commit)

- test: tests/app_test.ts "U300 ..."
- red: `deno test ... --filter "/^U300 /" tests/` -> n/a: both passed on first run (U319's first run failed only on a missing SUPABASE_URL fixture, fixed in the test) (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: fd9939b7
- first-run pass: yes (U300, U319); mutants below
- notes: A26 and A27 were flipped from todo to Deno.test in this commit; they passed with routing from U283

#### U319 OPTIONS and no logging at the original address; productionDeps log and now (A26, A27 flipped in the same commit)

- test: tests/app_test.ts "U319 ..."
- red: `deno test ... --filter "/^U319 /" tests/` -> n/a: both passed on first run (U319's first run failed only on a missing SUPABASE_URL fixture, fixed in the test) (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: fd9939b7
- first-run pass: yes (U300, U319); mutants below
- notes: A26 and A27 were flipped from todo to Deno.test in this commit; they passed with routing from U283
- mutants for U300 and U319 (restored, tree clean): U319: `log: (line) => console.error(line)` -> `AssertionError: Values are not equal` (written is []). U300: `deps.log("x")` on OPTIONS at the original address -> `AssertionError: Values are not equal` (log lines ["x"]).

#### A26 and A27 acceptance flips

- test: tests/public_acceptance_test.ts "A26 ..." and "A27 ..." (todo -> Deno.test, bodies unchanged)
- red: recorded earlier as ignored todos (RUN_TODO red before routing existed); not re-run red here
- green: `deno test ... --filter "/^A26 /" tests/` and `"/^A27 /"` -> 1 passed each; full suite 357 passed, 0 failed, 11 ignored
- commit: fd9939b7 (with U300, U319); A25 flipped in f4c19da4
- first-run pass: n/a
- notes: A27 expects every log line from its run to be a public_refused line; that holds.

#### U295 original address answers 401 (FR-020), reads no body, caps at 413; spec 004 tests changed

- test: tests/app_test.ts "U295 ..."
- red: `deno test ... --filter "/^U295 /" tests/` -> AssertionError: status 200 vs 401 (U295), tripwire read (U296), 200 vs 401 (U297); U298 and U299 passed first run (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: 3006c899
- first-run pass: U298, U299: yes; mutants below
- notes: see the FR-020 change list in the entry below

#### U296 original address answers 401 (FR-020), reads no body, caps at 413; spec 004 tests changed

- test: tests/app_test.ts "U296 ..."
- red: `deno test ... --filter "/^U296 /" tests/` -> AssertionError: status 200 vs 401 (U295), tripwire read (U296), 200 vs 401 (U297); U298 and U299 passed first run (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: 3006c899
- first-run pass: U298, U299: yes; mutants below
- notes: see the FR-020 change list in the entry below

#### U297 original address answers 401 (FR-020), reads no body, caps at 413; spec 004 tests changed

- test: tests/app_test.ts "U297 ..."
- red: `deno test ... --filter "/^U297 /" tests/` -> AssertionError: status 200 vs 401 (U295), tripwire read (U296), 200 vs 401 (U297); U298 and U299 passed first run (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: 3006c899
- first-run pass: U298, U299: yes; mutants below
- notes: see the FR-020 change list in the entry below

#### U298 original address answers 401 (FR-020), reads no body, caps at 413; spec 004 tests changed

- test: tests/app_test.ts "U298 ..."
- red: `deno test ... --filter "/^U298 /" tests/` -> AssertionError: status 200 vs 401 (U295), tripwire read (U296), 200 vs 401 (U297); U298 and U299 passed first run (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: 3006c899
- first-run pass: U298, U299: yes; mutants below
- notes: see the FR-020 change list in the entry below

#### U299 original address answers 401 (FR-020), reads no body, caps at 413; spec 004 tests changed

- test: tests/app_test.ts "U299 ..."
- red: `deno test ... --filter "/^U299 /" tests/` -> AssertionError: status 200 vs 401 (U295), tripwire read (U296), 200 vs 401 (U297); U298 and U299 passed first run (1 failed)
- green: same command -> 1 passed; full suite 357 passed, 0 failed, 11 ignored
- commit: 3006c899
- first-run pass: U298, U299: yes; mutants below
- notes: see the FR-020 change list in the entry below

### FR-020 changes to spec 004 tests (cycle U295)

Each changed test names FR-020 (the original address now refuses with 401 instead of HTTP 200 and a JSON-RPC error). No changed test accepts anything the old one refused: every refusal check is now stricter (a 401 and the contract body, where the old check was a 200 and an error code).
- U181 (POST with no key gets the 200 envelope): removed, superseded by U295.
- U182 (envelope echoes the id): removed; no envelope exists any more (plan Design Notes). `extractJsonRpcId`, `readBodyText` and `unauthorizedResponse` were removed from lib/app.ts.
- U183 (GET wrong key gets the envelope): removed, superseded by U295 (GET is in its matrix).
- U184 (golden 200 response): removed, superseded by U286 and U295.
- U204 (wrong key on a non-setup-check path gets 200): removed, superseded by U295 (same paths and methods, plus the contract headers).
- U202: the no-key half now asserts 401 and the contract body; the with-key half is unchanged.
- U203: now asserts 401 and the contract body for POST setup-check with no key; the with-key half is unchanged.
- U185: asserts 401 and the parsed body equals `{"error":"Unauthorized: missing or invalid authentication."}` (was 200 and code -32001).
- U187, U188, U189: their shared `isRefused` helper now means "401 with the contract body" (was 200 with code -32001); the cases are unchanged.
- A22 (tests/acceptance_test.ts): asserts 401, `WWW-Authenticate: Bearer` and the body `{"error":...}`.
- mutants for U298 and U299 (restored, tree clean): U298: the original address also accepts a valid public key (`&& !await publicKeyAccepted(...)`) -> `AssertionError: Values are not equal` (status 200/503 instead of 401). U299: the original address serves an oversized body as an empty one instead of refusing it -> `AssertionError: Values are not equal` (413 expected).

#### U312 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U312 ..."
- red: `deno test ... --filter "/^U312 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change

#### U302 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U302 ..."
- red: `deno test ... --filter "/^U302 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change

#### U307 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U307 ..."
- red: `deno test ... --filter "/^U307 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change

#### U313 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U313 ..."
- red: `deno test ... --filter "/^U313 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change

#### U315 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U315 ..."
- red: `deno test ... --filter "/^U315 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change

#### U301 refuse batches at the public address; other behaviors already covered

- test: tests/app_test.ts "U301 ..."
- red: `deno test ... --filter "/^U301 /" tests/` -> AssertionError: status 200 vs 400 (U312 only; the others passed on first run) (1 failed)
- green: same command -> 1 passed; full suite 363 passed, 0 failed, 11 ignored
- commit: d9d5eb91
- first-run pass: U302, U307, U313, U315, U301: yes; mutants below
- notes: one commit; only U312 needed a code change
- mutants for the cycle d9d5eb91 (all restored, tree clean; each failed with `AssertionError: Values are not equal.`): U302: a module-level `seenOk ||=` that remembers an accepted key across requests. U307: `hideModelAddress: false` at the public address. U313: JSON arrays refused at the original address too. U315: the public body rewritten to give a notification an id (the call is then stored). U301: the setup check reply's `public_access` replaced by `{state:"off"}`.

#### A28 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A28 ..."
- red: `deno test ... --filter "/^A28 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A29 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A29 ..."
- red: `deno test ... --filter "/^A29 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A30 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A30 ..."
- red: `deno test ... --filter "/^A30 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A31 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A31 ..."
- red: `deno test ... --filter "/^A31 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A32 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A32 ..."
- red: `deno test ... --filter "/^A32 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A33 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A33 ..."
- red: `deno test ... --filter "/^A33 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A34 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A34 ..."
- red: `deno test ... --filter "/^A34 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A35 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A35 ..."
- red: `deno test ... --filter "/^A35 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A36 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A36 ..."
- red: `deno test ... --filter "/^A36 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### A38 flip ten acceptance tests green (tests/public_acceptance_test.ts)

- test: tests/app_test.ts "A38 ..."
- red: `deno test ... --filter "/^A38 /" tests/` -> n/a: recorded as ignored todos before routing existed; flipped now that routing is in place (1 failed)
- green: same command -> 1 passed; full suite 373 passed, 0 failed, 1 ignored
- commit: 4a26f4fb
- first-run pass: n/a (acceptance flips)
- notes: A37 stays a todo until logging exists; A38 must be re-run after logging lands (it also checks log lines)

#### U304 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "U304 ..."
- red: `deno test ... --filter "/^U304 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.

#### U305 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "U305 ..."
- red: `deno test ... --filter "/^U305 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.

#### U306 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "U306 ..."
- red: `deno test ... --filter "/^U306 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.

#### U314 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "U314 ..."
- red: `deno test ... --filter "/^U314 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.

#### U303 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "U303 ..."
- red: `deno test ... --filter "/^U303 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.

#### A37 log public saves and tool calls from the server side; flip A37; drop the todo import

- test: tests/app_test.ts "A37 ..."
- red: `deno test ... --filter "/^A37 /" tests/` -> AssertionError: Values are not equal (log lines [] vs expected) for U304, U305, U306, U314; U303 passed first run (1 failed)
- green: same command -> 1 passed; full suite ok | 379 passed | 0 failed (2s)
- commit: 6f50771b
- first-run pass: U303: yes; mutant below. A37: flipped, passes
- notes: tool-call lines are written by the server after it reads the whole reply itself (buffered, not teed): the client reply is rebuilt from that text, so a client that never reads or cancels cannot suppress the line (U314). Logged lines of A38 re-run green.
- mutant for U303 (restored, tree clean): a module-level `cachedOk ??=` remembering the first key decision -> `AssertionError: Values are not equal.`

## Phase 6 gates (integrator)

- T044 `keysMatch` reviewed by eye against FR-011 and research R6 (`lib/access.ts` at `c6b1e22d`). It returns false at once only for an unset or blank expected key and for a missing given key, neither of which depends on the key's content. Otherwise it hashes both values with SHA-256, then ORs the XOR of all 32 byte pairs with no early return and no length check. Equality is decided only after the loop. Mutant U220 (2 bytes compared) was killed at merge. No refactor needed; suite 379 green.
- README recheck after stream R: the statuses, bodies and log shapes match the code. "A method other than POST gets 405" covers `OPTIONS` with the key. The curl's `Accept` header is harmless (the app adds it when missing). No change.
- T045 `metadata.json` valid against `.github/metadata.schema.json` (ajv 2020).
- T046 markdownlint (`.github/.markdownlint.jsonc`): folder 0 issues, `specs/018-self-hosted-public-key/**` 0 issues.
- T047 README has Prerequisites, Steps, Expected Outcome and Troubleshooting; the `docs/05-tool-audit.md` link is present; relative links resolve.
- T048 no credential patterns in the changed files; no `.sql` or binary files changed; U195 (no bare imports) green over the new `lib/` files.
- T050 OB1 gate `ob1-gate-v2.yml` "Run review checks", run locally: base schema from `upstream/main`, `CHANGED_FILES = git diff --name-only upstream/main...HEAD` (37 files), `CONTRIB_DIRS = integrations/self-hosted-llm-mcp`, `PR_TITLE = "[integrations] Public access key for the self-hosted MCP server"`, `check-jsonschema` in a scratch venv. Result `failed=false`, 15 of 15 passed. (Without a title, only "PR format" fails, as expected.) Fork-ci strict: pass (T043).
- T051 scope: `git diff --stat 0e2512e7..HEAD` gives 22 files, all under `integrations/self-hosted-llm-mcp/`. The task's command, `contrib/mfelker/self-hosted-llm...HEAD`, also lists `recipes/work-operating-model-activation/*`. Those files come from upstream #453 (`1dd6f718`, already on `upstream/main`), which the base merge `0e2512e7` brought in as its first parent. They are not part of this change and won't be in the upstream PR.

## T049 audit (cold agent): FAIL

`tdd/verification.md` at `281aebee`.

- Counts: 125 behaviors (60 PROVEN, 64 LIKELY, 1 TEST_AFTER, 0 NO_TEST), 13 of 13 criteria covered end to end, 27 of 30 auditor mutants killed (M11 real; M16 and M17 equivalent).
- The auditor replayed all 88 stream commit and behavior pairs, and each matched the log's claim of a red or a first-run pass.
- It found 6 HIGH test smells or survivors and 1 TEST_AFTER. Remediation tasks are T059–T068.
- The integrator confirmed the two runtime claims with a probe: a 262,144-byte `sizedBody` gets 415 at both addresses, and `Bearer<key>` with no space gets 401 today but no test sends it.
- The mutant list is kept at `tdd/mutants.json`.

## T065: U241's mutant (F7)

U241 passed on its first run; its cycle entry above says "no mutant". The audit's mutant M13 makes the original address also accept the public key, and it is killed by U241 (`tdd/verification.md`, Mutation results). That is U241's recorded mutant from here on.

## T067: corrections and accepted exceptions (F8, F9, F10, F15, F17, F18)

This log is append only, so these correct the entries above instead of editing them.

**Corrections to stream R's entries (F10).**

- The entries for A25 and A28–A36 and A38 say `- test: tests/app_test.ts "A… ..."`. The tests are in `tests/public_acceptance_test.ts`, as their headings say.
- Several stream R first-run passes end their `red:` line with "(1 failed)". For a first-run pass there was no failing run; the `first-run pass:` line and its mutant are the evidence.
- U283's red: the entry says "status 401 vs 200". Replayed (test from `e49b52a9`, code from its parent), it fails with `TypeError: Cannot read properties of undefined (reading 'tools')`, because the 401 reply has no `result`. It is a red for the same reason, worded differently.

**Accepted exceptions, with reasons.**

- **F8: generic red lines for 14 stream K behaviors.** The lines for U208, U210, U216, U308, U309, U217, U221, U224, U225, U310, U228, U229, U230 and U236 were written after the fact. The auditor and the integrator both replayed the reds against the parent code, and they are real. The evidence lives in those replays, not in the lines.
- **F9: the original address's 413 branch landed in `e49b52a9` (U283), before U299 (`3006c899`).** U299 is graded on that basis. The re-applied mutant at merge (body read without a limit) is killed by U299.
- **F15: U267 pins the SDK's unknown-tool text; U283 pins its capability keys.** These are the observable replies of the pinned SDK 1.24.3. A changed SDK version should make them fail.
- **F17: eager tests (U267, U304, U271, U275).** Each holds one row of the test list, whose row lists several cases on purpose. Splitting them would renumber DONE rows.
- F18, global patching in U319 and A38: Both patch `console` and `Deno.env`. Deno runs the tests in one file one after another (the folder doesn't use `--parallel`), and both restore in `finally`.

## TDD remediation stream (T059–T064, T066), merged

Integrator check: 10 commits, tests only (5 test files, no `lib/` change), each 379 passed alone; trailers on every commit. Mutants re-applied by the integrator and killed by the named test: `BODY_LIMIT_BYTES = 262143` (U293b, U299), M25 log only 401 (U294), M11 `bearer *` (U232), `publicKeyAccepted` without the state check (U238), `refuse()` without `deps.log` (A27, A38). `deno fmt --check` reports 20 of 22 test files unformatted both before and after (the folder doesn't use `deno fmt`); not a finding. As expected for strengthening after an audit, these grade TEST_AFTER.

### Stream remed: test strengthening (T059-T066), tests only, no lib/ change

Every fix passed against the current code first (no real bug found). Each mutant was applied on a clean tree, confirmed in the diff, run alone (1 failed), then restored; `git status --short` empty after each. Full suite after each commit: 379 passed, 0 failed.

#### F1 U293b, U299 (T059) - commit 12e731af

- change: the at-limit body is a real tools/list message with a `pad` param, exactly 262,144 bytes (length checked with TextEncoder), content-type application/json; assert 200, id 1 and a tool list. (A top-level `pad` field gave 400, since the SDK schema is strict; so the padding is in params.)
- mutant: lib/body_limit.ts `BODY_LIMIT_BYTES = 262144` -> `262143`
- failure: U293b and U299 both `Values are not equal: at the limit` (1 failed each)

#### F2 U294 (T060) - commit b439135b

- change: no `continue`; a table of cases each asserts its status, then `cap.lines` equal to the literal line for 400, 401, 404, 405 or 413; ends by asserting all five statuses were seen.
- mutant M25: lib/app.ts `refuse()` logs only when `status === 401`
- failure: `Values are not equal: POST /public right key` (1 failed)

#### F3 U238 (T061) - commit f619c604

- change: every case sends exactly the configured value: same as original key, 31 characters, a space inside, short original key. Asserts the state is misconfigured and the Authorization header carries the value, and a positive control (right key accepted when on). Unset, empty and non-ASCII values cannot be sent; stated in a comment.
- mutant: `publicKeyAccepted` skips the state check when the value is `^[\x21-\x7e]+$`
- failure: `Values are not equal: same as the original key` (1 failed)

#### F6 U232 (T064) - commit d4759c1e

- change: adds `Bearer${PUBLIC_KEY}` (no separator).
- mutant M11: `/^bearer +(.*)$/i` -> `/^bearer *(.*)$/i`
- failure: `Values are not equal: Bearerf9e8...` (1 failed)

#### F4 U315, A27 (T062) - commit 2c3390b1

- change: U315 asserts status 202 and `cap.lines` equal to `[]`; A27 adds `cap.lines` equal to the three literal 401 lines (the old `every` check stays).
- mutant: `refuse()` drops `deps.log`: A27 `Values are not equal.` (1 failed). U315 shown failing with a wrong expected status (401 for 202): `Values are not equal.`
- restored.

#### F5 U307 (T063) - commit 04731d45

- change: expects the literal "Error: The embedding model server at [model server] answered HTTP 500: boom".
- mutant: lib/tools.ts `.join("[model server]")` -> `.join("[model]")`
- failure: `Values are not equal.` (1 failed)

#### F11 U285 (T066) - commit 7edab93d

- change: each case carries its status (200, 401, 401, 404, 405, 405, 413), asserted before the header check.
- proof (wrong expected value): `405 OPTIONS` expected 200 -> `Values are not equal: 405 OPTIONS` (1 failed)

#### F11 A38 (T066) - commit 42382df0

- change: each request carries its status (200 x3, 401 x5, 404 x2, 405, 413, 400); asserts the exact 13 log lines (saved line with the stored id, two tool-call lines, ten refusals). The old `length > 0` and sweeps stay.
- mutant: `refuse()` drops `deps.log`: `Values are not equal.` (1 failed). Wrong status (GET expected 200): `Values are not equal: GET`.

#### F12, F13 U278, U282 (T066) - commit 5f03c109

- change: U278 asserts the seven check ids with `ok: true`, replacing `every`; U282 expects `timeout_ms: 60000`.
- mutants: lib/setup_check.ts drops the `config` check: U278 `Values are not equal: equal keys`; lib/config.ts default timeout 60000 -> 30000: U282 `Values are not equal.`

#### F14, F16, F19 U314, U300, H23, H24 (T066) - commit 8feac92d

- change: U314 polls up to 2 s for two log lines instead of sleeping 50 ms; U300's loop sends `/other` and is labelled `/other`; H23 pins SPACED_KEY and NON_ASCII_KEY lengths to 40; H24 pins the three model settings to their literals.
- proof: U314 mutant (`onSaved` does not log): `Values are not equal.` after the 2 s bound (1 failed); U300 wrong status 204, H23 wrong length 41, H24 wrong chat model: each `Values are not equal.` (1 failed).
- notes: `deno fmt --check` reports two unformatted test files; not changed by this stream (lint is clean).

## T068 re-audit: PASS_WITH_GAPS

The re-audit is in `tdd/verification.md` under "Re-audit (T068)".

- Findings 1–7 are all cleared, each by its named test failing alone under its named mutant. M11 is now killed by U232 and M25 by U294 itself.
- No `lib/` change and no loosened test.
- The strengthening grades TEST_AFTER, as expected.

Closed by the integrator after the re-audit, so no further audit round is needed ([cap-tdd-audit-rounds]):

- F16, the rest of it, accepted: U253 repeats U252, and U300's `OPTIONS` half repeats spec 004's U180. Each stays because it pins its own row of the test list, and removing either would drop a DONE row's test.
- `tdd/mutants.json`: M11's test name updated to U232's new name ("… no separator …"), so the committed list runs M11 instead of reporting "could not run".
- The `tdd/test-list.md` row for U238 now says what the test covers since T061: the misconfigured states. The `off` cases can't carry the configured value, and U231 and U286 cover them.
- LOW findings 20–22 are unchanged. They are outside the remediation's scope and left as recorded.

## T052 live check and T053

- T052 passed on the pinned self-hosted stack. Evidence is in `evidence/selfhosted/README.md`.
- From it, the README gained the measured result and the runtime's `[Info]` log prefix (`17f83445`, code branch). Tests are still 379 passed.
- T053: build decisions are appended to `upstream-pr-notes.md`.

## Code review fixes (`/code-review high`, 2026-12-17)

The owner ran `/code-review high` on `contrib/mfelker/self-hosted-public-key` at `17f83445`. It found two problems, both checked against the code.

1. **FR-027 leak.** Model errors could name the server in another form. Deno's fetch error has the URL with the host lowercased, and a server's reply is cut at 200 characters.
2. **FR-025 gap.** A store that throws after the upsert would skip `onSaved`.

The owner chose to fix both before landing.

### U321 hide the model server's address in any form

- test: `tests/tools_test.ts` "U321 …"
- first red, for the wrong reason (a test bug, not recorded as the red): the fake fetch also lowercases the host, so the route registered with the mixed-case base never matched. The fake's own "no route" message showed the lowercased address leaking. The route was fixed.
- red: `--filter "/^U321 /"`: `Values are not equal`. Actual `… could not be reached: error sending request for url (http://macbook-pro.local:11434/v1/embeddings): client error (Connect)`, expected `… url ([model server]) …` (1 failed).
- green: 1 passed; full suite 380 passed.
- design: the fix wraps the model client when `hideModelAddress` is set. Only a model failure's message has its URLs and the servers' host names blanked, in any case. Redaction runs over every reply, including search results and `fetch`'s citation URL, so blanking URLs there would have wiped links inside saved thoughts. The test pins that a thought's own URL comes back untouched.
- commit: `c6e490f9`
- mutants, each killed by U321 alone:
  - URLs only (no host names): `connect to MACBOOK-PRO.LOCAL refused` leaks;
  - host names only (no URL blanking);
  - URLs blanked over the whole reply (over-broad): the thought's URL is lost.
  - One first attempt at the URLs-only mutant didn't compile and proved nothing. It was redone.

### U322 a store that throws after the upsert still reports the save

- test: `tests/tools_test.ts` "U322 …" (`setEmbedding` rejects; and `setEmbedding` fails, then `readBack` rejects)
- red: `--filter "/^U322 /"`: `Values are not equal: setEmbedding`. Actual `[]`, expected `["t-1"]` (1 failed).
- green: 1 passed; full suite 381 passed. One intermediate run, never committed, had 36 failures: a text replacement turned `reportSaved` into a call to itself. It was fixed before the commit.
- design: an `unreported` ID is set after the upsert stores the row. It is cleared when the save is reported or the row is removed again, and reported from the error handler if still set. So the save is reported at most once.
- commit: `ec4271b9`
- mutant: no `reportSaved` in the error handler; killed by U322.

### Gates after the fixes

381 passed, 0 ignored; `deno lint` clean; fork-ci strict pass; OB1 gate `failed=false`, 15 of 15; scope 0e2512e7..HEAD all under `integrations/self-hosted-llm-mcp/`. The live check isn't repeated: both fixes are in error paths it didn't exercise, and the README's description (model addresses blanked at the public address) is unchanged.
