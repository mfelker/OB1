---
feature: 012-worktree-failure-message
verdict: PASS_WITH_GAPS
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: 4b356f28
round: 2 # round 1 FAIL at f84ae82d (M4 survived); cleared by T008 a532908d
behaviors: 4
proven: 1
likely: 1 # A2, fork rule "first-run pass with a recorded mutant"
not_applicable: 2 # A3 characterization, A4 pre-existing behavior credited to U161
test_after: 0
no_test: 0
high_smells: 0
criteria_total: 4
criteria_covered: 4 # AS4 on the code-worktree path only (Finding 2)
mutation_score: unmeasured # no mutation tool; 5 deliberate mutants, 5 killed
mutants_survived: 0
suite: 509 passed, 0 failed, 44s
---

# TDD Verification: `new` names the worktree that failed

**Verdict: PASS_WITH_GAPS.** All 5 deliberate mutants are killed (the round-1 survivor M4 included) and there is no
HIGH smell. What remains is weaker evidence: A2 is `LIKELY`, there is no mutation tool, and three MED gaps are open,
the newest being a locale dependency that T008 introduced.

**Independence:** the session that wrote the tests ran this audit. The smell pass was a fresh-context subagent (a
different one from round 1); its cited lines were re-opened, and its locale claim was reproduced here
(`LC_ALL=de_DE.UTF-8` → S012-A1 fails).

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1 | PROVEN | cycle 2 red recorded; `f36ec26d` adds the test and the `feature.mjs` change together; T008 (`a532908d`, cycle 4) strengthened it, red = M4 recorded |
| A2 | LIKELY | cycle 3 first-run pass after the code landed (`f36ec26d` → `c0e47fef`); killed mutant and restore recorded (fork rule); replayed as M1/M3: caught |
| A3 | NOT_APPLICABLE | characterization; `c189c9a3` (test only) precedes the source change; replayed as M2: caught |
| A4 | NOT_APPLICABLE | pre-existing resume behavior, unchanged by the feature; credited to U161's rerun assertions |

Behaviors classified by the first-run-mutant rule: 1 (A2).

Existing tests vs `main`: no line removed; U161 gained one assertion. `a532908d` replaced two of the feature's own
`\S` assertions with the stricter `GIT_SPEC_FAILURE`: strengthened, and its M4 red is in cycle 4. No skip, filter or threshold change.

tasks.md vs list: T001, T002, T004 `[X]` with A1/A2 `DONE`; T008 `[X]` with its finding cleared (M4 killed). T003 `[A3]` open with A3 `BASELINE` (Finding 6).

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | MED | Non-deterministic (locale): `GIT_SPEC_FAILURE` matches git's English `fatal:` and the C-locale `Permission denied`; `feature()` passes the host `LANG`/`LC_ALL` through and nothing pins them. Reproduced: `LC_ALL=de_DE.UTF-8` → S012-A1 fails. Introduced by T008. Should pin `LC_ALL=C` in the spawned env, or match a locale-free part of git's text (the quoted `spec-011-foo` target path, which feature.mjs itself does not print here) | `.fork/ci/test/feature-cli.acceptance.test.mjs:397, 413, 421` |
| 2 | MED | AS4 ("any of the above … same number") is tested only after a code-step partial (U161); no same-lane rerun after a spec-step partial. Carried from round 1 (T009 open) | test-list A4; `…acceptance.test.mjs:340-352` |
| 3 | MED | Non-deterministic (root/Windows): the chmod-based failure is ignored by root and largely by Windows, so A1/A2/U254 go loudly red (never falsely green) there; no stated skip. CI (ubuntu, non-root `runner`) is fine. Carried from round 1 (T010 open) | `…acceptance.test.mjs:400-408`, `372-383` |
| 4 | LOW | Duplicated setup: U254's hand-written chmod try/finally beside the new helper. Carried (T010) | `…acceptance.test.mjs:372-383, 400-408` |
| 5 | LOW | Label style: U161's new label says `spec 012 A3:` while the new tests use `S012-A<n>` | `…acceptance.test.mjs:346` |
| 6 | LOW | Process: T003 `[A3]` stays open because the loop never ticks a `BASELINE` task, so `/speckit-implement` sees it as open | `specs/012-worktree-failure-message/tasks.md:40` |

Round-1 Findings 4 (foreign `S012-` naming), 5 (eager U161) and 9 (A2's weaker `doesNotMatch`) were graded clean by
this round's independent pass: the prefix avoids a name clash with spec 010's own ids under exact-name `single`, and
U161's extra assertion is a cheap labelled guard. They are not re-reported; T011 stays open as an owner option.

## Mutation results

No mutation tool in the profile. Deliberate mutants on `.fork/ci/bin/feature.mjs` only, one at a time, each restored
with `git checkout` and checked clean; suite after the last: 509/509.

| Mutant | Behavior | Survived | Judgment |
| ------ | -------- | -------- | -------- |
| M1 `let step = 'spec'` → `'code'` | A1, A2 | No | caught by both |
| M2 delete `step = 'code';` | A3 | No | caught by U161 |
| M3 label by lane `${code ? "code" : "spec"}` | A2 | No | caught by A2 only: A2 is not redundant |
| M4 drop `${(e.stderr ?? e.message).trim()}` | A1, A2 (FR-004) | No | round-1 survivor, now caught by both |
| M5 `(e.stderr ?? e.message)` → `(e.message)` | A1 (FR-004) | No | caught: git's own stderr, not node's `Command failed`, is pinned |

Sampled: every changed line's behavior, 5 mutants. Not exhaustive.

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| US1-AS1 (FR-001, FR-003, FR-004) | A1 `S012-A1 …` | Yes (CLI) |
| US1-AS2 (FR-001, FR-003) | A2 `S012-A2 …` | Yes |
| US1-AS3 (FR-002, FR-003) | A3 `U161 …` | Yes |
| US1-AS4 (FR-004) | A4 `U161 …` | Yes, code-step path only (Finding 2) |

All claimed tests exist and run. Untested criteria: none outright. Tests tracing to nothing: none.

## What was not audited

- Staged lane spec-step failure: out of scope on the list (same step as upstream); not run.
- Mutation by tool: none available; 5 hand mutants on one file.
- Coverage: no coverage command in the profile.
- Root and Windows runs: reasoned about, not executed. Locale: one non-English locale (de_DE) tried.
- `setActive` failing after a successful spec `git worktree add`: no test (labelled `spec` by design, plan R1).
