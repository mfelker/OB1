---
feature: 016-landed-spec-refusal
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md
verified_at: e6d62a35
behaviors: 22
proven: 12
likely: 0
test_after: 0
no_test: 0
not_applicable: 10 # characterization baselines
high_smells: 1
criteria_total: 8
criteria_covered: 8 # US3-AS1 more weakly than its text
mutation_score: unmeasured # no tool in the profile; 25 deliberate mutants, 17 killed
mutants_survived: 8 # 6 inside DONE behaviors (A8: 5, U5: 1)
suite: 548 passed, 0 failed, 40s
---

# TDD Verification: a refusal for a landed spec names routes that work

**Verdict: FAIL.** Six deliberate mutants survive inside two behaviors marked `DONE`: the README test (A8) does not notice wrong commands or wrong advice, and the `statusOf` test (U5) does not pin the start of the line. The code and the README are correct today on all six points; the tests would not notice if they stopped being so.

Everything else holds. All 12 new behaviors have a real red before their code, no existing test was weakened, and the guard's decision, lookup and closing line each caught every mutant aimed at them.

**Independence**: the session that wrote the tests ran this audit. The smell pass was done by a fresh-context subagent that received the rubric and the files, not the author's conclusions. Every line it cited was opened and checked. Its claims that a fault would go unnoticed were then run as mutants, and all of those run were confirmed.

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1, A2, A5, U6, U10 | PROVEN | Reds recorded in "Opening"; `90b01f26` adds the tests and no guard code. Source follows in `e49d41f4` and `e8c48801` |
| U5 | PROVEN | Cycle 1 red; `30697729` adds test and source together |
| U1 | PROVEN | Cycle 2 red; `4f1c0021` adds test and source together |
| A6, A7 | PROVEN | Cycle 5 reds; `cbae8bbc` adds tests and source together |
| A8, U13, U14 | PROVEN | Cycle 6 reds; `16ac9748` adds tests and README together |
| A3, A4, U2, U3, U4, U7, U8, U9, U11, U12 | NOT_APPLICABLE | Characterization, each with a killed mutant in the log. U7, U9 and U11 were replayed here and killed again |

- **First invalid red**: the log says the first run of A1, A2, U6 and U10 failed with a `TypeError` from a helper, and that the reds it records come from the rerun. That is the right handling.
- **Reds shared by one change**: one wiring change turned A1, A2, U6 and U10 green, another A6 and A7, and one README section A8, U13 and U14. Each had its own red first.
- **Existing tests**: none removed, loosened, renamed or skipped. The only line removed from an existing test file is the import in `feature-model.test.mjs` that gained `statusOf`. No `todo` is left.
- **`tasks.md` against the list**: every ticked task with a marker names only `DONE` or `BASELINE` behaviors, and no such task is still open.

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | HIGH | "When each fits" is asserted only as `/Fits /`, where the contract gives specific content (vacuous assertion). "Fits nothing in particular" passes (R1) | `.fork/ci/test/feature-docs.test.mjs:203`, `:208` |
| 2 | HIGH | A8 checks the README's commands by verb, not argument. Survivors inside a `DONE` behavior: route 1 setting the wrong spec first (R2), the PR command naming no repository (R3) or the upstream one (M18), the branch cut from something other than `main` (R4). A wrong repository there would open the owner's bookkeeping PR upstream | `.fork/ci/test/feature-docs.test.mjs:200`, `:204` |
| 3 | HIGH | U5 does not pin that the Status line starts its line: dropping `^` from `statusOf` survives (M14). High by the rubric's rule for `DONE` behaviors; the practical risk is low, since it needs a spec that quotes a Status before its own | `.fork/ci/test/feature-model.test.mjs:178` |
| 4 | MED | No test sends an agent edit to an unheld worktree from a session whose directory is the held checkout, which is how an agent uses route 2 (US2). Taking the holder from the session's directory survives (R5), across all the guard's acceptance tests. It works today | `.fork/ci/test/feature-guard.acceptance.test.mjs:747`, `.fork/ci/bin/feature-guard.mjs` `hook()` |
| 5 | MED | A7 repeats A6 at the same level: both follow from one exact string on one fixture. The rule it adds, never telling an agent to release, has a home in U80, which covers every refusal except this one | `.fork/ci/test/feature-guard.acceptance.test.mjs:822`, `:829` |
| 6 | LOW | README route 1: `where` prints the feature as `specs/<id>`, but `set` wants `<id>` and adds `specs/` without checking, so pasting the printed value stores `specs/specs/<id>`. It also doesn't say to skip the last `set` when nothing held the checkout | `.fork/README.md`, route 1; `.fork/ci/bin/feature.mjs:78`, `:332` |
| 7 | LOW | README route 2 has no `cd` to the fork-`main` checkout, so running it inside a held worktree nests the new worktree there | `.fork/README.md`, route 2 |
| 8 | LOW | The refusal doesn't say which checkout route 1 uses. Followed literally in a linked worktree, the bookkeeping lands on that feature's branch. The README it points to does give the checkout | `.fork/ci/lib/feature-guard.mjs`, landed reason |
| 9 | LOW | `assertRefusedWith` hides stderr when it fails, and U8 compares one line and the closing line, so an extra output line survives (R6) though SC-004 says word for word | `.fork/ci/test/feature-guard.acceptance.test.mjs:692`, `:781` |
| 10 | LOW | Duplicated setup: U7 writes `feature.json` by hand, U11 stages by hand, and `landedSpecSection()` repeats part of `parallelSessions()` with a less clear failure | `.fork/ci/test/feature-guard.acceptance.test.mjs:772`, `:812`; `.fork/ci/test/feature-docs.test.mjs:190` |
| 11 | LOW | Records: the test list's `updated_at` still names the planning commit, and the cycle entries don't name their own commits | `tdd/test-list.md:7`, `tdd/cycle-log.md` |

Checked and clean: assertion free, tautological, re-implemented expectation (the expected texts are written out from the contract, never imported from the guard), doubled subject, over-mocked, self-approving, skipped, conditional logic, mystery guest, non-deterministic, sleepy, framework under test, foreign style. Each test builds its own temporary repository. The 14 new acceptance tests take about 4 s.

## Mutation results

No mutation tool in the profile. 25 deliberate mutants were applied one at a time in two throwaway clones of `e6d62a35`, never in this worktree; both clones were clean afterwards. They were aimed at suspected weak spots, so 17 of 25 is not a score to compare with other features.

| Mutant | Result | Judgment |
| ------ | ------ | -------- |
| M1 `hook()` ignores the landed set | Killed: A6, A7 | |
| M2 `stagedCheck()` ignores the landed set | Killed: A1, A2, A5, A6, U6, U10 | |
| M3 only the sha form counts as landed | Killed: A2, A5 | |
| M4 only the first touched spec is looked up | Killed: A5 | |
| M5 closing line, `every` to `some` | Killed: U10 | |
| M6 grant refusal marked landed | Killed: U11 | replay |
| M7 failed lookup counts as landed | Killed: U9, U109 | replay |
| M8 Status read from the checkout's copy | Killed: U6, U7 | replay |
| M9 `hook()` looks in the process directory | Killed: A6, A7 | |
| M10 refusal exits 0 | Killed: 17 tests | |
| M11 landed specs are allowed | Killed: 10 tests | |
| M12 `decide()` drops the landed mark | Killed: A5, U1 | |
| M13 holder and target swapped in route 1 | Killed: 7 tests | |
| M14 `statusOf` not anchored to the line start | **Survived** | Finding 3, inside `DONE` U5 |
| M15 `statusOf` throws when there is no Status | Killed: U5 | |
| M16 README route 2 not on a `fork/` branch | Killed: A8 | |
| M17 README route 1's first two steps swapped | Killed: A8 | |
| M18 README opens the PR upstream | **Survived** | Finding 2, inside `DONE` A8 |
| M19 nested `specs/` path counts as a spec folder | Killed: U77 | |
| R1 README says the wrong thing about what route 1 fits | **Survived** | Finding 1, inside `DONE` A8 |
| R2 README route 1 sets the wrong spec first | **Survived** | Finding 2, inside `DONE` A8 |
| R3 README route 2's PR names no repository | **Survived** | Finding 2, inside `DONE` A8 |
| R4 README route 2's branch not cut from `main` | **Survived** | Finding 2, inside `DONE` A8 |
| R5 `hook()` takes the holder from the session's directory | **Survived** | Finding 4; no behavior claims it |
| R6 commit guard prints an extra line | **Survived** | Finding 9, in baseline U8 |

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| US1-AS1 | A1, U1 | Yes |
| US1-AS2 | A2 | Yes |
| US1-AS3 | A3 | Yes, real hook and real `feature.mjs` |
| US1-AS4 | A4 | Yes, real hook and linked worktree |
| US1-AS5 | A5, U10, U11 | Yes |
| US2-AS1 | A6, U12 | Yes |
| US2-AS2 | A7 | Yes |
| US3-AS1 | A8, U13, U14 | Yes, but weaker than the text (findings 1 and 2) |

FR-001 to FR-011 each have at least one test that exists and runs. FR-001 and SC-003 (the refused set does not change) rest on U2 to U4, M11 and the unchanged spec 010 tests. "The holder has landed" is covered at unit level only (U3). Untested criteria: none. Tests tracing to nothing: none.

## What was not audited

- Mutation was sampled by hand, not exhaustive. U2 to U4, U8, U12, A3 and A4 rely on the mutants in the cycle log, which were not replayed.
- Coverage: no tool in the profile.
- Both routes were tested in fixture repositories. Neither has been followed by hand on the real fork since the README section was written (T035).
- The rows changed in `.fork/ci/README.md` were read for accuracy; no test covers them.
- The unchanged parts of the guard (shell modes, grants, snapshots) and fork issue #40.
