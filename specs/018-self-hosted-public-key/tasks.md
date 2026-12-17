---

description: "Tasks for the public access key of the self-hosted MCP server (spec 018), built test-first by an integrator and Sonnet-class streams"
---

# Tasks: Public access key for the self-hosted MCP server

**Input**: Design documents from `specs/018-self-hosted-public-key/`

**Prerequisites**: plan.md, spec.md (US1–US3, FR-001–FR-025, SC-001–SC-005, edge cases), research.md (R1–R9), data-model.md, contracts/public-address.md, contracts/setup-check.md, contracts/log-lines.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV, upstream-bound lane: red-green-refactor). This feature runs through the installed spec-kit-tdd loop:

- `tdd/test-list.md` (written by the `after_tasks` hook, `tdd.plan`) holds every behavior: A25–A38 outer, U208–U320 inner (after the security review, spec Q5–Q8). Its behavior markers `[U#]`/`[A#]` are on the tasks below. **Never tick a marked task by hand.** The integrator ticks it when all of its behaviors are `DONE`.
- One behavior per cycle:
  1. Write the test first. Name it with its behavior id prefix (`"U208 …"`, `"A25 …"`).
  2. **Watch it fail for the right reason**, and record the decisive failure line.
  3. Make the smallest change that turns it green.
  4. Run the full suite.
  5. Refactor.
- Never commit on red. Commit at green, test and implementation together, one cycle per commit. Never weaken a test.
- A test that passes on its first run gets a deliberate mutant, and that is recorded.
- **Existing tests that change on purpose** are listed in the test list's "Existing tests that change on purpose" table, each with its reason (FR-020 or FR-022) and the cycle it belongs to. A changed test must never accept something the old one refused.
- **Streams run `deno test` directly in their own worktree**, from `integrations/self-hosted-llm-mcp/`:
  - single: `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read --filter "/^<id> /" tests/`. The slashes are required. Without them Deno treats the filter as a literal substring, so `"^U7 "` matches **zero tests and still exits ok**. Every single run must report exactly `1 passed` or `1 failed`. A run with `0 passed | 0 failed` proves nothing and must not be recorded.
  - full: `deno task test` (the same flags, no filter).

  These are fork-ci's flags: **no `--allow-net`**, so the database and model server are always the injected fakes. Streams never use `tdd.mjs`, which resolves the plan's Worktree `W` rather than the stream's tree. The integrator uses the profile commands in `W`.

**Single writers**:

- `tasks.md`, `tdd/test-list.md` and `tdd/cycle-log.md` live only in the spec worktree (`S`), never on a `contrib/` branch (Principle V). Only the integrator (the main session) edits them.
- Each stream appends its cycle entries to **`S/specs/018-self-hosted-public-key/tdd/cycle-log.d/<stream>.md`**, an absolute path outside its worktree. That is the only `S` file a stream writes. It reports which behaviors are `DONE`.

**Stream agents**: each stream is one Sonnet subagent (`Agent` with `model: "sonnet"`). Its brief contains:

- its worktree, branch, task IDs and behavior ids
- the TDD rules above, the single-writer rule and the **Seams** section
- the contract, data-model and research sections its tasks cite
- the [fork-feature-pipeline] pitfalls that apply: surgical mutants confirmed by grep, full `npm:`/`jsr:` specifiers, no state kept between requests, whole-output comparisons instead of "does not contain"

A stream edits only the files listed for it in the ownership table. It never edits `lib/types.ts` or `tests/helpers/*`. If a seam must change, the stream stops and reports to the integrator.

**Rules every stream brief must repeat**:

- **Working directory**: the shell resets after every tool call. Start every command with `cd <stream worktree>/integrations/self-hosted-llm-mcp &&`, or use `git -C <stream worktree>`. **Never run git in `S`.** The stream writes its `cycle-log.d/<stream>.md` with the file tools and never stages or commits it.
- **Design documents are read-only, at absolute paths**: the stream worktree has no `specs/`. Every citation here (`data-model.md` …, `contracts/…`, `research.md` R…, `tdd/test-list.md`) means `S/specs/018-self-hosted-public-key/<file>`.
- **Commit messages**: `[integrations] <behavior id>: <short description>`, ending with the session's `Co-Authored-By` trailer. These commits go into the upstream PR, so a stream branch never uses `[fork]`.
- **No live services, no secrets**: never call a real endpoint and never write a real key. Test keys are the fixed placeholders in `tests/helpers/keys.ts`.
- **Contracts state behavior, not implementation**: build only what a failing test demands. Nothing in a stream reads `Deno.env` directly; settings come through `deps.getEnv`.

## Path Conventions

- `S` = `/Users/mfelker/Projects/ob1/.worktrees/spec-018-self-hosted-public-key`: the spec worktree on `fork/spec-018-self-hosted-public-key`. Every `/speckit-*` command and every `specs/` edit happens here.
- `W` = `/Users/mfelker/Projects/ob1/.worktrees/contrib-self-hosted-public-key`: the code worktree on `contrib/mfelker/self-hosted-public-key`, stacked on `contrib/mfelker/self-hosted-llm` (base merge `0e2512e7`, 253 tests). It is the only branch that becomes the upstream PR.
- `F` = `W/integrations/self-hosted-llm-mcp`: the contribution folder. **Inside a stream, `F` means that stream's own copy**: `/Users/mfelker/Projects/ob1/.worktrees/spk-<stream>/integrations/self-hosted-llm-mcp`.
- Stream worktrees: `/Users/mfelker/Projects/ob1/.worktrees/spk-<stream>` on local branches `contrib/mfelker/self-hosted-public-key-<stream>`, cut from `contrib/mfelker/self-hosted-public-key` after Phase 2. Use a hyphen, never `/<stream>`: a ref can't be both a branch and a directory.

## Streams and file ownership

All paths are relative to `F`.

| Stream | Worktree | Wave | Owns (and only these) |
|--------|----------|------|------------------------|
| Integrator | `W` | 0, merges, live check | `lib/types.ts`, the throwing stubs it writes in Phase 2, `tests/helpers/*`, `tests/public_acceptance_test.ts` (writes the todos; stream R flips them), the fixture `KEY` constants (T005), `index.ts` (unchanged unless a seam needs it) |
| K: keys and addresses | `spk-access` | 1 | `lib/access.ts`, `tests/access_test.ts` |
| B: body limit and log lines | `spk-bodylog` | 1 | `lib/body_limit.ts`, `lib/public_log.ts`, `tests/body_limit_test.ts`, `tests/public_log_test.ts` |
| S: setup check and tools | `spk-tools` | 1 | `lib/setup_check.ts`, `lib/tools.ts`, `tests/setup_check_test.ts`, `tests/tools_test.ts` |
| D: docs | `spk-docs` | 1 | `README.md`, `metadata.json` |
| R: routing | `spk-routing` | 2, after K, B and S merge | `lib/app.ts`, `tests/app_test.ts`, test A22 in `tests/acceptance_test.ts` (only that test); flips the `[A#]` todos in `tests/public_acceptance_test.ts` (the only shared file, flipped by R alone) |

## Seams (written by the integrator in T004–T005, frozen during the waves)

The seams fix names and data shapes only. Behavior comes from the tests.

- `lib/types.ts`:
  - `Deps` gains `log: (line: string) => void` and `now: () => Date`. `productionDeps()` in `lib/app.ts` passes `console.log` and `() => new Date()`. Existing test deps get a no-op `log` and a fixed `now` through one helper, so no existing assertion changes for this.
  - `ToolName = "search" | "fetch" | "search_thoughts" | "list_thoughts" | "thought_stats" | "capture_thought"`
  - `AddressKind = "public" | "lookalike" | "original"` (data-model.md "Address kinds")
  - `PublicAccessState = { state: "off" } | { state: "on" } | { state: "misconfigured"; reason: string }` (data-model.md "Public access state", contracts/setup-check.md reasons)
  - `ToolCallEvent = { tool: ToolName | "unknown"; ok: boolean }` (contracts/log-lines.md; the saved ID has its own line, spec Q5)
  - `BodyResult = { ok: true; text: string } | { ok: false; status: 413 }`
- Throwing stubs (`throw new Error("not implemented")`), each filled by its stream:
  - `lib/access.ts`: `classifyPath(pathname: string): AddressKind`; `publicAccessState(getEnv): PublicAccessState`; `keysMatch(given: string | null, expected: string | undefined): Promise<boolean>`; `publicKeyAccepted(request: Request, getEnv): Promise<boolean>`; `originalKeyAccepted(request: Request, getEnv): Promise<boolean>`
  - `lib/body_limit.ts`: `BODY_LIMIT_BYTES = 262144`; `readBounded(request: Request, limit = BODY_LIMIT_BYTES): Promise<BodyResult>`
  - `lib/public_log.ts`: `refusedLine(status: 400 | 401 | 404 | 405 | 413, now: Date): string`; `savedLine(thoughtId: string, now: Date): string`; `toolCallLine(event: ToolCallEvent, now: Date): string`; `toolCallEvents(requestText: string, replyText: string | null, replyContentType: string | null): ToolCallEvent[]`
  - `lib/tools.ts`: `PUBLIC_TOOLS: readonly ToolName[]` (left empty by the integrator; stream S fills it test-first), and `buildServer(deps, options?: { tools?: readonly ToolName[]; onSaved?: (thoughtId: string) => void; hideModelAddress?: boolean })`. With no options it behaves exactly as today.
  - `lib/app.ts`: `createApp(deps, options?: { publicTools?: readonly ToolName[] })`, defaulting to `PUBLIC_TOOLS`, so a test can prove the list is applied (U283).
- `tests/helpers/` (integrator):
  - `keys.ts`: placeholder keys: `ORIGINAL_KEY` and `PUBLIC_KEY` (each 64 hex characters, different), `SHORT_KEY` (31 characters), `SPACED_KEY`, `NON_ASCII_KEY`, the digest-prefix pair for U220, and `envWith(overrides)`, which builds a `getEnv` over the existing test settings.
  - `requests.ts`:
    - `tripwireBody()`: a `ReadableStream` whose `pull` records the read and makes the test fail. `bodyWasRead()` reports it.
    - `sizedBody(bytes, { statedLength?: number | "none", chunk?: number })`: the body is streamed in chunks and records how many bytes were pulled.
    - `publicRequest(opts)` and `originalRequest(opts)`: build a `Request` to `FUNCTION_URL/public` or `FUNCTION_URL` with a method, headers, `?key=` and a body.
  - `log.ts`: `captureLog()` returns `{ log, lines }` for `Deps.log`, and a fixed `now`.
  - A self-check in `tests/helpers/helpers_test.ts` proves the tripwire fires when read and stays quiet when not, and that `sizedBody` with `statedLength: "none"` sends no `content-length`.

---

## Phase 1: Setup (integrator, in `S` then `W`)

**Purpose**: a current base and the test list.

- [x] T001 In `W`, confirm the branch is still right:
  1. `git -C W status --short` is empty, and `git -C W log --oneline -1` is `0e2512e7`.
  2. `git -C W fetch origin upstream`. Compare `contrib/mfelker/self-hosted-llm` with the head of upstream PR #533 (`gh pr view 533 -R NateBJones-Projects/OB1 --json headRefOid,state`). If #533 changed or merged, stop and ask the owner before bringing the change in (plan Risks).
  3. From `F`: `deno task test` reports 253 passed, 0 failed.
- [x] T002 In `S`, confirm `specs/018-self-hosted-public-key/tdd/test-list.md` and the baseline `tdd/cycle-log.md` exist. Create `specs/018-self-hosted-public-key/tdd/cycle-log.d/.gitkeep`, then commit in `S` (`[fork] Spec 018: tasks and test list`).
- [x] T003 Owner question, asked on its own: streams or one sequential loop? Recommend the plan here: K, B, S and D in wave 1, then R in wave 2. The alternative is the integrator running every cycle alone on Opus: slower, but no merges, and fewer first-run passes. Record the answer in the cycle log's notes, and in `S/specs/018-self-hosted-public-key/upstream-pr-notes.md` only if it affects the PR. Commit in `S`.

---

## Phase 2: Foundational (integrator, blocking)

**Purpose**: the seams, the helpers and the outer-loop todos.

- [x] T004 Write the seams in `F/lib/types.ts` and the throwing stubs in `F/lib/access.ts`, `F/lib/body_limit.ts` and `F/lib/public_log.ts`. Add the `options` parameter and an empty `PUBLIC_TOOLS` to `F/lib/tools.ts`, and `log`/`now` to `productionDeps()` in `F/lib/app.ts`, with no change in behavior. `deno check` and `deno task test` pass (253, U195 included). Commit `[integrations] Public key seams`.
- [x] T005 Write `F/tests/helpers/keys.ts`, `F/tests/helpers/requests.ts` and `F/tests/helpers/log.ts` as listed under **Seams**, with the self-check in `F/tests/helpers/helpers_test.ts`. Run the self-check and record its red (the helpers missing) and green. In the same commit, change the fixture `KEY = "test-key"` in `F/tests/app_test.ts` and `F/tests/acceptance_test.ts` to a 64-character placeholder, with no assertion changed, so FR-022's warning never appears in tests that expect no warnings (A19; test list "Existing tests that change on purpose"). The suite stays at 253 passed. Commit `[integrations] Test helpers for the public address`.
- [x] T006 [A25] [A26] [A27] [A28] [A29] [A30] [A31] [A32] [A33] [A34] [A35] [A36] [A37] [A38] Outer loop first: write `F/tests/public_acceptance_test.ts` with one `todo(...)` test per row A25–A38 of the test list (US1 1–3, US2 1–6, US3 1–4, SC-005). Each drives `createApp(deps).fetch` with `FakeStore`, `FakeFetch`, `captureLog()` and the request helpers. Run `RUN_TODO=1 deno test --node-modules-dir=none --no-prompt --allow-env --allow-read tests/public_acceptance_test.ts` and record each red. A "not implemented" from a stub counts only if it is the stub that scenario needs. Commit with the todos ignored. The suite stays green.
- [x] T007 Fork-ci proof: from `W`'s root, `node S/.fork/ci/bin/run-folder.mjs --path integrations/self-hosted-llm-mcp --mode strict --origin fork --out "$TMPDIR/spk-r.json"`. The deno runtime is detected and passes with the todos ignored. If the runner can't reach `S/.fork`, use `/Users/mfelker/Projects/ob1/.fork/ci/bin/run-folder.mjs`.
- [x] T008 Cut the wave 1 stream worktrees from `contrib/mfelker/self-hosted-public-key` (after T004–T007 are committed): `spk-access`, `spk-bodylog`, `spk-tools`, `spk-docs`.

**Checkpoint**: seams, helpers and todos are committed, and the suite is green with the todos ignored. Wave 1 can start.

---

## Phase 3: User Story 1 - Use my self-hosted brain from my phone (Priority: P1) 🎯 MVP

**Goal**: with a public key set, `POST F/public` with only `Authorization: Bearer <public key>` lists the six tools, saves a thought and finds it, in the same brain as the original address.

**Independent Test**: A25–A27 run green.

### Stream K: keys and addresses (`spk-access`, wave 1)

- [x] T009 [P] [US1] [U208] [U209] [U210] [U211] [U212] [U213] [U214] [U215] [U216] [U308] [U309] `classifyPath` in `F/lib/access.ts`, tests in `F/tests/access_test.ts` (FR-001, FR-023, data-model.md "Address kinds", research R2, spec Q7).
- [x] T010 [P] [US1] [U217] [U218] [U219] [U220] `keysMatch` in `F/lib/access.ts` (FR-011, research R6). FR-011 itself is checked by review (T044), not by timing.
- [x] T011 [P] [US1] [U221] [U222] [U223] [U224] [U225] [U226] [U227] [U310] `publicAccessState` in `F/lib/access.ts` (FR-003, FR-006, data-model.md "Public access state", contracts/setup-check.md reasons and their order).
- [x] T012 [P] [US1] [U228] [U229] [U230] `publicKeyAccepted`, the accepting half, in `F/lib/access.ts` (FR-002, edge cases).

### Stream S: tools (`spk-tools`, wave 1)

- [x] T013 [P] [US1] [U265] [U266] [U267] `PUBLIC_TOOLS` and the `tools` option in `F/lib/tools.ts`, tests in `F/tests/tools_test.ts` (FR-007).
- [x] T014 [P] [US1] [U268] FR-018 in `F/tests/tools_test.ts`: a public-options capture stores the same row as one without options.

### Stream R: routing (`spk-routing`, wave 2)

- [x] T015 [US1] [U283] [U284] [U285] Public route in `F/lib/app.ts`, tests in `F/tests/app_test.ts` (FR-001, FR-002, FR-007, FR-015).
- [x] T016 [US1] [U300] [U319] Compatibility in `F/tests/app_test.ts` (FR-019, SC-004): OPTIONS unchanged and no log line at the original address; `productionDeps()` wires `log` and `now`; U186 and U187's with-key halves stay green unchanged.
- [x] T017 [US1] [A25] [A26] [A27] Flip the US1 todos in `F/tests/public_acceptance_test.ts` to `Deno.test` in the commits that turn them green. Story 1 isn't complete until all three are green.

**Checkpoint**: Story 1 works through the public address, but isn't safe to ship without Story 2 (spec US2 "Why this priority").

---

## Phase 4: User Story 2 - Strangers get nothing (Priority: P1)

**Goal**: every bad request to the public address, a look-alike, or the original address is refused with its stated status, decided from the headers alone where the key is wrong, with the body untouched and no database or model call.

**Independent Test**: A28–A33 run green.

### Stream K: keys and addresses (`spk-access`, wave 1)

- [x] T018 [P] [US2] [U231] [U232] [U233] [U234] [U235] [U236] [U237] [U238] [U320] `publicKeyAccepted`, the refusing half, in `F/lib/access.ts` (FR-002, FR-004, FR-006, FR-010, edge cases, research R4).
- [x] T019 [P] [US2] [U239] [U318] [U240] [U241] [U242] [U243] `originalKeyAccepted` in `F/lib/access.ts` (FR-005, FR-011, FR-019).

### Stream B: body limit and log lines (`spk-bodylog`, wave 1)

- [x] T020 [P] [US2] [U244] [U245] [U246] [U247] [U248] [U249] [U250] [U251] `readBounded` in `F/lib/body_limit.ts`, tests in `F/tests/body_limit_test.ts` (FR-012, FR-021, research R3).
- [x] T021 [P] [US2] [U252] [U253] `refusedLine` in `F/lib/public_log.ts`, tests in `F/tests/public_log_test.ts` (FR-016, contracts/log-lines.md).

### Stream R: routing (`spk-routing`, wave 2)

- [x] T022 [US2] [U286] [U287] [U288] [U294] The 401 at the public address in `F/lib/app.ts` (FR-008, FR-009, FR-010, FR-016, research R5).
- [x] T023 [US2] [U290] [U291] Look-alikes in `F/lib/app.ts` (FR-014, FR-023).
- [x] T024 [US2] [U289] [U292] [U293] Method and size at the public address in `F/lib/app.ts` (FR-012, FR-013, edge cases).
- [x] T025 [US2] [U295] [U296] [U297] [U298] [U299] The original address in `F/lib/app.ts` (FR-005, FR-020, FR-021, edge case 8). In U295's cycle, change the spec 004 tests the test list names (U181–U185, U187–U189, U202–U204 in `F/tests/app_test.ts`; A22 in `F/tests/acceptance_test.ts`) exactly as its table says, naming FR-020 in the cycle log. `extractJsonRpcId` and `readBodyText` are removed (plan Design Notes).
- [x] T026 [US2] [U302] Every request on its own (FR-024), in `F/tests/app_test.ts`.
- [x] T027 [US2] [U307] Model server down during a public call (edge case 10), in `F/tests/app_test.ts`.
- [x] T058 [US2] [U312] [U313] [U315] Batches in `F/lib/app.ts` (FR-026, spec Q5): a JSON array at the public address gets 400 after the key, path, method and size checks, with nothing run; the original address still serves batches; a `tools/call` sent as a notification stores nothing.
- [x] T028 [US2] [A28] [A29] [A30] [A31] [A32] [A33] Flip the US2 todos in `F/tests/public_acceptance_test.ts`. Story 2 isn't complete until all six are green.

**Checkpoint**: Stories 1 and 2 together are the shippable MVP.

---

## Phase 5: User Story 3 - Turn public access off or change its key without touching the original key (Priority: P2)

**Goal**: changing or clearing `MCP_PUBLIC_ACCESS_KEY` takes effect on the next request; the setup check shows the state; the log shows each accepted public tool call without content.

**Independent Test**: A34–A38 run green.

### Stream S: setup check and tools (`spk-tools`, wave 1)

- [x] T029 [P] [US3] [U276] [U277] [U278] [U279] [U282] `public_access` in the setup report, `F/lib/setup_check.ts`, tests in `F/tests/setup_check_test.ts` (FR-017, contracts/setup-check.md).
- [x] T030 [P] [US3] [U280] [U281] [U311] `weak_access_key` warning in `F/lib/setup_check.ts` (FR-022), also when the model settings are incomplete (contracts/setup-check.md).
- [x] T031 [P] [US3] [U269] [U317] The public key is blanked out of tool replies, and with `hideModelAddress` the model server addresses too, in `F/lib/tools.ts` (research R8, SC-005, FR-027, spec Q6). No change to `lib/model_client.ts`.
- [x] T032 [P] [US3] [U270] [U271] [U272] [U273] [U274] [U275] `onSaved` in `F/lib/tools.ts` (FR-025, research R7 "Saved ID rule", spec Q5: called when the thought is stored, before the reply).

### Stream B: log lines (`spk-bodylog`, wave 1)

- [x] T033 [P] [US3] [U254] [U255] `toolCallLine` and `savedLine` in `F/lib/public_log.ts` (FR-025, contracts/log-lines.md).
- [x] T034 [P] [US3] [U256] [U257] [U258] [U259] [U260] [U262] [U264] `toolCallEvents` in `F/lib/public_log.ts` (FR-025, research R7). U261 and U263 are DROPPED (spec Q5).

### Stream R: routing (`spk-routing`, wave 2)

- [x] T035 [US3] [U301] [U303] Settings read on every request, and the 503 setup check for a misconfigured key, in `F/lib/app.ts` (FR-003, FR-006, FR-017, FR-024, SC-003).
- [x] T036 [US3] [U304] [U305] [U306] [U314] The two log lines in `F/lib/app.ts` (FR-025, research R7, plan Risks, spec Q5): `public_thought_saved` from `onSaved` at the moment of storing, `public_tool_call` once the reply is complete or has failed, read by the server itself so a client that never reads it can't suppress the line.
- [x] T037 [US3] [A38] SC-005 sweep: flip A38 in `F/tests/public_acceptance_test.ts`.
- [x] T038 [US3] [A34] [A35] [A36] [A37] Flip the US3 todos in `F/tests/public_acceptance_test.ts`. Story 3 isn't complete until all four are green.

### Stream D: docs (`spk-docs`, wave 1)

- [x] T039 [P] [US3] `F/README.md` (spec README Contract): the public address and `MCP_PUBLIC_ACCESS_KEY`; making a key with `openssl rand -hex 32`; checking it with the setup check; confirming from outside that no key gets 401; changing or clearing the key, and that a Claude connector must be removed and re-added after a change; expose only `/public`; `?key=` at the original address is a known weakness; keep Claude's approval prompt on for saves; reading the two log lines; don't deploy the function under the name `public` (research R2); a 401 now replaces the old HTTP 200 at the original address; the Accepted Risks list; troubleshooting for a platform 503 on a cut-off upload; which setup was measured (pinned `self-hosted/v0.8.5`), and that Supabase Cloud's path handling is unmeasured; batches are refused at `/public`; a short `MCP_ACCESS_KEY` blocks public access; limit Docker log size and keep the logs, since strangers can flood them and rotate evidence away; a logged `thought_id` may be an existing thought whose metadata was refreshed, so check `created_at` before removing it; how to remove planted thoughts by ID (no tool deletes); Claude's approval prompt guards saves, not reads. Keep the required sections and the `docs/05-tool-audit.md` link.
- [x] T040 [P] [US3] `F/metadata.json`: bump the version and the updated date; it validates against `W/.github/metadata.schema.json`.

### Integration (integrator)

- [x] T041 Merge each wave 1 stream into `W` only after verifying it (the [fork-feature-pipeline] recipe): each commit passes `deno task test` in a throwaway detached worktree; `git diff --name-only` touches only its owned files; every commit has its trailers; one red per task replayed (the test from its commit, the code from the parent); one recorded mutant re-applied on a copy, confirmed by grep, and killed. Merge `--no-ff`, then fold its `cycle-log.d/<stream>.md` into `tdd/cycle-log.md` and set its rows `DONE`.
- [x] T042 Cut `spk-routing` from `W` after K, B and S are merged, and run stream R (T015–T017, T022–T028, T058, T035–T038). Verify and merge it the same way.
- [x] T043 With every todo flipped, `RUN_TODO` unset: `deno task test` in `W` passes with no ignored test, and fork-ci's runner (T007's command) passes. Tick every task whose markers are all `DONE`.

**Checkpoint**: all three stories work against the fakes.

---

## Phase 6: Gates, live check and landing (integrator)

- [x] T044 Refactor with tests green. Review `keysMatch` by eye against FR-011 and research R6 (SHA-256 of both, all 32 bytes, no early return, no length check), and record the review in `tdd/cycle-log.md`.
- [x] T045 [P] `F/metadata.json` validates against `W/.github/metadata.schema.json`.
- [x] T046 [P] `markdownlint-cli2 --config .github/.markdownlint.jsonc "integrations/self-hosted-llm-mcp/**/*.md"` in `W`, and over `specs/018-self-hosted-public-key/**` in `S`.
- [x] T047 [P] README check: Prerequisites, numbered steps, Expected outcome, relative links resolve, the `docs/05-tool-audit.md` link.
- [x] T048 [P] Secret, binary, profanity and SQL-safety scan of `F`; U195 (no bare imports) covers the three new `lib/` files.
- [x] T049 TDD audit: `/speckit-tdd-verify` on a fresh agent with no context writes `tdd/verification.md` with PASS or PASS_WITH_GAPS. Remediate HIGH and MED with tasks that each name the mutant they kill, then one scoped re-audit ([cap-tdd-audit-rounds]).

### TDD remediation (from the T049 audit, `tdd/verification.md`, verdict FAIL)

Each task is cleared only when its named mutant fails the named test itself. Test strengthening after an audit grades TEST_AFTER by the rubric; that is expected and recorded ([parallel-tdd-streams-lessons]).

- [x] T059 [U293b] [U299] F1: U293b and U299's at-limit half send a valid JSON-RPC body of exactly 262,144 bytes with `content-type: application/json` and assert 200 and the reply, in `F/tests/app_test.ts`. Mutant: `readBounded`'s limit set to 262,143 fails both.
- [x] T060 [U294] F2: U294 drops its `continue` and asserts each refusal status's exact line (400, 401, 404, 405, 413), in `F/tests/app_test.ts`. Mutant M25 (log only 401 refusals) fails U294 itself.
- [x] T061 [U238] F3: U238 sends exactly the configured value in every case where it can be sent, plus a sendable misconfigured value, in `F/tests/access_test.ts`. Mutant: `publicKeyAccepted` ignores the state when the value is sendable; U238 fails.
- [x] T062 [U315] [A27] F4: U315 asserts status 202 and `cap.lines` equal to `[]`; A27 asserts `cap.lines` equals the exact expected 401 lines, in `F/tests/app_test.ts` and `F/tests/public_acceptance_test.ts`. Mutant: `refuse()` drops `deps.log`; A27 fails.
- [x] T063 [U307] F5: U307 compares with a literal expected message containing `[model server]`, in `F/tests/app_test.ts`. Mutant: `lib/tools.ts` blanks with another placeholder; U307 fails.
- [x] T064 [U232] F6: U232 adds `Authorization: Bearer<key>` with no separator, in `F/tests/access_test.ts`. Mutant M11 (`/^bearer *(.*)$/i`) fails U232.
- [x] T065 [U241] F7: record M13 (the original address also accepts the public key; killed by U241) as U241's mutant in `tdd/cycle-log.md`. Integrator only.
- [x] T066 MED, in the test files that own each: U285 and A38 assert each case's status (F11); U278 asserts the seven check ids with `ok: true` (F12); U282 pins `timeout_ms` as a literal (F13); U314 waits on a bounded condition, not 50 ms (F14); U300's `/public` label matches its request (F16); H23 and H24 assert exact values (F19). Each strengthened assertion is shown failing under a mutant or a deliberately wrong expected value.
- [x] T067 MED, integrator only, in `tdd/cycle-log.md`: correct stream R's templated entries (file names of A25 and A28–A38, the "(1 failed)" on first-run passes, U283's replayed red) (F10); record as accepted exceptions, with reasons: K's 14 generic red lines, whose reds the audit replayed as real (F8); the 413 branch ahead of U299 (F9); the SDK-pinned text in U267 and U283 (F15); the eager tests (F17); the global `console`/`Deno.env` patching in sequential tests (F18).
- [x] T068 Scoped re-audit of findings 1–7 and the touched MED rows with `tdd/mutants.json`, on a fresh agent ([cap-tdd-audit-rounds]).

### Code review fixes (`/code-review high` on the code branch, 2026-12-17)

- [x] T069 [U321] FR-027: in `F/lib/tools.ts`, with `hideModelAddress`, blank every `http(s)://` URL and the model servers' host names (any case) in reply text, so a normalized or cut address can't get through; tests in `F/tests/tools_test.ts`. Mutant: blank only the exact setting values (the code before this task); U321 fails.
- [x] T070 [U322] FR-025: in `F/lib/tools.ts`, a capture that throws after a successful upsert calls `onSaved` from its error handler; test in `F/tests/tools_test.ts`. Mutant: no `onSaved` in the handler; U322 fails.

- [x] T050 OB1 gate run locally (the [fork-feature-pipeline] stage 7 recipe) and `node .fork/ci/bin/run-folder.mjs --mode strict` on the folder.
- [x] T051 Scope check: `git -C W diff --stat contrib/mfelker/self-hosted-llm...HEAD` lists only `integrations/self-hosted-llm-mcp/`.
- [x] T052 Live check, quickstart.md part 2, **after asking the owner** (it starts Docker and a local model server): the real function behind the pinned gateway on `127.0.0.1` only, every row of the quickstart table, the log read for both keys (none present), then key change and clear. Add: a batch with the key (400), a look-alike through the gateway, `OPTIONS` at `/public`, a capture whose client disconnects before the reply (log still has both lines), a wrong key and an oversized body at the original address, and `F/public/../?key=<original>` to show honestly that the original address is reachable that way. Keys stay in mode-600 files and are never printed. Evidence in `S/specs/018-self-hosted-public-key/evidence/selfhosted/README.md`. Remove the stack with its volumes.
- [x] T053 Append any decision made during the build to `S/specs/018-self-hosted-public-key/upstream-pr-notes.md`, and commit in `S`.
- [x] T054 Land on the fork: push `main` first if it is ahead ([fork-main-divergence-before-pr-merge]), push the branch with the owner's approval, and open a fork PR into `mfelker/OB1` `main` (`--merge`). The owner merges it (`! gh pr merge <N> -R mfelker/OB1 --merge`). The upstream PR is **not** opened here: it waits for upstream #533 and the recipe spec's iOS test (spec Testing Requirements). Done 2026-12-17: main pushed (`65e3e708`), branch pushed at `ec4271b9`, fork PR #47 open with all checks green; the merge is the owner's, between `land` phases 1 and 2.

---

## Phase 7: Post-merge recording

**Purpose**: work that happens after the merge. `feature.mjs land` does not count open tasks under this heading as pre-merge (spec 010, FR-017).

- [x] T055 Ledger row in `.fork/staged-prs.md` (`land` phase 2 writes it). Done 2026-12-17: row written by `land` phase 2 (`fb09b91d`) and checked: code head `ec4271b97534`, fork #47 (`1d1b59b2`), upstream PR "to be opened".
- [x] T056 Upstream-gate issue on fork `mfelker/OB1`, like fork #36: rebase onto `upstream/main` after #533 merges, rerun the tests, the iOS connector test from the recipe spec, then the upstream PR using `upstream-pr-notes.md`. Done 2026-12-17: fork #48 (labels roadmap, spec:018, blocked:upstream). Upstream design feedback is asked in upstream issue 569.
- [x] T057 Confirm the push run's `fork-ci-verdict` and "Spec Status check" pass. Remove the stream worktrees and their branches. Done 2026-12-17: Fork CI on `fb09b91d` passed (fork-ci-verdict and the Spec Status check step); the six `spk-*` worktrees and their merged local branches were removed.

---

## Success criteria coverage

| Criterion | Where it is proved |
|-----------|-------------------|
| SC-001 save and find with only the public key | A25, A26 (T017), T052 |
| SC-002 every bad request refused, no store or model call | A28–A33 (T028), U288, U296, U312, T052 |
| SC-003 a changed or cleared key works for zero requests | A34, A35 (T038), U303, T052 |
| SC-004 nothing changes on upgrade | A27 (T017), U300 |
| SC-005 no key in any reply or log line | A38 (T037), U269, U282, T052 |

## Dependencies & Execution Order

### Phase and wave dependencies

- Phase 1 → Phase 2 → wave 1 (K, B, S, D in parallel) → merges (T041) → wave 2 (R) → T043 → Phase 6 → Phase 7.
- Stream R needs K (`classifyPath`, `publicKeyAccepted`, `originalKeyAccepted`), B (`readBounded`, the log lines, `toolCallEvents`) and S (`PUBLIC_TOOLS`, `onSaved`).
- D needs nothing but the contracts; it is checked again after R merges, in case a reply wording changed.

### Within each stream

- Tests first, one behavior per cycle, in the test list's order.
- K: `classifyPath` and `keysMatch` before `publicAccessState`, before the two `…Accepted` functions.
- S: T013 before T032 (the options parameter first).
- R: the public 401 (T022) before anything that needs the key to pass.

### Parallel Opportunities

- Wave 1: K, B, S and D run at once in their own worktrees. Inside a stream, tasks marked [P] touch separate functions but often the same file, so a stream does them one after another.
- Gate tasks T045–T048 run in parallel.

## Parallel Example: Wave 1

```text
Agent (sonnet): stream K, worktree spk-access, tasks T009–T012, T018–T019
Agent (sonnet): stream B, worktree spk-bodylog, tasks T020–T021, T033–T034
Agent (sonnet): stream S, worktree spk-tools, tasks T013–T014, T029–T032
Agent (sonnet): stream D, worktree spk-docs, tasks T039–T040
```

## Implementation Strategy

### MVP (Stories 1 and 2 together)

Story 1 alone opens the brain to the internet without the refusals, so it is never shipped alone. The MVP is Phases 1–4: the public address works, and everything else is refused.

### Incremental delivery

1. Phases 1–2: seams, helpers and todos.
2. Wave 1: the four modules and the docs, each proved alone.
3. Wave 2: routing ties them together; the todos turn green.
4. Phase 5's rotation and log behaviors land in the same waves; they're grouped under Story 3 for tracing.
5. Phase 6: gates, the live check, the fork PR.

## Notes

- [P] tasks are in different streams or touch different functions.
- No task reads `Deno.env` outside `productionDeps()`.
- Never tick a marked task by hand.
