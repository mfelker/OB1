---
feature: 017-tdd-mutation-tool
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 16
planned_at: 78707bc4
updated_at: 78707bc4
suite_baseline: green
---

# Test List: a mutation tool for the TDD audit

Trace ids: `US<n>-AS<m>` = User Story n, Acceptance Scenario m in `spec.md`; `FR-0nn` = Functional Requirement; `SC-0nn` = Success Criterion; `EC-n` = the n-th Edge Case bullet. New test titles use the `S017-A<n>` / `S017-U<n>` scheme.

## Outer loop: acceptance behaviors

The profile has no separate acceptance runner; these are ordinary `node:test` tests. A1 to A7, A10 and A13 to A15 run the real command, `node .fork/ci/bin/mutate.mjs`, on fixture repositories. A8, A9, A11, A12 and A16 are about what an auditor does, so they can only check the documents the auditor follows. That is weaker than an end-to-end test; this feature's own audit (T063) is the real check.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| A1 | A mutant that a relevant test catches is *killed*; the report names the tests that ran and shows the failure line | US1-AS1, FR-017, FR-019 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A1 a mutant a relevant test catches is killed, with the tests that ran and the failure` |
| A2 | A mutant that nothing catches *survived*; the report names the tests that ran and says the full suite passed too | US1-AS2, FR-016, FR-017, FR-019 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A2 a mutant nothing catches survived, and the report says the full suite passed too` |
| A3 | A mutant whose text is missing, and one whose text appears twice, *could not run*, each with its reason, and no test ran for either | US1-AS3, FR-009 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A3 a mutant whose text is missing, or there twice, could not run, and no test ran for it` |
| A4 | Each mutant is tested against unmodified code: the second verdict is right although the first mutant, or files its tests left behind, would have changed it. One that could not run doesn't stop the rest | US1-AS4, FR-008 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A4 each mutant is tested against unmodified code, and one that could not run does not stop the rest` |
| A5 | After a run with uncommitted changes and new files present, the real worktree's files are identical apart from the report, and so are the branches, stash, worktree list, git settings and active feature | US1-AS5, FR-001, FR-002, FR-004, SC-002 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A5 a run leaves the real worktree and its repository as they were, apart from the report` |
| A6 | With a plan that names the worktree by absolute path, a mutant that a relevant test catches is killed, so the tests ran on the copy | US1-AS6, FR-012 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A6 a plan that names the worktree by absolute path still tests the copy` |
| A7 | A mutant that its named tests miss and another test catches is *killed*, marked as caught only by the full suite | US1-AS7, FR-016 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A7 a mutant only another test catches is killed, marked as caught by the full suite` |
| A8 | The audit can find and must use the tool: the profile's mutation command is a script that exists, and Phase 4 of the audit command sends the auditor to it instead of hand edits | US2-AS1, FR-022, FR-026 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-A8 the audit can find the tool in the profile and Phase 4 sends the auditor to it instead of hand edits` |
| A9 | The rubric tells the auditor to copy the score as a sample, with the three counts, the files, the tool's version and the fact that the auditor chose the mutants | US2-AS2, FR-020, FR-023 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-A9 the rubric has the auditor copy the score as a sample, with its counts, files, version and who chose the mutants` |
| A10 | When every mutant could not run, the score is `unmeasured` and the exit code is 3 | US2-AS3, FR-020, FR-021 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A10 when every mutant could not run the score is unmeasured and the exit code 3` |
| A11 | The rubric says an equivalent survivor stays listed and counted, with the judgment beside it | US2-AS4, FR-023 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-A11 the rubric keeps an equivalent survivor listed and counted, with the judgment beside it` |
| A12 | The rubric says a sampled score is always a gap, so the verdict is at best `PASS_WITH_GAPS`, even when every mutant was killed | US2-AS5, FR-023 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-A12 the rubric makes a sampled score a gap, so the verdict is at best PASS_WITH_GAPS` |
| A13 | Two runs of one list on unchanged code give the same verdicts, score and counts | US3-AS1, SC-005 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A13 two runs of one list on unchanged code give the same result` |
| A14 | After the code changes so that a mutant's text is gone, the same list reports that mutant as *could not run* | US3-AS2, FR-009 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A14 a saved mutant whose text is gone could not run` |
| A15 | With a new uncommitted test, `--only` on one mutant runs that test in the copy; the record has the edit, the failure and `restored: true`, and says uncommitted changes were included | US3-AS3, FR-004, FR-027 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-A15 --only with a new uncommitted test gives the record a first-run pass needs` |
| A16 | The rubric says a re-audit runs the saved list first, adds mutants only for code changed since the last report's `verified_at`, and adds none when nothing changed | US3-AS4, FR-025, SC-006 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-A16 the rubric has a re-audit run the saved list first and add mutants only for code changed since the last audit` |

## Inner loop: unit behaviors

### `.fork/ci/lib/mutate-list.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U1 | A valid list is read with several edits per mutant and each form of `tests`: a file, a file with a name, and `"suite"` | FR-007 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U1 a valid list keeps every edit and reads each form of tests` |
| U2 | A missing or repeated `id` is refused, naming the mutant and the field | FR-007, EC-13 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U2 a missing or repeated id is refused, naming the mutant and the field` |
| U3 | Missing or empty `edits`, a missing `file` or `find`, and an empty `find` are each refused, naming the mutant and the field | FR-007, EC-13 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U3 missing or empty edits, files and find texts are refused, naming the field` |
| U4 | An empty `replace` is accepted | FR-007 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U4 an empty replace is accepted: it deletes the text` |
| U5 | Missing or empty `tests`, or a form the data model doesn't list, is refused | FR-007, EC-13 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U5 missing or empty tests, and any other form, are refused` |
| U6 | An unknown field is refused | FR-007, EC-13 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U6 an unknown field is refused where it stands` |
| U7 | Text that isn't JSON, a missing `mutants` field and an empty list are each refused | EC-13 | example | DONE | `.fork/ci/test/mutate-list.test.mjs::S017-U7 text that is not JSON, a missing mutants field and an empty list are refused` |

### `.fork/ci/lib/mutate-copy.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U8 | The copy has tracked, modified and new files as they are now, and lacks files deleted in the real worktree | FR-004 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U8 the copy has tracked, modified and new files as they are now, without deleted ones` |
| U9 | The copy lacks ignored files: `.env` and `node_modules` | FR-005 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U9 the copy has no ignored files: no .env, no node_modules` |
| U10 | A link inside the tree is kept as a link; one that leads outside is left out and listed | FR-001, FR-002 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U10 a link inside the tree stays a link; one that leads outside is left out and listed` |
| U11 | The copy is its own repository with one commit and no remote | FR-001, FR-002 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U11 the copy is its own repository: one commit, no remote, nothing uncommitted` |
| U12 | A temporary folder inside the real worktree is refused | FR-001 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U12 a temporary folder inside the real worktree is refused, and nothing is left in it` |
| U13 | An edit whose text occurs exactly once is applied | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U13 an edit whose text occurs exactly once is applied, taking the replacement literally` |
| U14 | Text that occurs zero times, or twice, is refused with the count | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U14 text that occurs zero times or twice is refused with the count` |
| U15 | An edit whose replacement is the same as its text is refused | EC-6 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U15 an edit whose replacement is the same as its text is refused` |
| U16 | Two edits in one file, and edits in two files, are applied together | FR-007, FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U16 several edits, in one file and in two, are all matched against the original text` |
| U17 | Two edits that overlap are refused; two that only touch are applied | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U17 edits that overlap are refused; edits that only touch are applied` |
| U18 | A file that is outside the tree, ignored, missing, not a regular file or reached through a link that leads outside is refused, each with its own reason | FR-010, EC-7 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U18 a file outside the tree, ignored, missing, not regular or behind a link is refused with its own reason` |
| U19 | A test file is refused; a file with a similar name that isn't a test is accepted | FR-010, EC-7 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U19 a test file is refused; a similar name that is not a test is accepted` |
| U20 | When one edit of a mutant is refused, its valid edits aren't left in the copy | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U20 when one edit is refused, the valid ones are not left in the copy` |
| U21 | The confirmation fails when a file differs from what was expected, or when another file changed too | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U21 the confirmation fails when a file is not as expected or another file changed too` |
| U22 | A reset undoes edits, new files, ignored files and a commit that a test made | FR-008 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U22 a reset undoes edits, new files, ignored files and a commit a test made` |
| U23 | A reset empties the temporary folder | FR-006, FR-008 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U23 a reset empties the temporary folder, read-only folders included` |
| U24 | A reset that can't be confirmed is an error | FR-008 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U24 a reset that cannot be confirmed is an error` |
| U25 | Removal deletes the whole run folder; if it can't, the error gives the path | FR-006 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U25 removal deletes the run folder, and gives its path when it cannot` |
| U26 | The syntax check fails broken `.mjs`, `.py`, `.sh` and `.json` files and passes valid ones | FR-015, EC-2 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U26 the syntax check fails broken .mjs, .py, .sh and .json files and passes valid ones` |
| U27 | For TypeScript, only a `SyntaxError` from Deno fails the check; a formatting complaint passes it | FR-015, EC-2 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U27 for TypeScript only a SyntaxError from Deno fails the check` |
| U28 | With an unknown file type, or the checking program missing, the check is "not available" | FR-015 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U28 with an unknown file type or no checking program the check is not available` |
| U29 | When the original file fails the same check, the check is skipped | FR-015 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U29 when the original file fails the same check, the check is skipped` |
| U30 | The real-worktree check names a changed, an added and a deleted file | FR-003 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U30 the real-worktree check names changed, added and deleted files, sorted` |
| U31 | The real-worktree check ignores the run report | FR-003, FR-024 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U31 the real-worktree check ignores the run report` |
| U83 | A file that isn't UTF-8 text is refused, because rewriting it would change more than the edit (found while designing the copy) | FR-009 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U83 a file that is not UTF-8 text is refused` |
| U84 | A reset works although a stopped test left git's `index.lock` behind (found while designing the copy) | FR-008, FR-014 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U84 a reset works although a stopped test left the git lock file behind` |
| U86 | When copying fails part-way, the run folder is removed and the error says why (found while designing the command) | FR-006 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U86 when copying fails part-way the run folder is removed and the error says why` |

### `.fork/ci/lib/mutate-run.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U32 | If `where` doesn't name the copy, the run stops before any test | FR-012 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U32 the run stops when the adapter would not test the copy` |
| U33 | One test, one file and the suite each run through this checkout's adapter, and the whole output is returned | FR-011 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U33 one test, one file and the suite run through this checkout's adapter, with the whole output` |
| U34 | Tests run with Python bytecode off and with their temporary files and Python environments in the run folder | FR-006, FR-008 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U34 tests run with Python bytecode off and their temporary files and environments in the run folder` |
| U35 | A hung `single` run is stopped at the time limit and leaves no process behind | FR-014, EC-5 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U35 a hung single test is stopped at the time limit, leaving no process` |
| U36 | A hung `suite` run is stopped at the time limit and leaves no process behind | FR-014, EC-5 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U36 a hung suite is stopped at the time limit, leaving no process` |
| U37 | The time limit is four times the unmodified run, and never below 20 s (a case on each side) | FR-014 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U37 the time limit is four times the unmodified run, never below 20 s` |
| U38 | `--timeout-sec` replaces the calculated limit | FR-014 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U38 --timeout-sec replaces the calculated limit, below the minimum too` |
| U39 | A failing suite run returns the failing test's output | FR-019 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U39 a failing suite gives the failing test's own output` |
| U40 | When the adapter's result file is missing, the result stands and the failure text is the adapter's own output | FR-016, FR-019 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U40 without the adapter's result file the failure is the adapter's own output` |
| U85 | Output beyond the limit keeps its end, so a mutant that prints forever can't exhaust the tool's memory (found while designing the runner) | FR-014, FR-018 | example | DONE | `.fork/ci/test/mutate-run.test.mjs::S017-U85 output beyond the limit keeps its end` |

### `.fork/ci/lib/mutate-verdict.mjs`

Pure functions: results in, verdict out.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U41 | At least one reported failure is *killed* | FR-017 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U41 at least one reported failure is killed` |
| U42 | A pass with the unmodified copy's number of passing tests is *survived* | FR-017 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U42 a pass with as many passing tests as on the unmodified copy survived` |
| U43 | A pass with fewer passing tests than on the unmodified copy is *could not run* | FR-018 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U43 a pass with fewer passing tests than on the unmodified copy could not run` |
| U44 | Counts the adapter couldn't read are *could not run* | FR-018, EC-4 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U44 counts the adapter could not read could not run` |
| U45 | A non-zero exit with no reported failure is *could not run* | FR-018 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U45 a non-zero exit with no reported failure could not run` |
| U46 | A relevant test that fails, or matches no test, on the unmodified copy is *could not run*, with a different reason for each | FR-013, EC-1, EC-11 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U46 a test that fails or matches nothing on the unmodified copy is a baseline problem, each with its own reason` |
| U47 | A time limit reached is *could not run: timed out* | FR-014, EC-5 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U47 a run stopped at the time limit could not run` |
| U48 | A relevant test that needs a database is *could not run*, with that reason | EC-9 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U48 a relevant test that needs a database is named as such` |
| U49 | `nonAssertion` is false for an assertion failure in Node, Deno and pytest output, and true for a missing export | FR-017, EC-3 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U49 an assertion failure is told apart from any other error in Node, Deno and pytest output` |
| U50 | With several relevant tests, the first that fails or is unclear decides, and later ones don't run | FR-017, FR-018 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U50 the first relevant test that fails or is unclear decides, and later ones do not run` |
| U51 | A survivor that the full suite fails on is *killed* with `suiteOnly` | FR-016 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U51 a survivor the full suite fails on is killed, marked suiteOnly` |
| U52 | A survivor stays *survived*, with its own reason, when the suite was already the relevant test, needs a database, fails on the unmodified copy, times out or gives unreadable counts | FR-016, EC-9, EC-10 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U52 a survivor stays survived, saying whether the full suite passed or why it was no help` |
| U53 | The score is `sampled K/N`, where N leaves out mutants that could not run | FR-020 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U53 the score is a sample that leaves out mutants that could not run` |
| U54 | With nothing killed or survived the score is `unmeasured` | FR-020 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U54 with nothing killed or survived the score is unmeasured` |
| U55 | Each overall result has its own exit code: all killed 0, survived 1, could not run 3, both 4 | FR-021 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U55 each overall result has its own exit code` |
| U56 | `tool-failed` (2) wins over every other result | FR-021 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U56 a failure of the tool wins over every other result` |

### `.fork/ci/bin/mutate.mjs`

Observed by running the command on fixture repositories.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U57 | A run that fails part-way exits 2, leaves the real worktree as it was and removes its run folder | US1-AS5, FR-002, FR-006 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U57 a run that fails part-way exits 2, leaves the real worktree alone and removes its folder` |
| U58 | Ctrl-C during a test exits 130, leaves the real worktree and an earlier report as they were, and leaves no run folder and no test process | US1-AS5, FR-002, EC-14 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U58 Ctrl-C exits 130, stops the tests, keeps the earlier report and cleans up` |
| U59 | A termination request does the same and exits 143 | US1-AS5, FR-002, EC-14 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U59 a termination request exits 143, stops the tests, keeps the earlier report and cleans up` |
| U60 | A feature whose code is in a separate worktree without `.fork/` is tested on a copy of that worktree | FR-012, EC-8 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U60 code in a separate worktree without .fork/ is tested on a copy of that worktree` |
| U61 | A mutant that breaks the copy's own adapter gets a correct verdict, and so does the mutant after it | FR-011 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U61 a mutant that breaks the adapter in the copy gets a correct verdict, and so does the next one` |
| U62 | The reference list: every single-mutant *could not run* case in the spec's Edge Cases gets its own reason in one run, and the valid mutants around them get correct verdicts | FR-018, SC-001 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U62 the reference list: every could-not-run case has its own reason, and valid mutants around them are judged` |
| U63 | When the suite fails on the unmodified copy, a survivor stays survived and the report says it wasn't rechecked | FR-016, EC-10 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U63 when the suite fails on the unmodified copy a survivor is not rechecked, and the report says so` |
| U64 | A missing, empty or malformed list and an unknown option each exit 2 with one `mutate:` line, and no copy is made | EC-13, FR-021 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U64 list and option errors exit 2 with one line, and make no copy` |
| U65 | An unknown feature, and a plan whose worktree no longer exists, exit 2 with the adapter's own message | EC-12 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U65 an unknown feature and a removed worktree exit 2 with the adapter's own message` |
| U66 | If a real file changes during the run, the tool names it and exits 2, and the report is still written | FR-003 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U66 a real file that changes during the run is named, exits 2, and the report is still written` |
| U67 | The report has every field in the data model, names the commit, and shows `<run>` instead of the run folder's path | FR-004, FR-019, FR-020 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U67 the report has every field of the data model and hides the run folder` |
| U68 | `--report` is refused for a path inside the worktree that isn't in a feature's `tdd/` folder | FR-002, FR-024 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U68 --report is refused inside the worktree unless it is a JSON file in a feature's tdd folder` |
| U69 | Progress shows one line per mutant and the summary, as the contract gives them | FR-019, FR-021 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U69 the output has one line per mutant and the summary` |
| U70 | `uncommitted` is false when only the list and the report are uncommitted, and true when anything else is | FR-004 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U70 uncommitted ignores only the list and the report` |

### The audit's documents

Wording tests. They prove what the documents say, not what an auditor does.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U71 | The profile no longer says there is no mutation tool or lists `mutation` as a null capability, and says SQL mutants can't be run | FR-022 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U71 the profile describes the mutation tool and no longer says there is none` |
| U72 | Both copies of the audit command have the same fork blocks, which allow `tdd/mutants.json` and `tdd/mutation-report.json` and point to the rubric section; the project skill is the rendered copy | FR-024, FR-026 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U72 both copies of the audit command have the same fork blocks, which allow the two mutation files` |
| U73 | The rubric section covers choosing mutants, `suiteOnly` and `nonAssertion` kills, *could not run* mutants, SQL, and that scores can't be compared between features | FR-023 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U73 the rubric covers choosing mutants, suite-only and crash kills, could not run, SQL and comparing scores` |
| U74 | `.fork/ci/README.md` explains the list, the command, the three verdicts and the exit codes, and its example list passes the real list check | FR-028 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U74 the fork-ci README explains the list, the command, the verdicts and the exit codes, with an example that is a valid list` |
| U75 | `.fork/README.md` names the tool in the TDD workflow, and allows marked fork blocks in the vendored extension | FR-028, FR-026 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U75 the runbook names the tool in the TDD workflow and allows pinned fork blocks in the vendored extension` |
| U76 | The rubric's fork sections are exactly the reviewed ones, now including `mutation tool (spec 017)` (amends spec 003's U35) | FR-023 | example | DONE | `.fork/ci/test/tdd-overrides.test.mjs::U35 tdd-test-quality-rubric.md override pins its base and adds only delimited fork sections` |
| U77 | A change to the TDD profile triggers fork-ci's own tests (reverses one line of spec 003's look-alike list) | FR-022 | example | DONE | `.fork/ci/test/self-test-needed.test.mjs::U36 true for TDD overrides, the tdd extension, the constitution and .fork/README.md` |

### Replay and loop use

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U78 | After a test is strengthened, the same list reports the former survivor as killed | US3-AS1, FR-024 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U78 after the test is strengthened the same list reports the survivor as killed` |
| U79 | `--only` runs just the named mutants, prints their records as JSON on standard output with progress on standard error, and leaves an existing report alone | FR-027 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U79 --only runs just the named mutants, keeps stdout to JSON and leaves the report alone` |
| U80 | `--only` with an unknown id exits 2 and names it | EC-13 | example | DONE | `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U80 --only with an unknown id exits 2 and names it` |
| U81 | The playbook section says how `--only` gives the recorded mutant for a first-run pass, and that it doesn't apply to the staged lane's base-red procedure | FR-027 | example | DONE | `.fork/ci/test/mutate-docs.test.mjs::S017-U81 the playbook says how --only gives the recorded mutant, and that staged PRs keep the base-red procedure` |
| U82 | The playbook's fork sections are exactly the reviewed ones, now including `recorded mutant with the tool (spec 017)` (amends spec 003's U35) | FR-027 | example | DONE | `.fork/ci/test/tdd-overrides.test.mjs::U35 tdd-loop-playbook.md override pins its base and adds only delimited fork sections` |

### Audit remediation

From the audit at `bd29fcb9`.

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U87 | A suite run that the adapter reports as failed kills the mutant even when its counts can't be read (audit finding 1) | US1-AS7, FR-016, FR-017 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U87 a suite with more failing output than the adapter keeps still kills the mutant` |
| U88 | `--report` can't reach a file in a worktree through a link or other letter case, and the list is never the report (finding 2) | FR-002, FR-024 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U88 --report cannot reach a worktree file through a link or other letter case, and is never the list` |
| U89 | A reset also restores the copy's git state: tags, branches, settings; and empties the cache apart from the adapter's environments (finding 3) | FR-008 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U89 a reset restores the copy's git state and empties the cache, apart from the adapter's environments` |
| U90 | A closed output pipe doesn't stop the run: the report is written and the run folder removed (finding 4) | FR-006 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U90 a closed output pipe does not stop the run: the report is written and the run folder removed` |
| U91 | Closing the terminal exits 129 and cleans up like the other signals (finding 5) | FR-002, FR-006 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U91 closing the terminal exits 129, stops the tests, keeps the earlier report and cleans up` |
| U92 | A report folder that doesn't exist is refused before the run (finding 6) | FR-021 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U92 a report folder that does not exist is refused before the run` |
| U93 | A `--timeout-sec` above one day is refused (finding 7) | FR-014 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U93 a --timeout-sec above one day is refused, and one day is accepted` |
| U94 | A null edit is a list error, and an unreadable file in the worktree is named in one line (finding 8) | FR-007, EC-13 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U94 a null edit and an unreadable worktree file are each named in one line` |
| U95 | Files keep their exact bytes through copy and reset, whatever `.gitattributes` says (finding 9) | FR-004, FR-008 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U95 files keep their exact bytes through copy and reset, whatever .gitattributes says` |
| U96 | A changed ignored file, such as `.env`, is named; the contents of ignored folders aren't checked (finding 10) | FR-003 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U96 a changed ignored file is named; what is inside ignored folders is not checked` |
| U97 | The copy's git commands ignore the caller's `GIT_*` variables and the user's own hooks (finding 11) | FR-001, FR-002 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U97 the copy's git commands ignore the caller's GIT_* variables and the user's own hooks` |
| U98 | Each test in the report gives the time limit it ran under, and `--timeout-sec` also limits the unmodified run (finding 14) | FR-014, FR-019 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U98 each test in the report gives its time limit, and --timeout-sec also limits the unmodified run` |
| U99 | Python and Deno mutants get correct verdicts through the command (finding 19) | FR-011, FR-017 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U99 Python mutants get correct verdicts through the command`, `S017-U99 Deno mutants get correct verdicts through the command` |
| U100 | The tool runs for a user whose git settings turn on `core.fsmonitor` (re-audit finding 1) | FR-001 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U100 the copy can be made and reset for a user with core.fsmonitor turned on` |
| U101 | A failed suite without readable counts kills only when its output was cut short or shows failed tests; when no test ran it is unclear (re-audit finding 2) | FR-016, FR-018 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U101 a TypeScript type error in a suite run could not run, as it does with the test file` |
| U102 | `--report` through a link to a missing file, and a report path that is a folder, are refused (re-audit findings 3 and 4) | FR-002, FR-021 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U102 --report through a link to a missing file, or to a folder, is refused before the run` |
| U103 | An ignored file that can't be read doesn't stop the run (re-audit finding 5) | FR-003 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U103 an ignored file that cannot be read does not stop the run, and its change is still named` |
| U104 | A default report path that is a link to another file of the worktree is refused (third audit, finding 3) | FR-002, FR-021 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U104 a default report path that links to another file of the worktree is refused, and that file is kept` |
| U105 | An ignored file counts as changed by its content, not by a touch (third audit, finding 4) | FR-003 | example | DONE | `.fork/ci/test/mutate-copy.test.mjs::S017-U105 an ignored file that is only touched is not a change; new content is, even at the same size and time` |
| U106 | A report path that loops through links or goes below a file is refused with its reason (third audit, finding 5) | FR-021 | example | DONE | `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U106 a report path that cannot be followed is refused with its reason` |
| U107 | A test that passed without readable counts is named as such (third audit, finding 5) | FR-018 | example | DONE | `.fork/ci/test/mutate-verdict.test.mjs::S017-U107 a test that passed without counts on the unmodified copy is named as such, not as having no passing test` |

## How to see each red

- **Start with a stub.** Create `mutate.mjs` as a command that exits 2 with `mutate: not implemented`. Then write every test that runs the command (A1 to A7, A10, A13 to A15, U57 to U70, U78 to U80) as `{ todo: true }` and record its red against the stub. Written later, A13, A14 and U78 would pass on their first run, because story 1's code already gives them. Make each one a plain test in the cycle that makes it pass.
- **Exit code 2 isn't a red by itself.** The stub also exits 2, so U57, U64 to U66 and U80 must check the message or the report as well.
- **"Nothing changed" isn't a red by itself.** A5, U57, U58 and U59 must also check that the tool ran: a verdict, the exit code, or that a test had started before the interrupt.
- **Processes left behind** (U35, U36, U58, U59): check the recorded process ids, and stop any survivors in the test's clean-up.
- **U27** uses a stand-in `deno` on `PATH`, so it runs the same way where Deno isn't installed. U28 uses a `PATH` without one.
- **U51 and U52** are decided by the pure function. A7 and U63 check the same rules through the command.
- **First-run passes.** Build each unit only as far as its own test needs. If a test still passes on its first run, record a mutant by hand, as the rubric's fork rule requires.

## Invariants and edge cases still to place

None.

## Out of scope

- Generating mutants, coverage, fork issue #40, and mutation checks in CI (spec, Out of scope).
- FR-011's "the adapter doesn't change" as a new test: its existing tests and T059 cover it.
- FR-029 and SC-007 as tests: T061 checks the changed paths.
- SC-003 (41 mutants in one command) and SC-004 (the first real audit): T062 and T063 show them in use.
- Tests that connect to a database themselves, and processes that detach from their parent: known limits (research R7; T047 documents the first).
- Deno's and npm's shared download caches (FR-006's exception).
- Flaky tests: the spec assumes the relevant tests are stable.

## Verification commands

Copied from `.specify/memory/tdd-profile.md`:

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none in profile
- Mutation: none in profile until T044 (deliberate mutants by hand)
