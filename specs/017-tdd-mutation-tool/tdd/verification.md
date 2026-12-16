---
feature: 017-tdd-mutation-tool
verdict: PASS_WITH_GAPS # owner closure 2026-12-16 at 6a06b1a5, NOT an independent audit; the third audit below read FAIL at 89a26ea1
closed_by: owner # ended the audit loop after three rounds (T063, T086, T093); no fourth audit
closed_at: 6a06b1a5
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # rubric graded against
verified_at: 89a26ea1 # short SHA audited
behaviors: 119
proven: 116
likely: 3
test_after: 0
no_test: 0
high_smells: 0
criteria_total: 16
criteria_covered: 16
mutation_score: sampled 96/97 # 96 killed, 1 survived, 0 could not run; 6 files; mutate.mjs 1.0.0; mutants chosen by the implementer (35) and the auditors (62)
mutants_survived: 1 # not equivalent
suite: 679 passed, 0 failed, 48s
---

## Owner closure (2026-12-16, at `6a06b1a5`)

**This is the owner's decision, not an independent audit.** The last independent audit read FAIL at `89a26ea1` because of
one test gap (finding 1, M83). The owner chose to have findings 1 to 5 fixed and then close, instead of a fourth audit.

What stands behind it, all run by the implementer:

- Findings 1 and 2: the tests of U102 and U101 are stronger. M83 is now killed, and so is the new M98.
- Findings 3, 4 and 5: fixed test-first as U104 to U107, cycles 94 to 97 of `cycle-log.md`. `npm test` folders still can't
  judge a mutant; the message now says why, and the README lists it as a limit.
- Suite: 683 of 683 at `6a06b1a5`.
- Mutation run on the whole list at `6a06b1a5`: `sampled 103/103`, 0 survived, 0 could not run.

The gaps accepted with this closure:

- Nobody independent has read the work after `89a26ea1`. Earlier rounds of fixes did bring in new defects.
- Closing the terminal stops the tool, under `nohup` too.
- In a suite run, a mutant that makes a test file call `process.exit(0)` can look like a pass.
- The mutation score is a sample of chosen mutants.
- Findings 6 and 8 stay as noted: U100's test can't fail on Linux, and cycle 90's red came from a stub.

The counts in the front matter and the report below are the third audit's, unchanged.

# TDD Verification: a mutation tool for the TDD audit

**Verdict: FAIL.** One new mutant, M83, survives inside the `DONE` behavior U102: its test follows a link with an
absolute target only. That is the only blocking finding, and it is a gap in one test, not a defect in the tool. All 81
saved mutants are killed, the second audit's ten findings are closed or documented, and no behavior is test-after any more.

This is the third audit, of `fe9816dc..89a26ea1`, after the FAIL at `fe9816dc`. The auditor wrote none of the code or
tests. The tree was clean at `89a26ea1` when it started.

## The second audit's findings

| # | State | Evidence |
| --- | --- | --- |
| 1 | Closed | U100. M85 is killed. Run through the command with `core.fsmonitor = true` in the user's settings: right verdicts, a suite run included, no folder and no monitor process left |
| 2 | Closed | U101. A TypeScript type error with `"tests": "suite"` could not run. M88 to M95 are killed |
| 3 | Closed for `--report`, with a test gap | Links with a relative target and chains of links are refused too (tried by hand). The test pins the absolute case only: new finding 1. The default report path isn't checked: new finding 3 |
| 4 | Closed | A report path that is a folder is refused before the run. M84 is killed |
| 5 | Closed, with a side effect | U103. M86 is killed. Ignored files are now compared by size and time, not content: new finding 4 |
| 6, 7 | Documented, not fixed | `nohup` and `process.exit(0)` in a suite run are limits in `.fork/ci/README.md`. The owner has not accepted them yet: new finding 7 |
| 8 | Closed | M73 and M74 are killed by U95's new test |
| 9 | Closed | M68 is killed by U90's new test |
| 10 | Closed | U99 has a recorded mutant for each test, M80 and M81, with the failure and `restored: true` |

## Test-first evidence

Lane: fork feature. The classes of A1 to A16 and U1 to U98 are those of the two earlier reports. They were not all
replayed again. Checked now: every behavior's test exists and ran, the log has an entry for each, and 8 older reds
(U14, U21, U24, U30, U37, U44, U52, U85) fail in a throwaway clone as the log says.

The five new cycles (89 to 93) were replayed in a throwaway clone, each cycle's test on its parent's sources. All five
fail there and pass at their own commit.

| Behavior | Class | Evidence |
| --- | --- | --- |
| A1 to A16, U1 to U3, U5 to U96, U98 | PROVEN | earlier reports; sample replayed |
| U100, U102, U103 | PROVEN | red recorded and seen again; test and code in one commit |
| U101 | PROVEN | two cycles. Cycle 91's red is seen again. Cycle 90's is a stub red: finding 8 |
| U4, U97 | LIKELY | first-run rule, as before |
| U99 | LIKELY | first-run rule: the tests passed on their first run, and the log now records M80 and M81 with their failures and `restored: true`. Both were run again with the tool and by hand: killed by U99's own tests |

Three behaviors are classified by the first-run rule (U4, U97, U99).

**History.** The five fix commits are 8 to 12 seconds apart, and the first comes 55 seconds after the commit of the
second audit's report, so they were committed in one batch after the work. Each has its test and code together, which
the rubric accepts with a recorded red. History can't show more than that.

**Changed tests.** None was weakened, in this round or before. Since `fe9816dc` the test files only gained lines: five
new tests, and one more check in each of U99's two tests. In the whole range, `self-test-needed.test.mjs` moved the TDD
profile from the "false" list to the "true" list, which is behavior U77, and `section()` moved from `tdd-docs.test.mjs`
to a helper unchanged.

**Tasks.** T087 to T092 are ticked, and every behavior they name is `DONE`. T092 is ticked although its own note says
the owner has yet to accept two limits: finding 7.

## Findings

Ordered by severity. Only finding 1 blocks. The product defects were each reproduced with the unmodified tool on a
fixture repository in the scratch folder.

| # | Severity | Kind | Finding | Evidence |
| --- | --- | --- | --- | --- |
| 1 | HIGH, blocks | Test gap | **U102's test doesn't pin how a link's relative target is resolved** (M83 survives). The test makes its link with an absolute target, so resolving against the wrong folder goes unnoticed. With M83, `--report <worktree>/recipes/x/x.json`, where `x.json` is a link to the missing `y.json`, is accepted when the tool is started from another folder: exit 0, and the report lands in that folder. The unmodified tool refuses it. Nothing is written into the worktree either way, so the weight is small. One more case in the test closes it | `.fork/ci/test/mutate-audit.acceptance.test.mjs:247`; code `.fork/ci/bin/mutate.mjs:73` |
| 2 | MED | Test gap | U101's command test checks only that both mutants could not run, not why. It would also pass if Deno failed on the unmodified copy. U99's tests had the same weakness until this round. M94 and M95 show that it catches the regression today | `.fork/ci/test/mutate-audit.acceptance.test.mjs:240` |
| 3 | LOW | Defect | **The default report path is not checked the way `--report` is.** If `tdd/mutation-report.json` is a link, the tool writes through it. A link to `recipes/x/m.mjs` got that source file overwritten, exit 0 and no message, because the check for changed files runs before the report is written. A link to a missing file creates it. It needs someone to plant the link | `.fork/ci/bin/mutate.mjs:235`, `:267`, `:280` |
| 4 | LOW | Defect | Side effect of U103: an ignored file such as `.env` that is touched or saved again with the same content during a run is now reported as changed, and the run exits 2. A change of the same size with the old time put back is not noticed | `.fork/ci/lib/mutate-copy.mjs:246` |
| 5 | LOW | Defect | Three unhelpful messages, each with exit 2 and nothing written. `--report` through a loop of links, and below a regular file, give `internal error` with a stack. In a folder whose tests run through `npm test`, `"tests": "suite"` always gives `full suite has no passing test on the unmodified copy`, although the suite passed: the adapter has no counts for npm scripts. The README's limits don't say so, and the two npm cases in U101's unit test are paths the command can't reach | `.fork/ci/bin/mutate.mjs:73`; `.fork/ci/lib/mutate-verdict.mjs:32`; `.fork/ci/test/mutate-run.test.mjs:133` |
| 6 | LOW | Test gap | U100's test passes on Linux with or without the fix, as the log says, so Fork CI on Linux doesn't check it. The Deno and Python tests (U99, U101) are skipped where those programs are missing; both ran here | `.fork/ci/test/mutate-copy.test.mjs:383`; `.fork/ci/test/mutate-audit.acceptance.test.mjs:128`, `:229` |
| 7 | LOW | Record | T092 is ticked, but two of its five items are limits that the owner has yet to accept: closing the terminal under `nohup`, and `process.exit(0)` in a suite run, which can report *survived* for a mutant that stopped the tests | `specs/017-tdd-mutation-tool/tasks.md:268`; `.fork/ci/README.md:143` |
| 8 | LOW | Record | Cycle 90 logs the red `Error: not implemented: showsFailedTests`. No stub was committed, so at the parent commit the test fails with an import `SyntaxError` instead. Either way it failed before the code, and it shows only that the function was missing. Cycle 91 has the red about behavior | `specs/017-tdd-mutation-tool/tdd/cycle-log.md:952` |

No `HIGH` smell was found. All seven `mutate-*` test files and the helper were read again in full.

## Mutation results

`sampled 96/97`: 96 killed, 1 survived, 0 could not run. Tool: `mutate.mjs` 1.0.0, at `89a26ea1`, 5 min. The
evidence is `mutation-report.json`. The mutants were chosen: M1 to M33, M80 and M81 by the implementer, M34 to M79 by
the earlier auditors, M82 to M97 by this one. Files: `bin/mutate.mjs`, `lib/mutate-copy.mjs`, `lib/mutate-list.mjs`,
`lib/mutate-run.mjs`, `lib/mutate-verdict.mjs` and `lib/tdd-target.mjs`.

- **Saved list**: 81 of 81 killed, run by itself first (`sampled 81/81`, 3 min 9 s), then again with the new ones.
- **New mutants**: M82 to M97, 16 mutants, only in code that changed since `fe9816dc`. 15 killed, 1 survived.
- **What the implementer changed in the list** since the second audit: M42, M60 and M75 make the same fault in the new
  text. M68, M73 and M74 name the new tests. M80 and M81 are new. None was weakened or removed.
- **M33** edits `lib/tdd-target.mjs`, which this feature did not change. It shows that a broken adapter in the copy is
  not used. It stays in the list and in the count; it says nothing about this feature's tests.
- **Checked without the tool**: 41 mutants (25 saved, all 16 new) were applied by plain text replacement in a second
  throwaway clone and their named tests run through the adapter. All 41 verdicts agree with the tool's.
- **Kills without an assertion failure**, all fair faults: M10, M37, M40, M57, M73, M74, M85, M86, M97. In each the
  code throws where the fault lies. No kill came from the full suite only.

| Mutant | Behavior | Survived | Judgment |
| --- | --- | --- | --- |
| M82 `mutate.mjs:73` link to a missing file not followed | U102 | No | caught |
| M83 `mutate.mjs:73` relative link resolved against the current folder | U102 | Yes | Real gap, finding 1. Not equivalent: reproduced by hand, the report is accepted and misplaced |
| M84 `mutate.mjs:238` folder check removed | U102 | No | caught |
| M85 `mutate-copy.mjs:18` monitor not turned off | U100 | No | caught, on macOS |
| M86 `mutate-copy.mjs:246` ignored files hashed again | U103 | No | caught |
| M87 `mutate-copy.mjs:246` ignored files compared by size alone | U96 | No | caught by U96's same-size change |
| M88 to M93 `mutate-run.mjs:105` to `:113`, each condition of the rule | U101 | No | caught by the unit test |
| M94 `mutate-run.mjs:95`, M95 `mutate-verdict.mjs:17` every failed run is a kill again | U101 | No | caught by the command test |
| M96 `mutate-run.mjs:104` line limit 61 | U87 | No | caught |
| M97 `mutate-run.mjs:119` result file without runtimes | U40 | No | caught |

## Traceability

The earlier table stands. The four new behaviors trace to requirements that already had tests. "Documents" means that
the tests check the text an auditor follows; the three audits are the end-to-end evidence for those rows.

| Criterion | Tests | End to end |
| --- | --- | --- |
| US1-AS1 | A1, U41, U67, U99 | Yes |
| US1-AS2 | A2, U42, U52 | Yes |
| US1-AS3 | A3, U14 | Yes |
| US1-AS4 | A4, U22, U23, U89 | Yes |
| US1-AS5 | A5, U57 to U59, U88, U90, U91, U96, U97, U100, U102, U103 | Yes |
| US1-AS6 | A6, U32, U60 | Yes |
| US1-AS7 | A7, U51, U87, U101 | Yes |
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

- The score is a sample. No mutants on the document text, the test helpers or the adapter.
- The evidence classes of A1 to A16 and U1 to U98 are carried over, after the checks named above.
- All five source files were read in full, but defects were looked for mainly in the lines changed since `fe9816dc`.
- Coverage: the profile has no coverage tool.
- Linux and other Node versions. Everything ran on macOS with Node 26.13.0 and git 2.52.0. U100 can't fail on Linux.
  Letter case is tested only on a file system that ignores it.
- vitest and jest folders, real SQL checks, and folders whose tests need installed packages.
- Two runs at once on one worktree, and a signal during the last check after the tests.
- Whether turning the file monitor off for the tool's own `git status` rewrites the real repository's index for a user
  who has the monitor on.
- Speed. The suite takes 48 s and the full list about 5 min.
