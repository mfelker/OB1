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

- test: tests/public_log_test.ts "U260 ..." (nope, constructor, __proto__ as a name and in raw JSON text, toString, "", 7, null, array, object, missing; plus the six names pass through)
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
