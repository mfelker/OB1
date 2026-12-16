---
feature: 017-tdd-mutation-tool
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # rubric graded against
verified_at: bd29fcb9 # short SHA audited
behaviors: 102
proven: 101
likely: 1
test_after: 0
no_test: 0
high_smells: 0
criteria_total: 16
criteria_covered: 16
mutation_score: sampled 48/59 # 48 killed, 11 survived, 0 could not run; 6 files; mutate.mjs 1.0.0; mutants chosen by the implementer (33) and the auditor (26)
mutants_survived: 11 # none equivalent
suite: 651 passed, 0 failed, 43s
---

# TDD Verification: a mutation tool for the TDD audit

**Verdict: FAIL.** Eleven mutants survive inside behaviors marked `DONE`, and the tool itself reports a mutant that the
full suite catches as *survived* when the failure output is longer than 60 lines. The test-first discipline is sound:
the faults are in what the tests leave out, not in how they were written.

The audit was independent: the auditor wrote none of the code or tests.

## Test-first evidence

Lane: fork feature, so the base rules apply. All 74 cycles in the log that name their own test were replayed in a
throwaway clone: the cycle's test files on its parent commit's sources. 73 failed and 1 passed, as the log says.

| Behavior | Class | Evidence |
| --- | --- | --- |
| U1 to U3, U5 to U56, U83 to U86 | PROVEN | one commit each holds the test and its code; red recorded, and seen again in the replay |
| U4 | LIKELY | passed on its first run; the log records a killed mutant and its restore (`0527ead1`), so the fork's first-run rule applies |
| A1 to A7, A10, A13 to A15, U57 to U70, U78 to U80 | PROVEN | 28 `todo` tests at `0521964b`, before any module; all 28 fail there. The code came in `b635856e`, which only removed `todo` |
| A8, A9, A11, A12, A16, U71 to U77, U81, U82 | PROVEN | one commit each; red recorded, and seen again in the replay |

One behavior was classified by the first-run rule. In the first cycle of a module the log's red is `not implemented`
from a stub that was never committed. The replay gives "module not found" instead, so the stub can't be checked; the
test fails either way.

**Existing tests.** None was weakened. `self-test-needed.test.mjs:29` moves the TDD profile from the negative to the
positive cases, which is behavior U77, and adds a new negative case. `tdd-overrides.test.mjs:23` adds two reviewed
sections and removes none. `section()` moved unchanged to a helper.

**Tasks.** Every ticked task's behaviors are `DONE`, and every behavior has a task. No discrepancy between the log and
the history was found.

**Admitted deviations.** Both are LOW and change no class. The suite ran per component instead of per cycle; nothing
imported the new modules, so little could have been missed. One step closed 28 outer behaviors; their reds were
recorded first, but each was the same stub message, so they say little about any one behavior, and several wiring
mistakes of that step could go unnoticed. Nine of the eleven survivors are in that command's wiring (all but M37 and M39),
which is where this deviation cost something.

## Findings

### Product defects

Each was reproduced with the unmodified tool in a throwaway clone, on fixture repositories. Finding 1 was also
reproduced on this feature's own tree.

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| 1 | HIGH | **A fault that the full suite catches is reported as *survived*** when the suite's failure output is longer than 60 lines. The adapter reads a suite's counts from the last 60 lines (`lib/exec.mjs:4`), and Node prints them before the failure details. Three failing tests, or one with a long diff, are enough, so the worse the fault, the likelier the wrong verdict. The report says `full suite: unclear: the test counts could not be read`, but the score counts a survivor. With `"tests": "suite"` the verdict is *could not run*. Breaks US1-AS7, FR-017 and verdict rule 10. The adapter's `result.json`, which the tool already reads, has `outcome: "fail"` | `.fork/ci/lib/mutate-verdict.mjs:65`, `.fork/ci/bin/mutate.mjs:159` |
| 2 | MED | **`--report` can overwrite a source file in the real worktree**, with exit code 0. The guard compares text, so a path through a link, or with other letter case on macOS, passes it. `--list tdd/mutation-report.json` also has its list overwritten by the default report (C3). Breaks FR-002 and C1 | `.fork/ci/bin/mutate.mjs:66`, `:222` |
| 3 | MED | **A harmless mutant can be reported as *killed* because of the mutant before it.** The reset restores files, but not the copy's git state (tags, branches, settings) or the run's cache folder, and still records `restored: true`. A test that makes and removes a tag, stopped half-way by one mutant, then fails for the next. Breaks FR-008 | `.fork/ci/lib/mutate-copy.mjs:154`, `.fork/ci/lib/mutate-run.mjs:47` |
| 4 | MED | **A closed output pipe crashes the tool** (`mutate.mjs \| head -1`): an uncaught `EPIPE`, no report, and the run folder stays. Breaks FR-006, C6 and C8 | `.fork/ci/bin/mutate.mjs:219` |
| 5 | MED | **Closing the terminal (SIGHUP) leaves the test process running** and the run folder behind. Only SIGINT and SIGTERM are handled, and the tests run in a process group of their own. Breaks C6 and C7 | `.fork/ci/bin/mutate.mjs:270` |
| 6 | LOW | `--report` in a folder that doesn't exist fails only after the whole run, and the results are lost | `.fork/ci/bin/mutate.mjs:262` |
| 7 | LOW | `--timeout-sec` above 2147483 becomes 1 ms, so every mutant is *could not run: timed out* | `.fork/ci/lib/mutate-run.mjs:61` |
| 8 | LOW | `"edits": [null]` and an unreadable file in the worktree end in `internal error` with a stack, not a message that names the problem | `.fork/ci/lib/mutate-list.mjs:16`, `.fork/ci/lib/mutate-copy.mjs` `snapshot` |
| 9 | LOW | With `text=auto` in `.gitattributes`, the reset changes CRLF files to LF, so the copy isn't the real code (FR-004). In the case tried, the mutants could not run; no wrong verdict was seen | `.fork/ci/lib/mutate-copy.mjs:154` |
| 10 | LOW | The check of the real worktree skips files that git ignores. A test that overwrote `.env` gave exit 1 and no warning (FR-003 says "the real worktree's files") | `.fork/ci/lib/mutate-copy.mjs:26` |

### Test gaps

| # | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| 11 | HIGH | Nothing tests that the copy's git commands ignore the caller's `GIT_*` variables (M37) or the user's own hooks (M39). With M37 and `GIT_DIR` set, as in a git hook, the tool commits to **another real repository**: confirmed by hand. The current code is right, but unguarded | `.fork/ci/test/mutate-copy.test.mjs:58`, `.fork/ci/test/mutate-cli.acceptance.test.mjs:66` |
| 12 | HIGH | `--report` into a separate code worktree is not tested (M43) | `.fork/ci/test/mutate-cli.acceptance.test.mjs:294` |
| 13 | HIGH | `restored: true` is asserted only on runs where the reset worked, so claiming it without a reset passes (M45). The cycle log's recorded mutants rely on this field | `.fork/ci/test/mutate-cli.acceptance.test.mjs:79` |
| 14 | HIGH | The time limits are tested only as a function. The command can drop the limit on the unmodified run (M46) or ignore the calculated one (M47) | `.fork/ci/test/mutate-run.test.mjs:90`, `.fork/ci/test/mutate-cli.acceptance.test.mjs:174` |
| 15 | HIGH | A run folder that can't be removed is tested only in the module. The command can stay silent about it (M44) | `.fork/ci/test/mutate-copy.test.mjs` `S017-U25` |
| 16 | HIGH | No test runs the command with `"tests": "suite"` (M49), with a file whose original fails the syntax check (M48), or with a link left out of the copy (M51) | `.fork/ci/test/mutate-cli.acceptance.test.mjs:219`, `:174`, `:265` |
| 17 | HIGH | Both signal tests interrupt a waiting test. A signal during a synchronous step is untested, so the line that handles it can go (M36), and an earlier report could then be overwritten (C9) | `.fork/ci/test/mutate-cli.acceptance.test.mjs:97` |
| 18 | MED | A7 uses one short failure, so it passes although finding 1 breaks its criterion | `.fork/ci/test/mutate-cli.acceptance.test.mjs:212` |
| 19 | MED | Python and Deno are tested only with a stand-in program and typed-in output, never through the command. By hand, both gave correct verdicts, apart from a TypeScript type error, which is *could not run* because Deno prints no counts | `.fork/ci/test/mutate-copy.test.mjs:269`, `.fork/ci/test/mutate-verdict.test.mjs:68` |
| 20 | LOW | U62 gives 3 s to every test command, so its valid mutants could time out on a busy machine | `.fork/ci/test/mutate-cli.acceptance.test.mjs:174` |
| 21 | LOW | The command's 28 tests take most of the suite's 43 s; `planText` is imported but unused | `.fork/ci/test/mutate-cli.acceptance.test.mjs:10` |

No `HIGH` smell was found. The document tests pin exact sentences, which matches the existing `*-docs.test.mjs` files.

## Mutation results

`sampled 48/59`: 48 killed, 11 survived, 0 could not run. Tool: `mutate.mjs` 1.0.0, at `bd29fcb9`, 15 min. The
evidence is `mutation-report.json`. The mutants were chosen, not generated: M1 to M33 by the implementer, all killed,
and M34 to M59 by the auditor, 15 of 26 killed. Files: `bin/mutate.mjs`, `lib/mutate-copy.mjs`, `lib/mutate-list.mjs`,
`lib/mutate-run.mjs`, `lib/mutate-verdict.mjs` and, for M33, `lib/tdd-target.mjs`.

**The tool's verdicts were checked.** A separate script applied all 59 mutants in a throwaway clone and ran their named
tests with `node --test`, without the tool or the adapter. All 59 verdicts agreed. Every survivor's suite recheck says
`passed`, so finding 1 didn't affect this score. The real worktree was unchanged, and no process or folder was left.

| Survivor | Behavior | What the fault does | Judgment |
| --- | --- | --- | --- |
| M36 | U58 | an interrupt during a synchronous step is handled after the report is written | Real gap, finding 17. Judged by reading, not reproduced |
| M37 | U11 | git in the copy obeys `GIT_DIR` | Real gap, finding 11. Reproduced: it moved another repository's HEAD |
| M39 | A5 | the user's git hooks run in the copy | Real gap, finding 11. Reproduced: the hook ran and the run failed |
| M43 | U68 | `--report` may write into a separate code worktree | Real gap, finding 12 |
| M44 | U25 | a run folder that stays is not reported | Real gap, finding 15 |
| M45 | A13 | `restored: true` without a reset | Real gap, finding 13 |
| M46 | U46 | a hung unmodified test is never stopped | Real gap, finding 14 |
| M47 | U37 | the limit is always 600 s | Real gap, finding 14 |
| M48 | U29 | a file that the check doesn't understand is refused | Real gap, finding 16 |
| M49 | U52 | the suite runs twice, and `suiteCheck` is wrong | Real gap, finding 16 |
| M51 | U67 | links left out of the copy are hidden | Real gap, finding 16 |

No survivor is equivalent. Kills without an assertion failure, all judged fair: M10 (the reset's own check throws), M40
(the adapter finds no feature) and M57 (the folder can't be deleted). There were no kills by the full suite only.

## Traceability

"Documents" means that the tests check the text an auditor follows, which is all a test can do there. This audit
followed those documents and is the only end-to-end evidence for them.

| Criterion | Tests | End to end |
| --- | --- | --- |
| US1-AS1 | A1, U41, U67 | Yes |
| US1-AS2 | A2, U42, U52 | Yes |
| US1-AS3 | A3, U14 | Yes |
| US1-AS4 | A4, U22, U23 | Yes, but see finding 3 |
| US1-AS5 | A5, U57, U58, U59 | Yes, but see findings 4, 5 and 11 |
| US1-AS6 | A6, U32, U60 | Yes |
| US1-AS7 | A7, U51 | Yes, but false for longer failures (finding 1) |
| US2-AS1 | A8, U71, U72 | Documents |
| US2-AS2 | A9, U53, U67 | Documents; the report itself end to end |
| US2-AS3 | A10, U54 | Yes |
| US2-AS4 | A11 | Documents |
| US2-AS5 | A12 | Documents |
| US3-AS1 | A13, U78 | Yes |
| US3-AS2 | A14 | Yes |
| US3-AS3 | A15, U79 | Yes |
| US3-AS4 | A16 | Documents |

All 102 listed tests exist and ran. Untested criteria: none. Tests tracing to nothing: none. FR-011 and FR-029 have no
new test; the history shows the adapter unchanged and no file outside `.fork/`, `.specify/` and the spec's folder.

## What was not audited

- The score is a sample. Mutants were not tried on the document text, the test helpers or the adapter.
- Coverage: the profile has no coverage tool.
- Linux and other Node versions. Everything ran on macOS with Node 26.13.0, Deno 2.9.8 and Python 3.15.
- vitest and jest folders, real SQL checks, and folders whose tests need installed packages.
- Process ids that are reused, a test that writes outside the copy to a real absolute path (beyond U66's case), and two
  runs at once on one worktree.
- A test process that detaches from its parent does outlive the time limit (seen by hand). Research R7 and the test list
  document this limit, so it isn't a finding.
- The earlier owner decisions in the spec, such as counting a timeout as *could not run*.
