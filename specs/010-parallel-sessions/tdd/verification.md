---
feature: 010-parallel-sessions
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1; fork lane, so the staged-PR rule does not apply
verified_at: 3c663096
behaviors: 251 # 248 DONE + 3 BASELINE
proven: 187
likely: 0
test_after: 61
no_test: 0
not_applicable: 3
high_smells: 4
weakened_existing_tests: 2 # spec 005 U28, U29 (owner-approved amendments)
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # all 39 scenarios end to end; SC-002 (A40), SC-004 (A41), SC-003 (aggregate of A10-A21)
mutation_score: null # no mutation tool (profile mutation: null); 10 deliberate mutants, 10 killed
mutants_survived: 0
suite: 454 passed, 0 failed, 28.5s
---

# TDD Verification: Safe parallel sessions

**Verdict: FAIL.** 61 behaviors are `TEST_AFTER`: each test passed on its first run, against code an earlier cycle had already written. Each cycle's only red is a deliberate mutant. The rubric as written also fails the feature on 4 HIGH smells and on 2 weakened spec-005 tests.

The tests are strong:
- all 10 deliberate mutants on the highest-risk paths were killed;
- 14 of 15 sampled reds replayed against the parent commit;
- every acceptance scenario has an end-to-end test.

The failure is about ordering evidence and a few weak assertions, not missing coverage.

**Independence.** This audit was run in the session that wrote U206–U210 (2026-11-28 wrap-up). Earlier cycles were written in previous sessions. To compensate, the smell pass was delegated to a fresh-context subagent. Every line it cited was re-opened here before being reported: one of its HIGHs was rejected (see "Rejected").

**Precedent conflict (owner decision needed).** The same pattern was graded differently in two earlier audits:

| Audit | Pattern | Graded |
|-------|---------|--------|
| spec 005 | first-run pass, source predates the test, red only a recorded mutant | `TEST_AFTER`, verdict-blocking (Finding 1) |
| spec 007 | added against unchanged code, red a recorded mutant | `LIKELY` |

The rubric defines `LIKELY` as "history cannot corroborate the order". Here history *does* show the order: the code landed first. This audit therefore follows the rubric's text, as spec 005 did. If the owner adopts spec 007's reading as a fork rule, the 61 become `LIKELY`. The verdict would then still be `FAIL` until the HIGH findings are cleared, and `PASS_WITH_GAPS` once they are (task T069 records the choice).

## Owner decisions (T069, 2026-11-28)

1. **First-run passes (Finding 5).** The owner adopted spec 007's reading as a fork rule, now written in the rubric override (`fork: first-run pass with a recorded mutant`). The 61 behaviors each have a killed mutant recorded, so the next audit classes them `LIKELY`. This audit's grades below stay as run; the rule takes effect at the re-audit (T082).
2. **Spec 005 U28 and U29 (Finding 6).** Accepted as superseded behavior changes, not weakening: spec 005's hooks now chain the feature guard after Principle V. U28's removed counts are covered by U195, which pins the full hook lists. U29 is covered once T073 pins the chained pre-commit form unconditionally. The re-audit grades them "amended with a compensating test".

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 187 | every DONE behavior not listed below | Cycle log records a red command and its failure output. The intro commit adds the test together with its source and the cycle-log entry (one commit per cycle; 0 intro commits without a cycle-log change). **Red replay**, run against the intro commit's parent tree with the intro commit's test file: 14 of 15 sampled failed as logged (U4, U41, U66, U101, U108, U120, U160, U177, A22, A35, U205, U206, U207, U210). A1 was committed `{ todo: true }` with its red recorded (`54985c27`), which is the outer loop opened first. U102 and U108 first passed, were strengthened before any code change, then failed for the logged reason. |
| TEST_AFTER | 61 | A10–A18, A20, A21, A24, A27, A30, A31, A34, A36 (17); U3, U27, U28, U29, U30, U32, U43, U45, U47, U48, U51, U61, U68, U70, U73, U76, U77, U78, U80, U81, U88, U93, U94, U95, U103, U106, U109, U110, U113, U123, U124, U128, U131, U137, U139, U141, U142, U143, U156, U171, U172, U190, U191, U199 (44) | Cycle log: "passed on first run", with a deliberate mutant as the only red. Each entry records a killed mutant, so the tests have teeth. The intro commits for the units are test-only (for example U3 `0846d324`, U43 `53f9efea`, U141–U143 `437da0da`): the code they pin was written by an earlier cycle. A10–A20's entry says it outright: "the outer loop was written after its units (U69–U111), so no natural red existed". |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization of existing behavior, green against untouched code. |
| NO_TEST | 0 | — | — |

**Existing tests changed by the feature:**
- `principle-v-docs.test.mjs` (spec 005), **weakened**:
  - **U28**, lines 19–21: removed `assert.equal(entries.length, 1)` and `assert.equal(entries[0].hooks.length, 1)`. Compensated by U195 (`feature-docs.test.mjs:162-171`), which pins the full hook lists.
  - **U29**, lines 32–39: the exact line `exec node "$(git rev-parse --show-toplevel)/.fork/ci/bin/principle-v-guard.mjs" --staged` became a regex with an optional `exec` and two spellings of the top level, plus a conditional check (Finding 4). Not fully compensated.
  - Both amendments are owner decisions recorded in the cycle log ("U29 amended", "U28 amended"), each with a mutant check. The rubric reports them regardless.
- `tdd-cli.test.mjs` and the feature's own helpers: the child env now also drops `CLAUDECODE`. Test setup only; not weakened.
- `git-fixture.test.mjs`, `helpers/git-fixture.mjs`, `self-test-needed.test.mjs`: additions only.

**`tasks.md` against the test list.** No task is ticked whose behavior is not DONE, no behavioral task is open with its behaviors DONE, and every marker names a listed behavior. Open before this audit: T063–T068.

## Findings

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (Vacuous assertion) | U206 checks that the agent-shell dry run "stays open" with `assert.notEqual(status, 1)`. A crash (exit 2 or 3) passes. It should assert `status === 0` and that the dry run printed its proposals. | `.fork/ci/test/feature-cli.acceptance.test.mjs:837` |
| 2 | HIGH (Re-implemented expectation) | The expected local date is computed with the same `getFullYear()/getMonth()+1/getDate()` padStart formula as `today()`, so a formatting bug would be copied into the oracle. It should use an independent oracle, such as `Intl.DateTimeFormat('en-CA', { timeZone })`, or a fixed clock and a literal date. | `localToday` at `feature-cli.acceptance.test.mjs:14-17` (used by U203 :554, U175 :758); the same formula inlined for U204 :814 and U209 :881; code at `bin/feature.mjs:271` |
| 3 | HIGH (Conditional logic) | U191 nests two loops over doc mentions and their `--options`. If the docs named no option, it would assert nothing (U190 has a `found.length > 5` guard; U191 has none). It should first assert that a known option set (`lane`, `pr`, `dry-run`, `repo`, `checkout`) is among those found. | `.fork/ci/test/feature-docs.test.mjs:143-148` |
| 4 | HIGH (Conditional logic, in a changed existing test) | U29 checks the `root=` line only `if (!text.includes('exec node'))`. It should pin the hook's chained form unconditionally: the `root="$(git rev-parse --show-toplevel)"` line, and each guard line with `--staged`. | `.fork/ci/test/principle-v-docs.test.mjs:39` |
| 5 | HIGH (rubric: verdict-blocking) | 61 behaviors `TEST_AFTER` (see table). The ordering cannot be recovered after the fact. Needs an owner decision on the precedent conflict above. | `tdd/cycle-log.md`, "passed on first run" entries |
| 6 | HIGH (rubric: weakened existing test) | spec 005 U28 and U29 loosened (owner-approved). | `principle-v-docs.test.mjs:19-21, 32-39` |
| 7 | MED (Non-deterministic: env leak) | Some fixtures spawn `git commit` with the raw `process.env`, so the session's `SPECIFY_FEATURE_DIRECTORY` reaches the commit hook. Confirmed: U110 fails with `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions` and passes without it. The suite breaks when run from a session started with the runbook's own `SPECIFY_FEATURE_DIRECTORY=… claude` line. | `feature-guard.acceptance.test.mjs:193` (U110 via `git()`), `:225-229` (`tryCommit`, U112/U113); `feature-cli.acceptance.test.mjs:413` (A21) |
| 8 | MED (Traceability) | The `traces` cells of A10–A13, A15–A18 and A20 give only the id (`…::A10`), not the test name. `node .fork/ci/bin/tdd.mjs single <file> "A10"` matches 0 tests (exit 3). The tests exist and run in `file` and `suite`. | `tdd/test-list.md`, rows A10–A20 |
| 9 | MED (Specificity) | U109 asserts only exit 1, which a crashing guard also returns (U111). It should match the stderr reason. | `feature-guard.acceptance.test.mjs:176` |
| 10 | MED (Non-deterministic: midnight race) | U175, U203, U204 and U209 read the clock in a separate call from the CLI run; near midnight in the host or pinned zone the two can differ. A fixed clock removes this and Finding 2 together. | `feature-cli.acceptance.test.mjs:554, 758, 814, 881` |
| 11 | MED (Redundant test) | Same-level duplicates that one bug fails together. | U96 / A12, U101 / A19, U98 / A15, U99 ⊂ A18 (`feature-guard.acceptance.test.mjs:45-106` vs `:267-321`); U162 / A1 and U163 / A1 (`feature-cli.acceptance.test.mjs:241-255` vs `:63-71`); A30 :729-731 a looser copy of U203 :550-556 |
| 12 | MED (Eager test) | U206 checks three behaviors in one test: the refusal of four commands, the shell-function spelling, and the dry-run exemption. | `feature-cli.acceptance.test.mjs:823-838` |
| 13 | MED (Magic values) | The 60 s grant TTL appears as unnamed `60_001`, `59_000`, `120_000`. | `feature-state.test.mjs:76, 82`; `feature-guard.acceptance.test.mjs:175` |
| 14 | MED (Bypassed test utility) | Hand-rolled `git worktree add`, `checkout -q -b` and `branch` where `helpers/git-fixture.mjs` has `worktreeAdd`, `checkout` and `branch`; a re-declared identity. | `feature-git.test.mjs:20, 26, 33, 36, 52, 135, 138, 142`; `feature-cli.acceptance.test.mjs:20-23, 84, 88, 176, 179, 269, 429, 432, 464, 467, 844-869`; `feature-guard.acceptance.test.mjs:227` |
| 15 | MED (Coverage gap) | FR-027 (the Feature Branch line names the code branch) is pinned only as text in the specify skill (U182). No test runs `/speckit-specify`. | `feature-docs.test.mjs::U182` |
| 16 | LOW (Unclear name) | U29's name still says it "execs" the staged guard. A31 says "keeps and lists both" but never checks the unmerged branch. | `principle-v-docs.test.mjs:28`; `feature-cli.acceptance.test.mjs:772, 786-787` |
| 17 | LOW (Duplicated setup) | The specs 001–010 builder, the env-stripping spawn and the date formula are repeated. | `feature-cli.acceptance.test.mjs:33-34, 42-45, 90-101, 392, 427, 457, 793, 832-834`; `feature-git.test.mjs:111-121` |
| 18 | LOW (Readability) | A comma operator in an `else`; unescaped paths in `new RegExp`; bare `merge-base --is-ancestor` used as an implicit assertion; A26/A27 compute the ahead count with git instead of asserting the literal the fixture produces. | `feature-cli.acceptance.test.mjs:434, 254, 322, 330, 681, 725, 584, 666` |

**Rejected.** The subagent graded A26/A27's ahead count (`git rev-list --count origin/main..main`, `feature-cli.acceptance.test.mjs:584, 666`) as a HIGH re-implemented expectation. It isn't one: the oracle is git, run with the correct refs, which the test fixes itself. A CLI comparing the wrong refs would print a different number and fail. So it's only the LOW in Finding 18.

## Mutation results

There is no mutation tool (`mutation: null`), so these are deliberate mutants. Each was one literal change, applied once and run against its test file, then restored with `git diff --quiet` checked. The suite was re-run afterwards: 454 of 454 passed, and the tree was clean.

| Mutant | File | Behavior | Survived | Judgment |
|--------|------|----------|----------|----------|
| M1 cross-feature write refused only when no folders exist | `lib/feature-guard.mjs:23` | FR-012 (U72–U75) | No | 4 failed |
| M2 removing `feature.json` while held is allowed | `lib/feature-guard.mjs:14` | FR-011 (U69, U71) | No | 2 failed |
| M3 next number = count of folders, not highest + 1 | `lib/feature-model.mjs:46` | FR-002 | No | 2 failed |
| M4 land gate accepts verdict FAIL | `lib/feature-land.mjs:31` | FR-017 | No | 1 failed |
| M5 post-merge tasks block landing | `lib/feature-land.mjs:37` | FR-017 | No | 1 failed |
| M6 `SPECIFY_FEATURE_DIRECTORY` ignored as holder | `lib/feature-state.mjs:16` | FR-014 | No | 1 failed |
| M7 expired commit grant still valid | `lib/feature-state.mjs:72` | FR-016 | No | 1 failed |
| M8 `--bash-post` never restores the snapshot | `bin/feature-guard.mjs:89` | FR-011 (A19, U100–U102) | No | 3 failed |
| M9 land never releases the landed feature | `bin/feature.mjs:264` | FR-025 (U170) | No | 3 failed |
| M10 `mv` not recognized as a write form | `lib/feature-shell.mjs:16` | FR-011 (R4) | No | 1 failed |

Mutants run earlier in the same session by the author (not independent): U206 without the dry-run exemption, U207 without `mainLine`, U208 without the fallback, and U210 without `busyMain`. All four were killed.

Sample: 10 of 248 DONE behaviors' code paths, chosen by risk (holds, refusals, grants, landing). This is not exhaustive.

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus units U1–U68, U157–U163) | Yes: `feature.mjs` spawned in fixture repos |
| US2-AS1 to AS12 | A10–A21 (plus units U69–U113) | Yes: `feature-guard.mjs --hook / --bash-pre / --bash-post / --staged` and the real `pre-commit` |
| US3-AS1 to AS14 | A22–A35 (plus units U114–U181, U201–U210) | Yes: `feature.mjs land / abandon / check-status / backfill-status` |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves, read from the repo |
| SC-002 | A40 (20 concurrent `new`) | Yes |
| SC-004 | A41 | Yes |
| SC-003 | aggregate of A10–A21 | Yes, by composition |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list, not untested |

FR coverage: 31 of 32 FRs trace to at least one test. FR-029 (010 lands through `land`) is an owner act, T066. FR-024 is checked by docs-drift tests that read the real docs. FR-027 has only a text pin (Finding 15).

Untested acceptance scenarios: none. Tests tracing to nothing: none. Every `traces` cell names an existing test; nine name it by id only (Finding 8).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions was checked once by the owner (quickstart §6, T062), not by this audit's tests.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** A sample of 10 deliberate mutants, not a tool run; no mutation score exists. No coverage tool is configured.
- **Red replay.** 15 of 187 PROVEN behaviors were sampled, not all.
- **Out of scope.** Upstream code and other features' tests; the `.planning/` layer.
- **Performance.** Suite wall time only (28.5 s; `feature-cli.acceptance` is 27.8 s of it). Hook latency was measured in T062 (40–60 ms).
- **Windows/Linux.** Only macOS (Darwin 24.6, Node 26) was run; CI runs Ubuntu.
- **Precedent conflict.** The `TEST_AFTER` / `LIKELY` question (Finding 5) is graded by the rubric's text and left to the owner, not settled here.
