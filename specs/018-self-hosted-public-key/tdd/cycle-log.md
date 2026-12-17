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
