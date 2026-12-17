---
feature: 018-self-hosted-public-key
verdict: PASS_WITH_GAPS # independent scoped re-audit T068 at code 25f491e5 (see "Re-audit (T068)" at the end); the first audit (T049) below read FAIL at 6ecf5b10
reaudited_at: 25f491e5 # code tree contrib/mfelker/self-hosted-public-key, remediation 6ecf5b10..25f491e5
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: 6ecf5b10 # code tree contrib/mfelker/self-hosted-public-key; spec tree a7acf13f
behaviors: 125 # A25–A38, U208–U320 less U261/U263 (DROPPED), plus U293b
proven: 60
likely: 64 # 50 by the fork first-run-with-recorded-mutant rule, 14 with a generic red line corroborated by audit replay
test_after: 1 # U241
no_test: 0
high_smells: 5
criteria_total: 13 # US1.1–US1.3, US2.1–US2.6, US3.1–US3.4
criteria_covered: 13
mutation_score: sampled 27/30 # auditor-chosen mutants, 6 lib files, fork mutate.mjs (spec 017), commit 6ecf5b10
mutants_survived: 3 # 1 real (M11, inside DONE U232), 2 judged equivalent
suite: 379 passed, 0 failed, 0 ignored, 2.5s (deno 2.9.8, deno task test)
---

# TDD Verification: Public access key for the self-hosted MCP server

**Verdict: FAIL.** Five HIGH test smells, among them two "served at the limit" tests that pass on a 415, one surviving mutant inside a `DONE` behavior (U232 accepts `Bearer<key>` with no space), and one `TEST_AFTER` behavior (U241, a first-run pass with no recorded mutant).

The discipline is mostly sound. Every behavior is ordered correctly in git history, every claimed red replays as a red, every claimed first-run pass replays as a pass, the acceptance todos came first and were flipped unchanged, and no existing test was weakened. The failures come from test strength, not ordering. Each of them is a small fix.

Independence: this audit ran from cold context in a separate agent and wrote none of the tests. The smell pass was delegated to a second fresh-context agent. Every line it cited was reopened here before being reported, and the two claims that rest on runtime behavior (the 415 and the U294 `continue`) were confirmed by a probe and by mutant M25.

## How the evidence was gathered

- **Suite**: `deno task test` in `F` at `6ecf5b10` gave 379 passed, 0 failed, 0 ignored, about 2.5 s. The baseline was 253 at `0e2512e7`. No failures predate the feature.
- **History**: 101 commits in `0e2512e7..HEAD`. Stream commits were read on their own branches through the `--no-ff` merges (`60803cac` B, `297a044d` S1, `116344cb` K, `54b8473e` S2, `c6b1e22d` R, `00715f42` D). Every behavioral stream commit touches only its owned files. Each commit either adds a test with its code, or adds a test alone (first-run passes). No source-only commit precedes its test, with the one exception noted in finding 9.
- **Red replay (audit's own)**: for all 88 stream commit and behavior pairs, the test files were taken from the commit and the code from its parent, in a throwaway detached worktree, and run with `--filter "/^<id> /"`. Every run reported exactly 1 test. Every behavior the cycle log calls red failed there, and every behavior it calls a first-run pass passed. The failure lines match the log, apart from the details noted under finding 10. The worktree was removed afterwards.
- **Acceptance todos**: A25–A38 were committed as `todo` in `76d542bc`, before any routing code. Their `RUN_TODO=1` reds are recorded in the cycle log (T006) with specific failure lines. `git diff 76d542bc HEAD` on `tests/public_acceptance_test.ts` shows only `todo(` → `Deno.test(` and the removed import. No test body changed.

## Test-first evidence

| Behaviors | Class | Evidence |
| --- | --- | --- |
| A25–A38 (14) | PROVEN | T006 red per test under `RUN_TODO=1`, with failure lines; todos in `76d542bc` before any code; flipped unchanged in `f4c19da4`, `fd9939b7`, `4a26f4fb`, `6f50771b` |
| U244, U245, U247, U252, U254–U257, U259, U262, U264 (11) | PROVEN | stream B red lines recorded; test and code in one commit; replay red identical |
| U265, U267, U269, U317, U270–U273 (8) | PROVEN | stream S1 red lines recorded; replay red identical |
| U211, U219, U223, U235, U239 (5) | PROVEN | stream K; the integrator's replay output is recorded in the cycle log; audit replay agrees |
| U208, U210, U216, U308, U309, U217, U221, U224, U225, U310, U228, U229, U230, U236 (14) | LIKELY | the cycle log's red line is a generic template ("`Values are not equal` or `not implemented` stub error"), not the observed output (finding 8). History order is correct and the audit replay fails as claimed, but the log does not record the failure |
| U276, U278, U279, U280, U311 (5) | PROVEN | stream S2 red lines recorded; replay red identical |
| U286, U287, U294, U290, U291, U292, U293, U283, U284, U295, U296, U297, U312, U304, U305, U306, U314 (17) | PROVEN | stream R red lines recorded, shared per commit; replay red. U283's recorded line is inaccurate (finding 10) |
| U246, U248–U251, U253, U258, U260; U266, U268, U274, U275; U209, U212–U215, U218, U220, U222, U226, U227, U231–U234, U237, U238, U240, U242, U243, U318, U320; U277, U281, U282; U285, U288, U289, U293b, U298–U303, U307, U313, U315, U319 (50) | LIKELY | first-run passes, each with a recorded killed mutant and restore (fork rule, spec 010 T069). The audit replay confirms each passed at its parent commit. The integrator re-applied a sample at merge; audit mutants M02–M04, M08–M10, M15, M20, M26, M27, M29 independently hit the same areas |
| U241 | TEST_AFTER | first-run pass (`9e5a13ec`, replay passes at the parent), and the cycle log says "no mutant". The fork rule needs a recorded killed mutant. Audit mutant M13 is killed by U241, so the test is strong, but the evidence rule is not met |

Behaviors classified by the fork first-run rule: 50. U261 and U263 are `DROPPED` (spec Q5) and not counted.

### Existing tests changed by the feature

All changes match the test list's "Existing tests that change on purpose" table, and none weakens a check:

- U181–U184 and U204 were removed. They asserted the HTTP 200 refusal that FR-020 replaces. Their content survives in stronger form: U295 asserts 401, `WWW-Authenticate`, `content-type`, the CORS headers and the exact body for the same paths and methods, and U286 snapshots the public 401 byte for byte. U182, the id echo, has no successor because the envelope no longer exists (plan Design Notes).
- U185, U187–U189 (through `isRefused`, `tests/app_test.ts:73`), U202, U203 and A22 now require 401 and the exact contract body. Each was previously a 200 plus an error-code check.
- The `KEY = "test-key"` fixtures became the 64-character `ORIGINAL_KEY`, and the test `Deps` gained `...quietClock`. No assertion changed.
- H19 lost `async` (a lint fix). No assertion changed.

No skip, `ignore`, filter rename, or configuration exclusion was added. `deno.json` is unchanged.

### tasks.md against the test list

Every ticked task (T001–T043, T058) has all of its markers `DONE` (or `DROPPED` for U261 and U263 in T034). No behavioral task is unticked. T044, which has no behavior marker, is unticked even though the cycle log records its review (finding 21).

## Findings

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| 1 | HIGH | **Vacuous "not 413" where the behavior is "served".** U293b asserts `res.status !== 413`, and U299's at-limit half asserts `served.status !== 413`. Both requests actually get **415 Unsupported Media Type**, because `sizedBody` sends 262,144 bytes of `a` with no JSON content type. The audit probe confirmed it. test-list rows U293b and U299 say "is served", which neither test shows. Should assert: a valid JSON-RPC body padded to exactly 262,144 bytes with `content-type: application/json` gets 200 and the expected reply | `tests/app_test.ts:560`, `tests/app_test.ts:676` |
| 2 | HIGH | **Conditional logic decides what is asserted.** U294 does `if (res.status !== 401) continue;`. Every `bearer: PUBLIC_KEY` iteration skips, so the row's claim "each refused request … writes exactly one public_refused line with its status" is checked only for 401. Mutant M25 (log only 401 refusals) was **not** caught by U294; only other tests caught it (`full suite only`). Should assert the expected status first, and assert the exact line for every status, or narrow the row to 401 | `tests/app_test.ts:426` |
| 3 | HIGH | **Cases that cannot fail.** In U238, the non-ASCII case sends `"k".repeat(40)` instead of the configured value. The `undefined` and `""` cases send an empty Bearer, which U231 already refuses whatever the state is. So 3 of 6 cases pass under an implementation that ignores the state. Should send exactly the configured value in every case where it can be sent, and state which cases cannot | `tests/access_test.ts:262-274` |
| 4 | HIGH | **Vacuous checks over a possibly empty or unpinned result.** U315 filters the log for `public_thought_saved` and expects `[]`, with no status asserted. A 401 or any other refusal would also pass. Should assert status 202 and `cap.lines` equal to `[]`. A27 asserts `cap.lines.every(... === "public_refused")`, which is true for an empty array, so a refusal-logging regression passes. Should assert the exact three 401 lines | `tests/app_test.ts:745`, `tests/public_acceptance_test.ts:119` |
| 5 | HIGH | **Re-implemented expectation.** U307's expected value is `original.split(TEST_MODEL_BASE).join("[model server]")`. That is the same split/join that `lib/tools.ts` uses to blank the address, so both could be wrong together. U317 pins a literal at unit level, but the routing test does not. Should compare to the literal message | `tests/app_test.ts:704` |
| 6 | HIGH | **Surviving mutant inside `DONE` U232.** M11 changed `/^bearer +(.*)$/i` to `/^bearer *(.*)$/i`, so `Authorization: Bearer<key>` with no space is accepted. U232, U231 and the full suite all passed. The spec requires a well-formed Bearer credential (FR-002, edge case 1). Should add a case `Bearer${PUBLIC_KEY}` (no separator) to U232 and see it refused | `lib/access.ts:91`; `tests/access_test.ts` U232 |
| 7 | HIGH (test-first) | **U241 is TEST_AFTER.** It was a first-run pass with no recorded mutant, and the cycle log says "no mutant: the refusal is the comparison itself". Audit mutant M13 (the original address also accepts the public key) is killed by U241, so recording it settles the evidence | cycle-log.md "U241"; commit `9e5a13ec` |
| 8 | MED | **Generic red lines for 14 stream K behaviors.** The log line "`Values are not equal` or `not implemented` stub error" was written after the fact, not observed (the integrator says so). The audit replay shows the reds are real, but the log is not evidence of them. Affected: U208, U210, U216, U308, U309, U217, U221, U224, U225, U310, U228, U229, U230, U236 | cycle-log.md "Stream K entries" |
| 9 | MED | **Code ahead of its test.** The original address's 413 branch landed in `e49b52a9` (the U283 cycle), and no test then demanded it. Its test, U299, came in `3006c899` and passed first time. The fork rule makes it `LIKELY` through the recorded mutant, but it was not the minimal change | cycle-log.md U283 notes; `lib/app.ts:122-123` |
| 10 | MED | **Stream R cycle-log entries were generated from a template and are wrong in places.** A25 and A28–A38 give `test: tests/app_test.ts` (the tests are in `public_acceptance_test.ts`). First-run entries such as U302, U307, U313, U315, U301, U300, U319, U298, U299 and A28–A38 end their `red:` line with "(1 failed)", although they passed first time. U283's recorded red is "status 401 vs 200", but the replay fails with `TypeError: Cannot read properties of undefined (reading 'tools')`. Grouped commits (U290+U291, U292+U293+U289, U283–U285+U293b, U295–U299, U312+U302+U307+U313+U315+U301, U304–U306+U314+U303+A37) weaken per-behavior evidence. The replay recovered it here | cycle-log.md lines 779–1194 |
| 11 | MED | **No positive control on absence checks.** U285 asserts only that no `access-control-*` header appears, and never the status of each labelled case. A38 checks `cap.lines.length > 0` and absence sweeps, with no status per request, so a server that answered every request with an empty 500 would pass its reply half. Should snapshot status and headers per case (as U292 does), and in A38 assert the expected statuses and the exact log list (`FIXED_NOW` makes it exact) underneath the key sweep | `tests/app_test.ts:551`; `tests/public_acceptance_test.ts:282` |
| 12 | MED | **`every` over model checks.** U278 asserts `report.checks.every(c => c.ok)`, which is true for an empty `checks`. Should assert the seven check ids with `ok: true` | `tests/setup_check_test.ts:599` |
| 13 | MED | **A field copied from the actual value.** U282's "whole report" expectation sets `timeout_ms: report.config!.timeout_ms`, so that field asserts nothing. Graded MED rather than HIGH: the field is spec 004's, and the rest of the comparison stands. Should use the literal default | `tests/setup_check_test.ts:648` |
| 14 | MED | **Sleepy test.** U314 waits a fixed `setTimeout(…, 50)` instead of a condition. The folder's own pattern is a bounded wait on a condition. Should wait until `cap.lines.length === 2`, with a cap | `tests/app_test.ts:824` |
| 15 | MED | **Framework under test or implementation coupled.** U267 pins the SDK's message `"MCP error -32602: Tool capture_thought not found"`, and U283 pins the SDK's capabilities keys `["tools"]`. A library update breaks these without a feature change | `tests/tools_test.ts:796`; `tests/app_test.ts:518` |
| 16 | MED | **Redundant tests.** U253 (one length for every line) fails together with U252, which already pins every line exactly. U300's first half repeats U180's OPTIONS and CORS check. U300 also labels a request `/public` while sending `/other` (`path === "/public" ? "/other" : path`) | `tests/public_log_test.ts:16-19`; `tests/app_test.ts:566-571` |
| 17 | MED | **Eager tests.** U267 (subset, empty list and unknown-tool error), U304 (four behaviors), and U271/U275 (an `if/else` setup per case, every branch asserting) each have several reasons to fail | `tests/tools_test.ts:787`, `:897`, `:940`; `tests/app_test.ts:780` |
| 18 | MED | **Global state.** U319 and A38 replace `console.*` and `Deno.env` globally. Both restore in `finally`, so they are safe under serial runs but would race under `--parallel` | `tests/app_test.ts:585-606`; `tests/public_acceptance_test.ts:268-280` |
| 19 | MED | **Vacuous truthiness in a helper self-check.** H24 asserts `!!env(...)` for three settings, and H23 asserts `length >= 32` where `keys.ts` fixes 40. These are helper tests, not feature behaviors | `tests/helpers/helpers_test.ts:327`, `:313-314` |
| 20 | LOW | Boolean-wrapped comparisons (`assertEquals(x <= y, true)`) and the bare-boolean `isRefused` give poor failure output | `tests/body_limit_test.ts:40,49`; `tests/helpers/helpers_test.ts:289`; `tests/app_test.ts:73` |
| 21 | LOW | T044 (the `keysMatch` review) is recorded as done in the cycle log, but unticked in tasks.md | cycle-log.md "Phase 6 gates"; tasks.md T044 |
| 22 | LOW | **Duplicated setup.** `world()` and `healthy()` are in both `app_test.ts:352` and `public_acceptance_test.ts:36-49`. The unauthorized body is declared four times (`app_test.ts:247`, `:349`, `public_acceptance_test.ts:29`, `acceptance_test.ts:398`). `PUBLIC_UNAUTHORIZED` is used for original-address refusals, and `FOUR_TOOLS_REQUEST` is a plain tools/list | as cited |

Checked and clean: no assertion-free, empty, or skipped tests; no self-approving snapshots (`UNAUTHORIZED_SNAPSHOT` is a hand-written literal); no doubled subject or over-mocking (only the store, the model server and the log are faked). `FakeStore` and `FakeFetch` record every call, so the `[]` "no call" checks are real. The tripwire body is a genuine not-read probe. No credentials are in fixtures: `keys.ts` holds placeholders. No repository content tried to instruct the auditors.

Suite properties: fast (2.5 s), deterministic (fixed clock, sequential ids, no network or randomness, except finding 14), isolated per test (except finding 18), and labelled per iteration in most loops. Refactoring sensitivity is low, except findings 5 and 15.

## Mutation results

Tool: `node .fork/ci/bin/mutate.mjs` (spec 017), feature `specs/018-self-hosted-public-key`, commit `6ecf5b10`. The auditor chose 30 mutants on the acceptance-critical, security and failure paths across `lib/access.ts`, `lib/body_limit.ts`, `lib/public_log.ts`, `lib/tools.ts`, `lib/setup_check.ts` and `lib/app.ts`. Score: **sampled 27/30**, killed 27, survived 3, could not run 0. This is a sample, not comparable to other features.

The list and the report were written to the scratchpad (`--list`, `--report`) rather than to `tdd/mutants.json` and `tdd/mutation-report.json`, because the caller allowed only this file to be written. For a re-audit, the list is reproduced below.

| Mutant | Behavior | Result | Judgment |
| --- | --- | --- | --- |
| M01 `parts[2]` compared case-insensitively | U210 | killed | |
| M02 unstable segment no longer a look-alike | U308 | killed | |
| M03 `startsWith("public")` → `includes` | U214 | killed | |
| M04 decode rounds 5 → 6 | U308 | killed | |
| M05 public key `<` 32 → `<=` | U222 | killed | |
| M06 original key floor 32 → 31 | U310 | killed | |
| M07 space allowed in a public key | U225 | killed | |
| M08 blank expected key no longer refused | U219 | killed | |
| M09 empty `?key=` no longer refused at /public | U235 | killed | |
| M10 empty `x-brain-key` no longer refused at /public | U236 | killed | |
| **M11** `^bearer +` → `^bearer *` (`Bearer<key>` accepted) | U232, U231 | **survived** | Real. Inside `DONE` U232: finding 6 |
| M12 Bearer scheme case-sensitive | U229 | killed | |
| M13 original address also accepts the public key | U241, U297 | killed | Evidence for finding 7 |
| M14 /public also accepts the original key as Bearer | U237, A29 | killed | |
| M15 body limit + 1 byte | U245 | killed | |
| **M16** no `request.body.cancel()` on a stated length over the limit | U247 | **survived** | Equivalent for U247's stated behavior: still 413 and still 0 bytes pulled. Cancelling only releases the stream; no requirement or row asks for it on this path (U248 asks for it on the unstated path, which is pinned) |
| **M17** event-stream content type matched case-sensitively | U257 | **survived** | Equivalent in practice: the content type comes from the pinned transport, which sends it in lower case |
| M18 no `onSaved` when the text was already in the brain | U273 | killed | |
| M19 empty tools list registers every tool | U267 | killed | |
| M20 weak-key warning `<` 32 → `<=` | U281 | killed | |
| M21 405 checked before the look-alike 404 | U290, U291 | killed | |
| M22 public body limit doubled | U293, A31 | killed | |
| M23 public server ignores the public tool list | U283 | killed | |
| M24 reply headers dropped after logging | U304 | killed (not an assertion) | Fair: the client cannot parse the reply without its content type |
| M25 only 401 refusals logged | U294 | killed (**full suite only**) | U294 missed it; finding 2 |
| M26 original address reads the body before the key check | U296, A33 | killed | |
| M27 /public reads the body (bounded) before the key check | U288, A28 | killed (not an assertion) | Fair: the tripwire body throws on read by design |
| M28 empty JSON array not treated as a batch | U312 | killed | |
| M29 original address also blanks the model address | U307 | killed | |
| M30 refusal log line carries the `Authorization` header | A38, U294 | killed | |

## Traceability

| Criterion | Tests | End to end |
| --- | --- | --- |
| US1.1 | A25, U283, U284, U266 | Yes (`createApp().fetch`) |
| US1.2 | A26, U268 | Yes |
| US1.3 | A27, U186, U239, U318, U300 | Yes (A27's log check is vacuous: finding 4) |
| US2.1 | A28, U286–U288, U231, U233 | Yes |
| US2.2 | A29, U237, U235, U236 | Yes |
| US2.3 | A30, U235, U236 | Yes |
| US2.4 | A31, U293, U244–U250 | Yes, for the over-limit side. The at-limit "served" side is unproven (finding 1) |
| US2.5 | A32, U291, U213 | Yes |
| US2.6 | A33, U295, U296, U299 | Yes |
| US3.1 | A34, U303 | Yes |
| US3.2 | A35, U221, U238 | Yes |
| US3.3 | A36, U223, U224, U227, U278, U301, U310 | Yes |
| US3.4 | A37, U304–U306, U314 | Yes |

SC-005 is covered by A38, U269 and U282 (end to end through A38). Every FR from 001 to 027 has at least one row. FR-011 is checked by review (T044, recorded), as the spec says. Every edge case EC-1 to EC-10 has a row (test list "Invariants"). Every `traces` value names a test that exists and runs: all 125 names are present, and the suite runs with 0 ignored.

Untested criteria: none. Tests that trace to nothing: H20–H25 (helper self-checks, which test the test helpers by design). No undocumented requirement.

## Remediation (not appended to tasks.md)

The caller asked for no edits to tasks.md, so these are listed here for the integrator to add as `## Phase N: TDD remediation`. **The feature is not done until findings 1–7 are cleared.** Each item names the command that proves it, run from `F`.

1. (F1) Make U293b and U299's at-limit half send a valid JSON-RPC body of exactly 262,144 bytes with `content-type: application/json`, and assert 200 and the reply. Proof: `deno test … --filter "/^U293b /" tests/` and `"/^U299 /"` pass, and fail when `readBounded`'s limit is set to 262,143.
2. (F2) Remove the `continue` in U294, and assert each status's exact line (or narrow the row to 401 and give the other statuses their own rows). Proof: mutant M25 is killed by U294 itself, not `full suite only`.
3. (F3) In U238, send exactly the configured value in each case where it can be sent, and add a sendable misconfigured value. Proof: a mutant that ignores the state for non-`on` values that are sendable is killed by U238.
4. (F4) U315: assert status 202 and `cap.lines` equal to `[]`. A27: assert `cap.lines` equals the three expected 401 lines. Proof: a mutant that drops `deps.log` in `refuse()` is killed by A27.
5. (F5) U307: compare to the literal message with `[model server]`. Proof: a mutant that blanks with a different placeholder in `lib/tools.ts` is killed by U307.
6. (F6) Add a `Bearer${PUBLIC_KEY}` (no separator) case to U232. Proof: M11 is killed.
7. (F7) Record M13 as U241's mutant in the cycle log (the audit already ran it: killed). Proof: the cycle-log entry exists.
8. (F8–F19) MED items in the order of the table. Proofs: as given in each row's "should".

Mutant list used (for the re-audit): `/private/tmp/claude-501/s/032025328287/scratchpad/audit-018/mutants.json`. The scratchpad may be cleared, so the integrator should copy it to `tdd/mutants.json` if it is to be kept.

## What was not audited

- **README and metadata** (stream D, T039 and T040): documentation, not behavior. The gates T045–T048 own them.
- **The live check** (T052) and everything out of the test list's scope: platform 503s, gateway path tidying, `Authorization` pass-through, the iOS connector.
- **FR-011 timing**: judged only by the recorded review (T044); `keysMatch` was not re-reviewed here beyond reading it. It hashes both values with SHA-256 and folds all 32 bytes with no early return, which matches R6.
- **Mutation**: a sample of 30 auditor-chosen mutants, not exhaustive. The integrator's recorded mutants were not all re-run: only those that overlap M02–M30 were.
- **Coverage**: none (profile `coverage: null`).
- **Spec 004 tests** that this feature did not change were not graded.
- **Performance and load**: no criterion, not assessed.

## Re-audit (T068)

Scoped re-audit, from cold context, of the remediation commits `6ecf5b10..25f491e5` (code branch HEAD `25f491e5`). It covers findings 1–7 and the MED rows the remediation changed (11, 12, 13, 14, 16, 19). It does not repeat the full audit.

**Verdict: PASS_WITH_GAPS.** All seven HIGH findings are cleared. Each strengthened test now fails alone under its named mutant, and M11, the one real survivor, is killed by U232. The remaining gaps are the evidence grades (LIKELY, and TEST_AFTER for the strengthening, as expected), the part of F16 that was left open, and a stale test name in `tdd/mutants.json`.

How it was checked:

- Baseline at `25f491e5`: `deno task test` gives 379 passed, 0 failed. Each named test passes when run alone.
- The hand mutants ran in a throwaway detached worktree under the scratchpad (since removed). Each mutant was applied once. Each named test was run alone with `--filter "/^<id> /"` and gave `0 passed | 1 failed`. The worktree was restored to a clean `git status` after each mutant.
- `node .fork/ci/bin/mutate.mjs --only M11,M13,M25,M29,M30`, with its report in the scratchpad, gave: M13, M25, M29 and M30 **killed** by their named test alone, none of them `suiteOnly`. M11 **could not run** because U232 was renamed (see "New"). Re-run with a scratch copy of the list carrying U232's current name, M11 was **killed** by U232 (1 of 1 failed). The real worktree did not change (`changedInRealWorktree: []`).
- No remediation commit changed `lib/`: `git diff 6ecf5b10 25f491e5 -- integrations/self-hosted-llm-mcp/lib` is empty. Only 5 test files changed.
- No test was loosened. Every changed assertion was either added or made exact. `every`, `>= 32`, `!!` and `!== 413` became exact equalities. A27 keeps its old `every` check, and A38 keeps its old `length > 0` check and sweeps. U238 dropped three cases: unset, empty and non-ASCII. Those were the vacuous ones that F3 named, and the test now states why they cannot be sent. The "off" half of U238's row is still exercised at the routing level by U286 (`off`, with a sendable Bearer, gets the 401).
- Two old tests were checked against the new mutants. At `6ecf5b10`, the old U315 **passes** under the "notification refused 400" mutant, and the old U285 **passes** under the "405 answered as 404" mutant. The new tests fail under both, so the strengthening is real.

| # | Sev | Result | Evidence (named test run alone, `1 failed` unless stated) |
| --- | --- | --- | --- |
| 1 | HIGH | CLEARED | U293b and U299 now send `paddedToolsList(262_144)` with `content-type: application/json`. The helper asserts the byte length is exact. The tests assert 200, id 1 and a non-empty tool list, and U293b also asserts `cap.lines` equals `[]`. Mutant `BODY_LIMIT_BYTES = 262143`: U293b `Values are not equal: at the limit`; U299 the same |
| 2 | HIGH | CLEARED | U294 has no `continue`. Every path, method and Bearer combination asserts its status and then `cap.lines` equal to a literal line. It ends by asserting that 400, 401, 404, 405 and 413 were all seen. M25 (tool): killed by U294 alone, `POST /public right key`. Hand mutant `refuse()` without `deps.log`: U294 fails, `POST /public bearer undefined` |
| 3 | HIGH | CLEARED | Each of the 4 cases asserts that the state is `misconfigured` and that the Authorization header is exactly `Bearer <configured>`. A positive control (on, right key, accepted) follows. Mutant: `publicKeyAccepted` skips the state check when the configured value is printable ASCII. U238 fails, `same as the original key` |
| 4 | HIGH | CLEARED | U315 asserts status 202 and `cap.lines` equal to `[]`. A27 asserts the three literal 401 lines. Mutant `refuse()` without `deps.log`: A27 fails. A real mutant for U315 (a notification at /public refused with 400): U315 fails, while the old U315 passed under it |
| 5 | HIGH | CLEARED | U307 compares with the literal `"Error: The embedding model server at [model server] answered HTTP 500: boom"`. Mutant `lib/tools.ts` `join("[model server]")` changed to `join("[model]")`: U307 fails. M29 (tool): killed by U307 |
| 6 | HIGH | CLEARED | U232 adds `` `Bearer${PUBLIC_KEY}` ``. M11 (`/^bearer *(.*)$/i`): killed by U232 alone (tool, with U232's current name) |
| 7 | HIGH | CLEARED | cycle-log.md "## T065" records M13 as U241's mutant. M13 (tool): killed by U241 alone. U241 now grades LIKELY (first-run pass, recorded mutant killed) |
| 11 | MED | CLEARED | U285 carries a status per case and asserts it before the header check. A38 carries a status per request and asserts the exact 13 log lines (saved id, two tool calls, ten refusals). Mutant "405 answered as 404": U285 fails (`405`) and A38 fails (`GET`); the old U285 passed under it. Mutant `refuse()` without `deps.log`: A38 fails |
| 12 | MED | CLEARED | U278 asserts the seven `[id, ok]` pairs exactly. Mutant that drops the passing `config` check from `lib/setup_check.ts`: U278 fails (`equal keys`) |
| 13 | MED | CLEARED | U282 expects `timeout_ms: 60000`. Mutant `lib/config.ts` default 60000 changed to 30000: U282 fails |
| 14 | MED | CLEARED | U314 polls in 5 ms steps until `cap.lines.length >= 2`, bounded at 2 s. Passes in about 0.6 s. Mutant: `onSaved` does not log. U314 fails after the bound (3 s run) |
| 16 | MED | PARTLY CLEARED | U300's loop now sends and labels `/other` (the label mismatch is gone). The redundancy part of the row is **neither fixed nor recorded as an accepted exception in T067**: U253 against U252, and U300's OPTIONS half against U180. This is a MED gap, not a blocker |
| 19 | MED | CLEARED | H23 pins `SPACED_KEY.length` and `NON_ASCII_KEY.length` to 40. H24 pins the three model settings to literals. Mutants on `tests/helpers/keys.ts` (`SPACED_KEY` at 41 characters; `TEST_CHAT_MODEL` changed to `"chat-big"`): H23 fails and H24 fails |

Accepted exceptions (T067), checked only for a recorded reason. Each is in cycle-log.md "## T067" with a reason:

- F8: the reds were replayed by the auditor and the integrator.
- F9: U299 is graded on that basis, and the re-applied mutant is killed.
- F10: corrections to the file names, the "(1 failed)" wording and U283's replayed red.
- F15: these are the observable replies of SDK 1.24.3.
- F17: each test holds one multi-case row; splitting would renumber DONE rows.
- F18: tests within a file run one after another, and both tests restore their globals in `finally`.

Evidence grade: every remediated test was strengthened after the audit, so these changes grade TEST_AFTER under the rubric. This is expected and noted here; it is not a finding.

New, from this re-audit (all LOW):

- **`tdd/mutants.json` holds U232's old name** for M11 (`"U232 another scheme, no scheme, or trailing text is refused"`). With the list as committed, `mutate.mjs` reports M11 as `could not run`. Update the name to `"U232 another scheme, no scheme, no separator, or trailing text is refused"`.
- **test-list.md row U238** still says "With the state `off` or `misconfigured`". The test now covers `misconfigured` only. The `off` half has no sendable configured value, so it lives in U231 (empty Bearer) and U286 (`off` with a Bearer). Align the row text, or note it.
- Findings 20–22 (LOW) were out of the remediation's scope and are unchanged.
