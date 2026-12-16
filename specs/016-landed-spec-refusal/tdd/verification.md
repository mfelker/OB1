---
feature: 016-landed-spec-refusal
verdict: PASS_WITH_GAPS
standard: .specify/templates/overrides/tdd-test-quality-rubric.md
verified_at: e389295c
behaviors: 24 # plus U16, DROPPED (merged into A8)
proven: 13
likely: 0
test_after: 0
no_test: 0
not_applicable: 11 # characterization baselines
high_smells: 0
criteria_total: 8
criteria_covered: 8
mutation_score: unmeasured # no tool in the profile; 41 deliberate mutants, 41 killed
mutants_survived: 0
suite: 550 passed, 0 failed, 40s
---

# TDD Verification: a refusal for a landed spec names routes that work

**Verdict: PASS_WITH_GAPS.** Every behavior has test-first evidence or is a proven baseline, every criterion has a test through its real entry point, and no deliberate mutant survives. The gaps: coverage and mutation have no tool here, so strength was sampled by hand, and one MED and four LOW findings stay open.

## Audit history

| Round | Commit | Verdict | Reason |
| ----- | ------ | ------- | ------ |
| 1 | `e6d62a35` | FAIL | Six mutants survived in `DONE` behaviors A8 and U5. Full report: `git show a6f2a96a:specs/016-landed-spec-refusal/tdd/verification.md` |
| 2 | `3c2780cd` | FAIL | Findings 1 to 7 and 9 to 11 of round 1 cleared, 8 settled by the owner (T047). Four new mutants survived in A8: lost `git add`, commit pathspec or `where` step |
| 3 | `e389295c` | PASS_WITH_GAPS | A8 compares whole command lists (T048). Nothing survives |

**Independence**: the session that wrote the tests ran the audit and wrote this report. Fresh-context subagents did the smell and coverage passes: one in round 1, and another in rounds 2 and 3 that made its own pass before reading the earlier report. Round 3 was a re-check of the one changed test file and the records, not a new full pass; nothing else under `.fork/` changed after round 2.

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1, A2, A5, U6, U10 | PROVEN | Reds in "Opening"; `90b01f26` adds the tests and no guard code. Source follows in `e49d41f4` and `e8c48801` |
| U5 | PROVEN | Cycle 1 red; `30697729` |
| U1 | PROVEN | Cycle 2 red; `4f1c0021` |
| A6, A7 | PROVEN | Cycle 5 reds; `cbae8bbc` |
| A8, U13, U14 | PROVEN | Cycle 6 reds; `16ac9748` |
| U17 | PROVEN | Cycle 7 red; `24b75faa` |
| A3, A4, U2, U3, U4, U7, U8, U9, U11, U12, U15 | NOT_APPLICABLE | Characterization. Every one's mutant was replayed in this audit and killed |

- A8, U5 and U8 were strengthened after their cycles, with the code already right. Their first reds stand; the added assertions rest on the mutants that used to survive.
- **Existing tests**: none removed, loosened, renamed or skipped. U80 gained a case, the `parallelSessions()` helper was split without changing what it returns, and one import gained `statusOf`.
- **`tasks.md` against the list**: every ticked task with a marker names only `DONE` or `BASELINE` behaviors.

## Findings still open

None blocks landing. No remediation tasks were added: the remaining findings are small, and the owner can take or waive them.

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | MED | A7 follows from A6: same fixture, same call, and A6 requires the exact text. Kept on purpose as the named end-to-end check for US2-AS2 (T044) | `.fork/ci/test/feature-guard.acceptance.test.mjs:829`, `:837` |
| 2 | LOW | A3 uses a plain `git commit`, while the README limits the commit to the landed spec's folder. The existing U110 covers that form against the guard | `.fork/ci/test/feature-guard.acceptance.test.mjs:736` |
| 3 | LOW | Only the first code block of each README route is compared, so a second, wrong one would go unnoticed. There is one per route today | `.fork/ci/test/feature-docs.test.mjs:204` |
| 4 | LOW | Comments in the README's code blocks are dropped unchecked, so "make the change, then:" could move below `git add`. The pattern also cuts at any `#`, though no current command has one | `.fork/ci/test/feature-docs.test.mjs:204` |
| 5 | LOW | README prose is matched by exact sentence. Neighbouring tests do the same | `.fork/ci/test/feature-docs.test.mjs` |

Checked and clean: every HIGH smell in the catalogue, and magic values, mystery guest, non-deterministic, sleepy, foreign style, bypassed utility, framework under test, assertion roulette, eager test and unclear name.

## Mutation results

No mutation tool in the profile. 41 deliberate mutants, one at a time in throwaway clones, all killed. The first 37 ran at `3c2780cd`. F1a to F1d, which survived there, and the 11 other README mutants ran against the final `feature-docs.test.mjs`. They were aimed at suspected weak spots, so this is not a score to compare with other features.

| Mutants | What was broken | Killed by |
| ------- | --------------- | --------- |
| M1, M9 | `hook()` ignores the landed set, or looks it up in the process directory | A6, A7 |
| M2 | `stagedCheck()` ignores the landed set | A1, A2, A5, A6, U6, U10 |
| M3, M4 | Only the sha form counts as landed; only the first touched spec is looked up | A2, A5; A5 |
| M5, M6 | Closing line dropped when only some paths are landed, or for a grant refusal | U10; U11 |
| M7, M8 | A failed lookup counts as landed; Status read from the checkout's copy | U9, U109; U6, U7 |
| M10, M11, M12 | A refusal exits 0; landed specs are allowed; the landed mark is dropped | 17 tests; 11 tests; A5, U1 |
| M13 | Holder and target swapped in route 1 of the refusal | 7 tests |
| M14, M15 | `statusOf` not anchored to the line start; throws with no Status | U5 |
| M19 | A nested `specs/` path counts as a spec folder | U77 |
| R5, R6 | `hook()` takes the holder from the session's directory; the commit guard prints an extra line | U15; U8 |
| N5 | The refusal tells the reader to run release | U1, U80 |
| L-U2, L-U3, L-U4 | Landed reason for any spec; landed set checked before the holder; landed folder refused with no holder | U2 and others; U3; U4 |
| L-U8, L-U12 | Any recognized Status, or any text containing "landed", counts as landed | U8, U12 and others |
| L-A3, L-A4 | `set` does not make the feature active; holder taken from the main checkout | A3; A4, U6, U7 |
| M16, R4 | README route 2 not on a `fork/` branch; not cut from `main` | A8 |
| M17, R2, N4 | README route 1: first steps swapped; wrong spec set first; wrong spec set last | A8 |
| M18, R3 | README PR command names upstream; names no repository | A8 |
| R1, N3 | README says the wrong thing about what route 1, or route 2, fits | A8 |
| N1, N2 | README route 2 doesn't start in fork-`main`; never says to skip the last `set` | A8; U17 |
| F1a, F1b, F1c, F1d | README loses route 1's `git add`, its commit pathspec, route 2's `git add`, or the `where` step | A8 |

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| US1-AS1 | A1, U1 | Yes |
| US1-AS2 | A2 | Yes |
| US1-AS3 | A3 | Yes, real hook and real `feature.mjs` |
| US1-AS4 | A4 | Yes, real hook and linked worktree |
| US1-AS5 | A5, U8, U9, U10, U11 | Yes |
| US2-AS1 | A6, U12, U15 | Yes |
| US2-AS2 | A7, U80 | Yes |
| US3-AS1 | A8, U13, U14, U17 | Yes, the README itself |

FR-001 to FR-011 and all seven edge cases have at least one test that exists and runs. Untested criteria: none. Tests tracing to nothing: none.

## What was not audited

- Mutation was sampled by hand, not exhaustive, and coverage has no tool in the profile.
- Both routes were tested in fixture repositories. Neither has been followed by hand on the real fork since the README section was written (T035, after landing).
- The rows changed in `.fork/ci/README.md` were read for accuracy; no test covers them.
- The unchanged parts of the guard (shell modes, grants, snapshots) and fork issue #40.
