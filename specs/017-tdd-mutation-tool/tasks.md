---

description: "Tasks for spec 017: a mutation tool for the TDD audit"
---

# Tasks: A mutation tool for the TDD audit

**Input**: Design documents from `/specs/017-tdd-mutation-tool/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/mutate-cli.md, contracts/audit-documents.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: write each test first and confirm it FAILS for the right reason. Record the red in `tdd/cycle-log.md`.

**TDD loop**: the `[U#]`/`[A#]` markers refer to `tdd/test-list.md`, which `/speckit-tdd-run` works through. Its section "How to see each red" says what to write first. **Never tick a marked task by hand.** Unmarked tasks are ticked when done.

**"Nothing changed" tests**: a test that only checks that something is unchanged passes before the tool exists. Each one must also assert that the tool ran and gave the expected verdict, so that its first run is a real red.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: the user story the task belongs to

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-017-tdd-mutation-tool` (spec worktree; fork feature done in place)
- `<LIB>` = `<ROOT>/.fork/ci/lib`, `<TEST>` = `<ROOT>/.fork/ci/test`
- `<CLI>` = `<ROOT>/.fork/ci/bin/mutate.mjs`
- `<ACC>` = `<TEST>/mutate-cli.acceptance.test.mjs`
- `<TDDEXT>` = `<ROOT>/.specify/extensions/tdd`
- `Mutant.x` is field `x` in the "Mutant list" table of `<ROOT>/specs/017-tdd-mutation-tool/data-model.md`; `Report.x` and `Record.x` are fields in its "Run report" tables. "Rule N" is a row of its "Verdict rules", and "C1" to "C9" are the guarantees in `contracts/mutate-cli.md`

## Phase 1: Setup

No project setup: the runner, the adapter and the git fixtures exist. Baseline on 2026-12-15: 550 tests, all passing.

- [X] T001 Run `node .fork/ci/bin/tdd.mjs where` and `node .fork/ci/bin/tdd.mjs suite` in `<ROOT>`, confirm the target is this feature with folder `.fork/ci`, and record the suite counts here
  - Result 2026-12-15 at `78707bc4`: target is this feature, folder `.fork/ci`; suite tests=550 pass=550 fail=0.

## Phase 2: Foundational (blocks all stories)

**Purpose**: the fixture that every acceptance test uses.

- [X] T002 Add a fixture helper that builds a temporary repository with a copy of `.fork/ci/{bin,lib,sql}`, an active feature with a `plan.md`, a small contribution folder with code and a passing test, and a mutant list; plus a function that runs the tool in it and returns exit code, output and report. Reuse `git-fixture.mjs` and `hookSafeEnv()`, in `<TEST>/helpers/mutate-fixture.mjs`
  - Done 2026-12-15 in `0521964b`. It also holds the ready-made mutants and the repository-state comparison.

**Checkpoint**: the adapter's `where` and `suite` work in the fixture.

## Phase 3: User Story 1 - Get a trustworthy verdict for each mutant (Priority: P1) 🎯 MVP

**Goal**: one command tests every mutant in a list in a throwaway copy, and reports killed, survived or could not run (FR-001 to FR-021, FR-029).

**Independent Test**: run the tool on a fixture with one mutant its tests catch, one they miss and one whose text doesn't exist. Check the three verdicts and that the real worktree is unchanged.

### Acceptance tests for User Story 1 (write first as `{ todo: true }`, with each red recorded)

- [X] T003 [US1] [A1] [A2] [A3] Three mutants (caught, missed, text not found) give killed, survived and could not run in one run. The report names the tests that ran, the kill shows its failure line, the score is `sampled 1/2`, and the exit code is 4, in `<ACC>`
- [X] T004 [US1] [A4] Each mutant starts from unmodified code: a list whose second mutant would change verdict if the first were still applied, and one whose tests leave files behind, in `<ACC>`
- [X] T005 [US1] [A5] [U66] After a normal run with uncommitted changes and new files present, every file in the real worktree is identical apart from the report, and so are its branches, stash, worktree list, git settings and active feature. The report says `uncommitted: true` (C1 to C3), in `<ACC>`
- [X] T006 [US1] [U57] [U58] [U59] The same checks as T005 after a run that fails and after one interrupted while tests run. The interrupted run exits 130 (143 for a termination request), writes no report, leaves an earlier report alone, and leaves no run folder and no test process (C6, C7, C9), in `<ACC>`
- [X] T007 [US1] [A6] [U60] A plan that names the worktree by absolute path, and a feature whose code is in a separate worktree without `.fork/`, both run their tests against the copy: a caught mutant is killed in each (FR-012), in `<ACC>`
- [X] T008 [US1] [U61] A mutant that breaks the copy's own `.fork/ci/lib/tdd-target.mjs` gets a correct verdict, and so does the mutant after it (FR-011), in `<ACC>`
- [X] T009 [US1] [A10] [U62] The reference list (SC-001): one mutant for each *could not run* case in the spec's Edge Cases that concerns a single mutant. Each gets *could not run* with its own reason, and the valid mutants in the list still get verdicts, in `<ACC>`
- [X] T010 [US1] [A7] [U63] Survivors and the full suite: one that another test catches is killed with `suiteOnly`; one that nothing catches survives; one whose suite fails on the unmodified copy survives with the reason it wasn't rechecked (FR-016), in `<ACC>`
- [X] T011 [US1] [U64] [U65] Tool errors exit 2 with one `mutate: …` line and make no copy: missing, empty or malformed list, unknown option, unknown feature, and a removed worktree with the adapter's own message (C8), in `<ACC>`

### Mutant list

- [X] T012 [P] [US1] [U1] [U2] [U3] [U4] [U5] [U6] [U7] Unit tests for reading and checking a list: a valid list with several edits and each form of `tests`; and one refusal per rule, each naming the mutant and the field, in `<TEST>/mutate-list.test.mjs`
- [X] T013 [US1] [U1] [U2] [U3] [U4] [U5] [U6] [U7] Read and check the mutant list, enforcing the data-model.md rules for `Mutant.id`, `Mutant.edits`, `Mutant.edits[].file`, `Mutant.edits[].find`, `Mutant.edits[].replace` and `Mutant.tests`, and refusing unknown fields, in `<LIB>/mutate-list.mjs`

### Throwaway copy

- [X] T014 [P] [US1] [U8] [U9] [U10] [U11] [U12] Unit tests for making the copy: it has tracked, modified and new files; it lacks ignored files such as `.env` and `node_modules`, and files deleted in the real worktree; links inside the tree are kept and links that lead outside are left out and listed; the new repository has no remote; it refuses a temporary folder inside the real worktree, in `<TEST>/mutate-copy.test.mjs`
- [X] T015 [US1] [U8] [U9] [U10] [U11] [U12] Make the run folder and the copy as research R1 describes, in `<LIB>/mutate-copy.mjs`
- [X] T016 [US1] [U13] [U14] [U15] [U16] [U17] [U18] [U19] [U20] [U21] [U83] Unit tests for applying a mutant: exactly one match per edit, two edits in one file, two files, overlapping edits, identical text, and no match; a file that is outside the tree, ignored, missing, a link out or a test file (rules 1, 2 and 5). A refused mutant leaves the copy unchanged, in `<TEST>/mutate-copy.test.mjs`
- [X] T017 [US1] [U13] [U14] [U15] [U16] [U17] [U18] [U19] [U20] [U21] [U83] Apply a mutant's edits and confirm that the copy differs by exactly those edits (research R3), in `<LIB>/mutate-copy.mjs`
- [X] T018 [US1] [U22] [U23] [U24] [U25] [U84] Unit tests for resetting and removing: edits, new files, ignored files and a commit made by a test are all gone after a reset; the temporary folder is emptied; a reset that can't be confirmed is an error; removal reports the path when it fails, in `<TEST>/mutate-copy.test.mjs`
- [X] T019 [US1] [U22] [U23] [U24] [U25] [U84] Reset the copy between mutants and confirm it is clean; remove the run folder at the end (research R3), in `<LIB>/mutate-copy.mjs`
- [X] T020 [US1] [U26] [U27] [U28] [U29] Unit tests for the syntax check: broken and valid `.mjs`, `.py`, `.sh` and `.json`; broken and valid `.ts` when Deno is installed, and "not available" when it isn't; a file whose original already fails is skipped, in `<TEST>/mutate-copy.test.mjs`
- [X] T021 [US1] [U26] [U27] [U28] [U29] Check the syntax of each edited file (research R4, rule 6), in `<LIB>/mutate-copy.mjs`
- [X] T022 [US1] [U30] [U31] Unit tests for the real-worktree check: it finds a changed, added and deleted file and ignores the report, in `<TEST>/mutate-copy.test.mjs`
- [X] T023 [US1] [U30] [U31] Record the real worktree's files before the run and compare them afterwards (FR-003), in `<LIB>/mutate-copy.mjs`

### Running tests

- [X] T024 [P] [US1] [U32] [U33] [U34] Unit tests for running the adapter: it runs this checkout's `tdd.mjs` with the generated target; `where` must name the copy, or the run stops; output is captured in full; Python bytecode is off, and temporary files and Python environments go into the run folder, in `<TEST>/mutate-run.test.mjs`
- [X] T025 [US1] [U32] [U33] [U34] Generate the target folder and run the adapter for one test, one file or the suite (research R2), in `<LIB>/mutate-run.mjs`
- [X] T026 [US1] [U35] [U36] [U37] [U38] Unit tests for stopping: after the time limit, a hung `single` run and a hung `suite` run both leave no process behind. The limit is calculated from the unmodified run, and `--timeout-sec` replaces it, in `<TEST>/mutate-run.test.mjs`
- [X] T027 [US1] [U35] [U36] [U37] [U38] Time limit and stopping every descendant process (research R7), in `<LIB>/mutate-run.mjs`
- [X] T028 [US1] [U39] [U40] [U85] Unit test: a failing suite test's output is found through the adapter's result file; when that file is missing, the result stands and the failure text falls back to the adapter's own output, in `<TEST>/mutate-run.test.mjs`
- [X] T029 [US1] [U39] [U40] [U85] Collect the failure text of a suite run as evidence only (research R6, plan Complexity Tracking), in `<LIB>/mutate-run.mjs`

### Verdicts

- [X] T030 [P] [US1] [U41] [U42] [U43] [U44] [U45] [U46] [U47] [U48] [U49] [U50] [U51] [U52] Unit tests for the verdict: rules 3, 4 and 7 to 11, including unreadable counts, a non-zero exit with no failure, fewer passing tests than on the unmodified copy, and the `nonAssertion` mark for Node, Deno and pytest output, in `<TEST>/mutate-verdict.test.mjs`
- [X] T031 [US1] [U41] [U42] [U43] [U44] [U45] [U46] [U47] [U48] [U49] [U50] [U51] [U52] Decide one mutant's verdict from the results, with no I/O, following the data-model.md rules for `Record.verdict`, `Record.reason`, `Record.nonAssertion`, `Record.suiteOnly` and `Record.suiteCheck`, in `<LIB>/mutate-verdict.mjs`
- [X] T032 [US1] [U53] [U54] [U55] [U56] Unit tests for the score and overall result: `sampled K/N`, `unmeasured`, all five results with their exit codes, and `tool-failed` winning over the others, in `<TEST>/mutate-verdict.test.mjs`
- [X] T033 [US1] [U53] [U54] [U55] [U56] Compute the totals, following the data-model.md rules for `Report.score`, `Report.counts` and `Report.result`, in `<LIB>/mutate-verdict.mjs`

### The command

- [X] T066 [US1] [U67] [U68] [U69] [U70] The report has every field in the data-model.md "Run report" tables, with `<run>` in place of the run folder's path. `--report` is refused for a path the contract doesn't allow. The printed lines match the contract's "Output". `uncommitted` ignores only the list and the report. Write it with T003 to T011, as `{ todo: true }`, in `<ACC>`
- [X] T034 [US1] [A1] [A2] [A3] [A4] [A6] [A7] [A10] [U60] [U61] [U62] [U63] [U64] [U65] [U69] Join the modules: options `--list`, `--report` and `--timeout-sec`; run the unmodified tests once each; apply, check, test and reset each mutant; rerun survivors on the suite; print a line per mutant and the summary (contract "Output"), in `<CLI>`
- [X] T069 [US1] [U86] Remove the run folder when making the copy fails, test first in `<TEST>/mutate-copy.test.mjs`, then in `<LIB>/mutate-copy.mjs`
- [X] T035 [US1] [A5] [U66] [U67] [U68] [U70] Write the run report with every field in the data-model.md "Run report" tables, with `<run>` in place of the run folder's path, and refuse a `--report` path the contract doesn't allow, in `<CLI>`
- [X] T036 [US1] [U57] [U58] [U59] Handle Ctrl-C and termination requests (C6, C7, C9), in `<CLI>`
- [X] T037 [US1] [A1] [A2] [A3] [A4] [A5] [A6] [A7] [A10] Outer loop green for US1: T003 to T011 and T066 pass as plain tests, with no `todo` left, in `<ACC>`

**Checkpoint**: quickstart scenarios 1 to 4 work. The tool is useful by itself, even if the audit documents haven't changed.

## Phase 4: User Story 2 - The audit reports a sampled score (Priority: P2)

**Goal**: `/speckit-tdd-verify` finds the tool through the profile, uses it and records the score honestly (FR-022 to FR-024, FR-026, FR-028).

**Independent Test**: the wording tests pass, and an audit that follows only the documents runs the tool and copies its score.

### Tests for User Story 2 (write first, confirm red)

- [X] T038 [P] [US2] [U71] Docs test: the profile names the command, no longer says there is no mutation tool, and no longer lists `mutation` as a null capability (contract `audit-documents.md`), in `<TEST>/mutate-docs.test.mjs`
- [X] T039 [US2] [A9] [A11] [A12] [U73] Docs test: the rubric section `mutation tool (spec 017)` covers every point under "Rubric section" of the contract except the re-audit rule, in `<TEST>/mutate-docs.test.mjs`
- [X] T040 [US2] [A8] [U72] Docs test: both copies of the audit command have identical fork blocks that allow the two files, send Phase 4 to the tool and point to the rubric section; the project skill resolves to the rendered copy, in `<TEST>/mutate-docs.test.mjs`
- [X] T041 [US2] [U74] [U75] Docs test: `.fork/ci/README.md` explains the list, the command, the three verdicts and the exit codes, and its example list passes the real list check; `.fork/README.md` names the tool and the amended command, in `<TEST>/mutate-docs.test.mjs`
- [X] T042 [P] [US2] [U76] Add `mutation tool (spec 017)` to `REVIEWED` for the rubric, in `<TEST>/tdd-overrides.test.mjs`
- [X] T043 [P] [US2] [U77] A change to the TDD profile triggers fork-ci's own tests. The existing look-alike list asserts the opposite for `.specify/memory/tdd-profile.md`, so move that path to the positive case, in `<TEST>/self-test-needed.test.mjs`

### Implementation for User Story 2

- [X] T044 [P] [US2] [A8] [U71] Name the command and rewrite the mutation notes, in `<ROOT>/.specify/memory/tdd-profile.md`
- [X] T045 [P] [US2] [A9] [A11] [A12] [U73] [U76] Add the rubric section, leaving the base text and existing fork sections as they are, in `<ROOT>/.specify/templates/overrides/tdd-test-quality-rubric.md`
- [X] T046 [P] [US2] [A8] [U72] Add the fork blocks to both `<TDDEXT>/commands/speckit.tdd.verify.md` and `<TDDEXT>/.specify-dev/agent-commands/claude/speckit-tdd-verify/SKILL.md`
- [X] T047 [P] [US2] [U74] Add the tool's section, including the limits (SQL, tests that need installed packages, tests that use a database themselves), and the new modules in "Layout", in `<ROOT>/.fork/ci/README.md`
- [X] T048 [P] [US2] [U75] Describe the tool in "TDD workflow", and correct "Never edit `.specify/extensions/tdd/`" to allow marked fork blocks that a test pins, naming specs 014 and 017, in `<ROOT>/.fork/README.md`
- [X] T049 [P] [US2] [U77] Add `.specify/memory/tdd-profile.md` to the exact paths, in `<LIB>/self-test-needed.mjs`

- [X] T067 [US2] [A8] [A9] [A11] [A12] Outer loop green for US2: these pass as plain tests, with no `todo` left, in `<TEST>/mutate-docs.test.mjs`

**Checkpoint**: T038 to T043 green. `tdd-run-baseline.test.mjs` is unchanged and green.

## Phase 5: User Story 3 - Run the same mutants again later (Priority: P3)

**Goal**: a saved list can be replayed, re-audits add mutants only for changed code, and the loop can use single mutants (FR-025, FR-027).

**Independent Test**: run a list with one survivor, strengthen the test, run the same list and see *killed*.

### Tests for User Story 3 (write first, confirm red)

- [X] T050 [US3] [A13] [A14] [U78] Two runs of one list on unchanged code give the same verdicts, score and counts (SC-005). After the test is strengthened, the survivor is killed. After the code changes so that a mutant's text is gone, that mutant could not run, in `<ACC>`
- [X] T051 [US3] [A15] [U79] [U80] `--only` runs just the named mutants, prints their records as JSON on standard output with progress on standard error, leaves an existing report alone, and refuses an unknown id. With an uncommitted new test, the record has the edit, the failure and `restored: true`, in `<ACC>`
- [X] T052 [P] [US3] [A16] [U81] Docs test: the rubric section has the re-audit rule, and the playbook section `recorded mutant with the tool (spec 017)` says what the contract requires, in `<TEST>/mutate-docs.test.mjs`
- [X] T053 [P] [US3] [U82] Add the new section to `REVIEWED` for the playbook, in `<TEST>/tdd-overrides.test.mjs`

### Implementation for User Story 3

- [X] T054 [US3] [A13] [A14] [A15] [U78] [U79] [U80] Add `--only`, in `<CLI>`
- [X] T055 [P] [US3] [A16] Add the re-audit rule to the rubric section, in `<ROOT>/.specify/templates/overrides/tdd-test-quality-rubric.md`
- [X] T056 [P] [US3] [U81] [U82] Add the playbook section, in `<ROOT>/.specify/templates/overrides/tdd-loop-playbook.md`

- [X] T068 [US3] [A13] [A14] [A15] [A16] Outer loop green for US3: these pass as plain tests, with no `todo` left, in `<ACC>` and `<TEST>/mutate-docs.test.mjs`

**Checkpoint**: T050 to T053 green.

## Phase 6: Gate Self-Check

- [X] T057 Refactor with tests green, in `<CLI>` and `<LIB>/mutate-*.mjs`
  - Done 2026-12-16: a reread changed only blank lines (`9082428f`). Refactors made during the loop are in `tdd/cycle-log.md`.
- [X] T058 Run quickstart scenarios 1 to 4 from `<ROOT>/specs/017-tdd-mutation-tool/quickstart.md` and record the results here
  - Result 2026-12-16. 1: suite green (counts in the cycle log). 2: killed, survived and could not run, `sampled 1/2`, exit 4, worktree unchanged. 3: M33 breaks the adapter in the copy and is killed. 4: Ctrl-C during a suite run, at six different moments: exit 130, no run folder, no process, no report, worktree unchanged.
- [X] T059 Confirm that `.fork/ci/bin/tdd.mjs`, the modules it uses and their tests are unchanged: `git diff --stat main...HEAD -- .fork/ci/bin/tdd.mjs .fork/ci/bin/run-folder.mjs .fork/ci/lib/tdd-*.mjs .fork/ci/lib/exec.mjs .fork/ci/lib/runtimes.mjs .fork/ci/test/tdd-cli.test.mjs .fork/ci/test/tdd-commands.test.mjs .fork/ci/test/tdd-target.test.mjs` is empty (FR-011)
  - Result 2026-12-16: empty.
- [X] T060 [P] `markdownlint-cli2 --config .github/.markdownlint.jsonc` passes on `<ROOT>/.fork/README.md`, `<ROOT>/.fork/ci/README.md` and `<ROOT>/specs/017-tdd-mutation-tool/**/*.md`
  - Result 2026-12-16: 0 issues.
- [X] T061 Scope check: `git diff --stat main...HEAD` lists only `.fork/`, `.specify/` and `specs/017-tdd-mutation-tool/` (FR-029, SC-007)
  - Result 2026-12-16: only those paths.
- [X] T062 Write this feature's own list in `<ROOT>/specs/017-tdd-mutation-tool/tdd/mutants.json`, aimed at the copy's isolation, the confirmed edit and the verdict rules, and run the tool on it (quickstart scenario 5)
  - Result 2026-12-16: 33 mutants, first run `sampled 30/33` in 6 min. The three survivors were gaps in the tests, now closed and killed (cycle log, "The tool's first run on its own code").
- [X] T063 TDD audit: `/speckit-tdd-verify` uses the tool and writes `<ROOT>/specs/017-tdd-mutation-tool/tdd/verification.md` with verdict PASS_WITH_GAPS (the best possible with a sampled score)
  - Done 2026-12-16: three audits read FAIL (`bd29fcb9`, `fe9816dc`, `89a26ea1`); the owner then closed it as PASS_WITH_GAPS at `6a06b1a5`. Not an independent pass

## Phase 7: Post-merge

The land command does not count open tasks under this heading, so landing is not blocked by them.

- [X] T064 Owner, in their own terminal: land `017-tdd-mutation-tool` (`.fork/README.md`, "Land a finished feature"), then push `main`
  - Result 2026-12-16: landed via `2ece1400`, Status commit `8d8334ab`, pushed to fork `main`.
- [X] T065 Confirm that the push run's `fork-ci-verdict` and "Spec Status check" pass, and record the run ID in `specs/017-tdd-mutation-tool/tasks.md` by one of the two routes in `.fork/README.md`, "Change a landed spec's folder"
  - Result 2026-12-16: run 49862392129 on `8d8334ab`: `fork-ci-verdict` success, "Spec Status check" success.

## Dependencies & Execution Order

- T001 → T002 → a stub `<CLI>` → the tests that run the command (T003 to T011, T066, T050 and T051), written first as `todo` with their reds recorded against the stub. T050 and T051 belong to US3 but are written here, because some of them would otherwise pass on their first run.
- **US1 modules**: within each pair the test comes first (T012 → T013, T014 → T015, and so on). Copy tasks T014 to T023 share two files, so they run in order; so do T024 to T029 and T030 to T033.
- **US1 command**: T034 needs T013, T023, T029 and T033. Then T035 → T036 → T037. T066 comes before all of them.
- **US2**: its tests need only the contract, but T041 needs T013, and nothing should tell the audit to use the tool before T037 is done. T038 to T041 share a file. Each of T038 to T043 comes before its implementation: T038 → T044, T039 and T042 → T045, T040 → T046, T041 → T047 and T048, T043 → T049.
- **US3**: T050 and T051 turn green after T037. T050 and T051 → T054. T052 and T053 → T055 and T056. T055 needs T045, because it extends the same section. T067 and T068 close their stories.
- Phase 6 follows all three stories, with T062 before T063. Phase 7 follows T063.

### Parallel opportunities

US1's four groups touch different files until T034:

```bash
Task: "T012, T013 the mutant list, in mutate-list.mjs and its test"
Task: "T014 to T023 the copy, in mutate-copy.mjs and its test"
Task: "T024 to T029 running tests, in mutate-run.mjs and its test"
Task: "T030 to T033 verdicts, in mutate-verdict.mjs and its test"
```

In US2, T044 to T049 each edit different files and can run side by side once their tests are red.

## Implementation Strategy

1. **MVP**: Phases 1 to 3. The tool replaces the hand-made scripts, even before the audit documents mention it.
2. **US2** makes the audit use it. Land it together with US1, because the request is about the audit.
3. **US3** adds replay and loop use. It is small once US1 exists.

One session is enough. Parallel streams would save time only on the four module groups in US1, and each would need its own worktree.

## Phase 8: TDD remediation

From the audit at `bd29fcb9` (`tdd/verification.md`, verdict FAIL). **The feature is not done until T070 to T077, the blocking findings, are cleared.** Work through this phase before Phase 7. Each task starts with a failing test or, for a test gap, with the saved mutant that survives. For the mutants, run `node .fork/ci/bin/mutate.mjs --only <ids>` and expect *killed*.

- [X] T070 Finding 1: a suite run that the adapter reports as failed kills the mutant even when its counts can't be read, both in the recheck of a survivor and with `"tests": "suite"`, in `<LIB>/mutate-verdict.mjs` (line 65) and `<CLI>` (line 159). The adapter must not change (FR-011). Prove it in `<ACC>` with a suite of three failing tests and with one long diff
  - Done 2026-12-16: U87, cycle 76. Two cases: four failing tests, and one long diff; each as a recheck and as `"suite"`.
- [X] T071 Finding 11: test that making and resetting the copy ignores `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` that name another repository, and the user's own `core.hooksPath`, in `<TEST>/mutate-copy.test.mjs`. M37 and M39 are killed
  - Done 2026-12-16: U97, cycle 86. M37 and M39 killed.
- [X] T072 Finding 12: test that `--report` into a separate code worktree is refused, in `<ACC>` (line 294). M43 is killed
  - Done 2026-12-16: `S017-U68 --report is refused inside a separate code worktree too`. M43 killed.
- [X] T073 Finding 13: test that a mutant whose reset failed has `restored: false`, in `<ACC>` (line 79). M45 is killed
  - Done 2026-12-16: `S017-U57 a mutant whose final reset failed is not claimed as restored`. M45 killed.
- [X] T074 Finding 14: test through the command that a hung unmodified test is stopped and that the calculated limit is used, in `<ACC>`. M46 and M47 are killed
  - Done 2026-12-16: U98, cycle 87: the report gives each limit, and `--timeout-sec` now also limits the unmodified run. M46 and M47 killed.
- [X] T075 Finding 15: test through the command that a run folder that can't be removed is named and gives exit 2, in `<ACC>`. M44 is killed
  - Done 2026-12-16: `S017-U25 a run folder that cannot be removed is named and exits 2`. M44 killed.
- [X] T076 Finding 16: test through the command a survivor with `"tests": "suite"`, a file whose original fails the syntax check, and a link left out of the copy, in `<ACC>`. M48, M49 and M51 are killed
  - Done 2026-12-16: Three tests (U52, U29, U67). M48, M49 and M51 killed.
- [X] T077 Finding 17: test that a signal during a synchronous step leaves an earlier report as it was, in `<ACC>` (line 97). M36 is killed
  - Done 2026-12-16: Cycle 88: the new test showed a real defect, now fixed. M36 killed.
- [X] T078 Finding 18: extend A7's test to a suite with several failing tests, in `<ACC>` (line 212); it may be the same test as T070's
  - Done 2026-12-16: Covered by U87.
- [X] T079 Finding 2: compare real paths in the `--report` guard, so that a link or other letter case can't reach a file in a worktree, and refuse a list that is also the report, in `<CLI>` (lines 66 and 222). Prove it in `<ACC>`: the source file and the list are unchanged and the exit code is 2
  - Done 2026-12-16: U88, cycle 77.
- [X] T080 Finding 3: the reset also restores the copy's git state and the run's cache folder, or `restored` says that it didn't, in `<LIB>/mutate-copy.mjs` (line 154). Prove it in `<ACC>`: after a mutant that leaves a tag behind, a harmless mutant with the same test survives
  - Done 2026-12-16: U89, cycle 78. The module test checks tags, branches, settings, hooks and stash after a reset.
- [X] T081 Finding 4: a closed output pipe doesn't leave the run folder or a test process behind, in `<CLI>`. Prove it in `<ACC>` by closing standard output after the first line
  - Done 2026-12-16: U90, cycle 79: the run goes on and writes its report.
- [X] T082 Finding 5: handle SIGHUP like SIGTERM, in `<CLI>` (line 270). Prove it by adding the signal to the loop in `<ACC>` (line 124)
  - Done 2026-12-16: U91, cycle 80.
- [X] T083 Finding 19: run one Python and one Deno mutant through the command, in `<ACC>`, skipped where the program isn't installed
  - Done 2026-12-16: U99: both run through the command.
- [X] T084 Findings 6 to 10: fix each, test first, or have the owner accept it as a limit in `<ROOT>/.fork/ci/README.md`: the missing report folder, the largest `--timeout-sec`, the `internal error` cases, CRLF files with `text=auto`, and ignored files that change
  - Done 2026-12-16: U92 to U96, cycles 81 to 85: all five fixed.
- [X] T085 Findings 20 and 21: raise U62's 3 s limit and remove the unused import, in `<ACC>`. `node .fork/ci/bin/tdd.mjs suite` passes
  - Done 2026-12-16: 8 s, and the import is gone.
- [X] T086 Re-audit with `/speckit-tdd-verify`: run the saved list first, then add mutants only for code changed since `bd29fcb9`. All 11 survivors are killed
  - Result 2026-12-16: FAIL at `fe9816dc`; see Phase 9.

## Phase 9: TDD remediation, second audit

From the re-audit at `fe9816dc` (`tdd/verification.md`, verdict FAIL; finding numbers are that report's). **The feature is not done until T087 to T089, the blocking findings, are cleared.** Work through this phase before Phase 7.

- [X] T087 Finding 8: extend U95's test to a git filter from the user's settings and to `working-tree-encoding`, in `<TEST>/mutate-copy.test.mjs` (line 344). `node .fork/ci/bin/mutate.mjs --only M73,M74` reports both killed
  - Done 2026-12-16: M73 and M74 killed.
- [X] T088 Finding 9: test that a closed standard error doesn't stop a run with `--only`, in `<TEST>/mutate-audit.acceptance.test.mjs` (line 47). `node .fork/ci/bin/mutate.mjs --only M68` reports it killed
  - Done 2026-12-16: M68 killed.
- [X] T089 Finding 10: record a killed mutant for each of U99's two tests in `tdd/mutants.json` and the cycle log, with its failure and `restored: true`
  - Done 2026-12-16: M80 and M81 killed; failures in the cycle log.
- [X] T090 Finding 1: the tool runs for a user with `core.fsmonitor = true`, test first in `<TEST>/mutate-copy.test.mjs`, then in `<LIB>/mutate-copy.mjs` (lines 18 and 67)
  - Done 2026-12-16: U100, cycle 89.
- [X] T091 Finding 2: a suite run without counts kills only when its output shows that tests ran and failed; a TypeScript type error with `"tests": "suite"` is *could not run*, test first in `<TEST>/mutate-audit.acceptance.test.mjs`, then in `<LIB>/mutate-verdict.mjs` (line 12). U87 still passes
  - Done 2026-12-16: U101, cycles 90 and 91. U87 still passes.
- [X] T092 Findings 3 to 7: fix each, test first, or have the owner accept it as a limit in `<ROOT>/.fork/ci/README.md`: a report through a link to a missing file, a report path that is a folder, an ignored file that can't be read, `nohup`, and `process.exit(0)` in a suite run
  - Done 2026-12-16: U102 and U103 (cycles 92 and 93) fix the report link, the report folder and the ignored file. `nohup` and `process.exit(0)` in a suite run are documented limits in `.fork/ci/README.md`; the owner has yet to accept them.
- [X] T093 Re-audit with `/speckit-tdd-verify`: the saved list first, then mutants only for code changed since `fe9816dc`
  - Done 2026-12-16: the third audit, FAIL at `89a26ea1`; see Phase 10

## Phase 10: TDD remediation, third audit

From the audit at `89a26ea1` (`tdd/verification.md`, verdict FAIL; finding numbers are that report's). T093's result: FAIL at `89a26ea1`. **The feature is not done until T094, the one blocking finding, is cleared.** Work through this phase before Phase 7.

- [X] T094 Finding 1: extend U102's test with a link whose target is relative to the link's own folder, with the tool started from another folder, in `<TEST>/mutate-audit.acceptance.test.mjs` (line 243). `node .fork/ci/bin/mutate.mjs --only M83` reports it killed
  - Done 2026-12-16: `da0cbdc9`; M83 is killed
- [X] T095 Finding 2: U101's command test also checks each mutant's reason, in `<TEST>/mutate-audit.acceptance.test.mjs` (line 240). `node .fork/ci/bin/tdd.mjs file .fork/ci/test/mutate-audit.acceptance.test.mjs` passes
  - Done 2026-12-16: `da0cbdc9`; M98 is killed
- [X] T096 Finding 3: check the default report path as `--report` is checked, so that a `tdd/mutation-report.json` that is a link is refused, test first in `<TEST>/mutate-audit.acceptance.test.mjs`, then in `<CLI>` (line 235); or have the owner accept it as a limit in `<ROOT>/.fork/ci/README.md`
  - Done 2026-12-16: U104 (cycle 94), `e7cd4e9d`
- [X] T097 Findings 4 and 5: fix each, test first, or have the owner accept it as a limit in `<ROOT>/.fork/ci/README.md`: an ignored file that is only touched during a run, the two `internal error` messages for `--report`, and `"tests": "suite"` in a folder whose tests run through `npm test`
  - Done 2026-12-16: U105, U106 and U107 (cycles 95 to 97). `npm test` folders are a documented limit with an accurate message
- [X] T098 Finding 7: the owner accepts or rejects the two limits that T092 documented (`nohup`, and `process.exit(0)` in a suite run), and the decision is recorded here
  - Done 2026-12-16: the owner accepted both limits
- [X] T099 After T094, `node .fork/ci/bin/mutate.mjs` reports `sampled 97/97`. Then re-audit with `/speckit-tdd-verify`: the saved list first, then mutants only for code changed since `89a26ea1`
  - Done 2026-12-16: `sampled 103/103` at `6a06b1a5`, with six more mutants. The owner closed the audit instead of a fourth round
