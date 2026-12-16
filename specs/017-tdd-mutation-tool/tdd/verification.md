---
feature: 017-tdd-mutation-tool
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # rubric graded against
verified_at: fe9816dc # short SHA audited
behaviors: 115
proven: 112
likely: 2
test_after: 1
no_test: 0
high_smells: 0
criteria_total: 16
criteria_covered: 16
mutation_score: sampled 76/79 # 76 killed, 3 survived, 0 could not run; 6 files; mutate.mjs 1.0.0; mutants chosen by the implementer (33) and the auditor (46)
mutants_survived: 3 # none equivalent
suite: 672 passed, 0 failed, 51s
---

# TDD Verification: a mutation tool for the TDD audit

**Verdict: FAIL.** Three new mutants survive inside the `DONE` behaviors U90 and U95, and U99 has no recorded red or
mutant, so it counts as test-after. All 59 saved mutants are killed, the 11 earlier survivors included. What is left is
small, but the fixes also brought in two new defects that matter.

This is a re-audit of `bd29fcb9..fe9816dc`, after the FAIL at `bd29fcb9`. The auditor wrote none of the code or tests.

## The earlier findings

| # | State | Evidence |
| --- | --- | --- |
| 1 | Closed, with a side effect | Long and many failures now kill (U87). The new rule is too wide: new finding 2 |
| 2 | Mostly closed | Links, folders and letter case are refused, and so is a list that is the report (U88). A link to a file that doesn't exist yet still gets through: new finding 3 |
| 3 | Closed | The earlier reproductions now give *survived* for the harmless mutant, with a git tag and with the cache |
| 4, 5 | Closed | U90 and U91; both reproduced as fixed. M68 shows that only standard output is tested |
| 6 | Mostly closed | A missing folder is refused before the run (U92). A report path that is itself a folder isn't: new finding 4 |
| 7, 8, 9 | Closed | U93, U94, U95 |
| 10 | Closed | A changed `.env` is named, exit 2 (U96). Files inside ignored folders are a documented limit |
| 11 to 18 | Closed | M36, M37, M39, M43 to M49 and M51 are killed, and U87 covers finding 18. Finding 17 was a real defect, and is fixed |
| 19 | Closed as a test, not as evidence | U99 runs Python and Deno through the command, but see the next section |
| 20, 21 | Closed | 8 s instead of 3 s; the unused import is gone |

**T080 in the module test is enough.** The command calls `resetCopy` before every mutated run, and M26 pins that call.
The auditor also ran the original case through the command, and it passes.

## Test-first evidence

Lane: fork feature. The 101 PROVEN and 1 LIKELY (U4) behaviors of the first audit stand: their evidence didn't change.
All 13 new cycles (76 to 88) were replayed in a throwaway clone, with the cycle's test on its parent's sources.

| Behavior | Class | Evidence |
| --- | --- | --- |
| U87 to U96, U98 | PROVEN | red recorded and seen again; test and code in one commit |
| U97 | LIKELY | passed on its first run; cycle 86 records a killed mutant and its restore |
| U99 | TEST_AFTER | no cycle, red or mutant in the log, and no saved mutant names it. The code it checks came earlier |

Two behaviors were classified by the first-run rule (U4, U97).

**The admitted error is true and complete.** U92's own test fails at its commit `bd0959cf`, although the log first said
green, and is fixed in `00089c95`. The other 12 tests pass at their own commits. This is LOW: the red is real and the log corrects itself.

**U89's red is weak** (LOW). It is a `TypeError` in the test's own setup, because `run.cache` didn't exist, and says
nothing about git state. M58, M69 and M71 show that the test does check it.

**Changed tests.** None was weakened. U24's second case had to change, because the reset now undoes a leftover git
filter. It still checks the exact message, and M12 is still killed. U62's limit rose from 3 to 8 s, as asked.

**Tasks.** T070 to T085 are ticked and their behaviors are `DONE`.

## Findings

### Product defects

Each was reproduced with the unmodified tool in a throwaway clone.

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| 1 | MED | **New: the tool can't run at all for a user with `core.fsmonitor = true`** in their git settings. Git then puts a socket in the copy's `.git`, and `cpSync` refuses to copy it: `could not make the copy: Please open an issue with this stack trace …`. It worked at `bd29fcb9`. Turning fsmonitor off for the copy's git commands fixes it | `.fork/ci/lib/mutate-copy.mjs:67`, `:18` |
| 2 | MED | **New: a suite that never ran its tests is a kill.** The rule for lost counts accepts every `fail: tests failed`, also when there were no counts to lose. A TypeScript type error gives *killed* with `"tests": "suite"` but *could not run* with the test file, as the README promises for both. Breaks FR-018 and the new wording of verdict rule 8. The record is marked `nonAssertion`, but the score counts it | `.fork/ci/lib/mutate-verdict.mjs:12`, `:20` |
| 3 | LOW | `--report` through a link whose target doesn't exist yet creates that file in the real worktree, exit 0. It can't overwrite anything (rest of earlier finding 2) | `.fork/ci/bin/mutate.mjs:73` |
| 4 | LOW | `--report` that names an existing folder fails only after the whole run, with `internal error` and the results lost (rest of earlier finding 6) | `.fork/ci/bin/mutate.mjs:237` |
| 5 | LOW | New: an ignored file that can't be read, or is larger than 2 GB, stops the tool before it starts, although the copy never needs it | `.fork/ci/lib/mutate-copy.mjs:229` |
| 6 | LOW | New: the SIGHUP handler overrides `nohup`, so a run started with it now ends when the terminal closes | `.fork/ci/bin/mutate.mjs:287` |
| 7 | LOW | Older, not from the fixes: in a suite run, code that calls `process.exit(0)` in a file with a single test counts as a passing file, so the mutant *survived*. The same test by itself gives *could not run* | `.fork/ci/lib/mutate-verdict.mjs:17` |

### Test gaps

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| 8 | HIGH | U95 tests line endings and `ident`, not filters (M73) or `working-tree-encoding` (M74), which its title and code also cover | `.fork/ci/test/mutate-copy.test.mjs:344` |
| 9 | HIGH | U90 closes only standard output. With standard error closed, which carries the progress under `--only`, the guard can go and the run folder stays (M68) | `.fork/ci/test/mutate-audit.acceptance.test.mjs:47` |
| 10 | HIGH | U99 has no red and no recorded mutant, so nothing on record shows that it can fail. It blocks by the rubric's `TEST_AFTER` rule | `.fork/ci/test/mutate-audit.acceptance.test.mjs:116` |

No `HIGH` smell was found in the new tests. The new file passed three more runs in a row, about 29 s each.

## Mutation results

`sampled 76/79`: 76 killed, 3 survived, 0 could not run. Tool: `mutate.mjs` 1.0.0, at `fe9816dc`, 6 min. The evidence
is `mutation-report.json`. The mutants were chosen: M1 to M33 by the implementer, M34 to M79 by the auditor. Files:
`bin/mutate.mjs`, `lib/mutate-copy.mjs`, `lib/mutate-list.mjs`, `lib/mutate-run.mjs`, `lib/mutate-verdict.mjs` and
`lib/tdd-target.mjs`.

- **Saved list**: 59 of 59 killed. It ran together with the 20 new mutants, M60 to M79, of which 17 were killed. The
  new ones are only in code changed since `bd29fcb9`.
- **Rewritten mutants**: M30, M42, M43 and M46 make the same fault in the new text. M36 is now harder to notice: it
  removes one of two waits. M58 was about the index only and now removes the whole git-state restore; its test still
  checks the index. None was weakened. M36, M37, M39, M43 to M49 and M51 now name the new tests.
- **Checked by hand**: a separate script ran the named tests for all 79 mutants without the tool. All 79 verdicts agree.
- **Kills without an assertion failure**, all fair: M10, M37, M40, M57. No kill came from the full suite only.

| Survivor | Behavior | What the fault does | Judgment |
| --- | --- | --- | --- |
| M68 | U90 | a closed standard error crashes the tool | Real gap, finding 9. Reproduced: the run folder stayed |
| M73 | U95 | a git filter changes a file at the reset | Real gap, finding 8. Reproduced: the run stopped with exit 2 |
| M74 | U95 | a file's `working-tree-encoding` is applied | Real gap, finding 8. Reproduced: the copy could not be made |

## Traceability

The first audit's table stands, and its remarks on findings 1 and 3 to 5 no longer apply. "Documents" means that the
tests check the text an auditor follows; the two audits are the end-to-end evidence.

| Criterion | Tests | End to end |
| --- | --- | --- |
| US1-AS1 | A1, U41, U67, U99 | Yes |
| US1-AS2 | A2, U42, U52 | Yes |
| US1-AS3 | A3, U14 | Yes |
| US1-AS4 | A4, U22, U23, U89 | Yes |
| US1-AS5 | A5, U57 to U59, U88, U90, U91, U96, U97 | Yes |
| US1-AS6 | A6, U32, U60 | Yes |
| US1-AS7 | A7, U51, U87 | Yes |
| US2-AS1 | A8, U71, U72 | Documents |
| US2-AS2 | A9, U53, U67 | Documents; the report itself end to end |
| US2-AS3 | A10, U54 | Yes |
| US2-AS4 | A11 | Documents |
| US2-AS5 | A12 | Documents |
| US3-AS1 | A13, U78 | Yes |
| US3-AS2 | A14 | Yes |
| US3-AS3 | A15, U79 | Yes |
| US3-AS4 | A16 | Documents |

Untested criteria: none. Tests tracing to nothing: none.

## What was not audited

- The score is a sample. Mutants were not tried on the document text, the test helpers or the adapter.
- Code that didn't change since `bd29fcb9` was not read again, apart from what the saved mutants cover.
- Coverage: the profile has no coverage tool.
- Linux and other Node versions. Everything ran on macOS with Node 26.13.0. Letter case is tested only on a file system
  that ignores it.
- vitest and jest folders, real SQL checks, and folders whose tests need installed packages.
- Two runs at once on one worktree, and a signal during the last check after the tests.
