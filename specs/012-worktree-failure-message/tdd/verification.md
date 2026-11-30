---
feature: 012-worktree-failure-message
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: f84ae82d
behaviors: 4
proven: 1
likely: 1 # A2, fork rule "first-run pass with a recorded mutant"
not_applicable: 2 # A3 characterization, A4 pre-existing behavior credited to U161
test_after: 0
no_test: 0
high_smells: 1
criteria_total: 4
criteria_covered: 4 # AS4 only on the code-worktree path, see Finding 2
mutation_score: unmeasured # no mutation tool in the profile; 4 deliberate mutants, 3 killed
mutants_survived: 1
suite: 509 passed, 0 failed, 51s
---

# TDD Verification: `new` names the worktree that failed

**Verdict: FAIL.** A mutant that drops git's error text from the partial message survives every test, inside DONE
behavior A1, which claims FR-004 ("git's error text"): `spec worktree failed: \S` matches the `.` of the rerun advice.

The discipline itself holds. The one real red (A1) is recorded and corroborated by history. The label fix is pinned
on both sides by killed mutants. No existing test was weakened. The failing gap is a vacuous regex, and it is cheap
to fix (T008).

**Independence:** the session that wrote the tests ran this audit. The smell pass was delegated to a fresh-context
subagent; every finding it cited was re-opened at its `file:line` and the decisive one replayed as a mutant (M4) here.

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1 | PROVEN | cycle 2 red recorded (`…; code worktree failed: fatal: could not create leading directories …`); `f36ec26d` adds the test and the `feature.mjs` change together |
| A2 | LIKELY | cycle 3 first-run pass (code landed in `f36ec26d`, test in `c0e47fef`); a killed mutant (`step` starts `'code'`) and its restore are recorded, so the fork rule applies. Replayed here as M1: caught |
| A3 | NOT_APPLICABLE | characterization; `c189c9a3` (test only) precedes the source change in `f36ec26d`; mutant recorded in cycle 1, replayed as M2: caught |
| A4 | NOT_APPLICABLE | pre-existing behavior (resume keeps the number) the feature did not change; credited to U161's existing rerun assertions |

Behaviors classified by the first-run-mutant rule: 1 (A2).

Existing tests: `git diff main -- .fork/ci/test/feature-cli.acceptance.test.mjs` removes no line; U161 gained one assertion
(strengthened, not weakened). No skip, filter, or threshold change.

tasks.md vs list: T001, T002, T004 ticked with A1/A2 `DONE`, consistent. T003 `[A3]` is unticked and A3 is `BASELINE`;
that is what the loop's rule requires, but `/speckit-implement` would read T003 as open work (Finding 8).

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | HIGH | Vacuous assertion / surviving mutant in DONE A1 (and A2): `spec worktree failed: \S` is meant to pin "git's error text" (FR-004, US1-AS1) but `\S` matches the `.` in `. Fix the cause…`. Mutant M4 (drop `${(e.stderr ?? e.message).trim()}`) passes A1, A2 and U161. Should assert text only git produces, e.g. `spec worktree failed: fatal: .*Permission denied` | `.fork/ci/test/feature-cli.acceptance.test.mjs:407,417`; `.fork/ci/bin/feature.mjs:47` |
| 2 | MED | AS4 ("any of the above … rerun finishes with the same number") is tested only on the code-worktree path (U161). No test reruns after a spec-step partial; U254's rerun is a refusal (different lane), not a resume. The list's A4 overstates coverage for the paths A1/A2 create | test list A4 row; `…acceptance.test.mjs:340-352, 371-389` |
| 3 | MED | Non-deterministic under root or Windows: the spec-step failure relies on `chmod 0o555`, which root ignores (exit 0, A1/A2 go falsely red, e.g. in a root scratch CT); shared with pre-existing U254. CI runs non-root, so it is green there. Should skip with a reason on `process.getuid?.() === 0` / win32, as `principle-v-guard.test.mjs:103` does with `t.skip` | `…acceptance.test.mjs:394-401` (helper), `371-383` (U254) |
| 4 | MED | Foreign style: the file is "Spec 010 outer loop" with `U<n>` ids; the new `S012-A<n>` scheme is unexplained in the file. A2's assertions and A1's last `match` carry no message, unlike their neighbours | `…acceptance.test.mjs:1-3, 404, 410, 413, 417-418` |
| 5 | MED | Eager test: U161 now pins two features' behaviors (spec 010 resume + spec 012 A3 label); its name does not mention the label | `…acceptance.test.mjs:340, 346` |
| 6 | LOW | Duplicated setup: U254 keeps its own chmod try/finally beside the new helper (it needs several calls in the window); a `withWorktreesReadOnly(repo, fn)` would serve both and hold Finding 3's guard once | `…acceptance.test.mjs:371-383, 394-401` |
| 7 | LOW | A1 builds `forkWithUpstream()` though a fork-lane `new` needs only `forkRepo()` | `…acceptance.test.mjs:405` |
| 8 | LOW | Process: T003 `[A3]` stays unticked because A3 is `BASELINE`, so the handoff to `/speckit-implement` shows a finished test task as open | `specs/012-worktree-failure-message/tasks.md:40` |
| 9 | LOW | A2 asserts `doesNotMatch(/code worktree failed/)`, weaker than FR-003 ("MUST NOT name a worktree that did not fail"); A1 uses `/code worktree/` | `…acceptance.test.mjs:418` |

## Mutation results

No mutation tool in the profile. Deliberate mutants on `.fork/ci/bin/feature.mjs` (the only source the feature changed),
each restored with `git checkout` and checked clean; suite re-run after the last: 509/509.

| Mutant | Behavior | Survived | Judgment |
| ------ | -------- | -------- | -------- |
| M1 `let step = 'spec'` → `'code'` | A1, A2 | No | caught by both |
| M2 delete `step = 'code';` | A3 | No | caught by U161 |
| M3 label by lane: `${code ? "code" : "spec"}` | A2 | No | A1 passes, A2 fails: A2 is not redundant with A1 |
| M4 drop `${(e.stderr ?? e.message).trim()}` | A1 (FR-004) | **Yes** | real survivor; Finding 1 |

Sampled: all 4 behaviors' code paths; 4 mutants. Not exhaustive.

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| US1-AS1 (FR-001, FR-003, FR-004) | A1 `S012-A1 …` | Yes (CLI); FR-004 git text not pinned (F1) |
| US1-AS2 (FR-001, FR-003) | A2 `S012-A2 …` | Yes |
| US1-AS3 (FR-002, FR-003) | A3 `U161 …` | Yes |
| US1-AS4 (FR-004) | A4 `U161 …` | Yes, code path only (F2) |

All claimed tests exist and run. Untested criteria: none outright (AS4 partial). Tests tracing to nothing: none.

## What was not audited

- Staged lane: no test runs `new --lane staged` into a spec-step failure; the list puts it out of scope (same step as upstream).
- Mutation by tool: none available; 4 hand mutants only, on one file.
- Coverage: no coverage command in the profile.
- Root / Windows runs: reasoned about (Finding 3), not executed.
- `setActive` failing after a successful spec `git worktree add` (labelled `spec` by design, plan R1): no test.
