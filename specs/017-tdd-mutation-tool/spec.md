# Feature Specification: A mutation tool for the TDD audit

**Feature Branch**: `fork/spec-017-tdd-mutation-tool`

**Created**: 2026-12-15

**Status**: Landed 2026-12-16 via 2ece1400

**Input**: User description: "Give the fork's TDD audit a mutation tool. Today .specify/memory/tdd-profile.md has "mutation: null", so /speckit-tdd-verify plants deliberate mutants by hand and reports mutation_score: unmeasured. The tool should apply one mutant at a time to a throwaway copy, confirm the edit really applied, run the relevant tests through the existing TDD adapter, and report killed, survived or could not run. It must never change the real worktree or add dependencies to upstream folders. Out of scope: fork issue #40 and coverage tooling."

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-017-tdd-mutation-tool` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the tool and its tests), plus the TDD profile, the fork's rubric and loop overrides, the `/speckit-tdd-verify` skill and the fork READMEs |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none (builds on spec 003's TDD adapter, whose commands and results stay as they are) |

## User Scenarios & Testing *(mandatory)*

Terms:

- A **mutant** is one small deliberate fault in the code, written to check that a test notices it.
- The **auditor** is whoever runs the TDD audit, usually an agent session.
- The **real worktree** is the checkout that holds the feature's code.
- The **feature's tree** is everything in the real worktree that git tracks or would track, not only the contribution folder.
- A mutant's **relevant tests** are the ones the auditor names for it: one test, one test file or the whole suite.

### User Story 1 - Get a trustworthy verdict for each mutant (Priority: P1)

The auditor writes a list of mutants for the feature and runs the tool once. For each mutant, the tool starts from clean code in a throwaway copy, makes the edit, confirms that it applied, runs the relevant tests and records a verdict. The real worktree is never edited.

**Why this priority**: This is the request. Today each audit writes its own script for these steps. A mutant whose edit didn't apply looks like a survivor, and some audits (specs 011 and 013) edited the real worktree and restored it afterwards.

**Independent Test**: Run the tool on a small feature with one mutant that its tests catch, one that they miss and one whose target text doesn't exist. Check the three verdicts, and check that the real worktree is unchanged.

**Acceptance Scenarios**:

1. **Given** a mutant that breaks behavior a relevant test checks, **When** the tool runs, **Then** the verdict is *killed* and the report names the tests that ran and shows the failure.
2. **Given** a mutant that no relevant test notices, **When** the tool runs, **Then** the verdict is *survived* and the report names the tests that ran.
3. **Given** a mutant whose target text is missing or appears more than once, **When** the tool runs, **Then** the verdict is *could not run* with that reason, and no tests run for it.
4. **Given** a list of several mutants, **When** the tool runs, **Then** each one is tested alone against otherwise unmodified code, and one that could not run doesn't stop the rest.
5. **Given** a real worktree with or without uncommitted changes, **When** a run finishes, fails or is interrupted, **Then** every file in the real worktree is the same as before the run, apart from the run report.
6. **Given** a feature whose plan names its worktree by absolute path, **When** the tool runs, **Then** the tests run against the mutated copy and not against the named worktree.
7. **Given** a mutant that its named tests miss but another test in the suite catches, **When** the tool runs, **Then** the verdict is *killed*, marked as caught only by the full suite.

---

### User Story 2 - The audit reports a sampled score (Priority: P2)

The auditor runs `/speckit-tdd-verify`. The audit finds the tool through the TDD profile and uses it instead of planting mutants by hand. Its report gives a score with the numbers behind it, and lists every survivor for the auditor to judge.

**Why this priority**: The verdicts are useful without it, but until the audit uses the tool, reports keep saying `mutation_score: unmeasured`.

**Independent Test**: Run the audit on a feature with a mutant list, and compare the score in `tdd/verification.md` with the tool's own report.

**Acceptance Scenarios**:

1. **Given** the updated profile, **When** the audit reaches its test-strength phase, **Then** it runs the tool and edits no code by hand.
2. **Given** a run with killed and survived mutants, **When** the report is written, **Then** it gives the score as a sample (for example `sampled 38/41`), how many mutants were killed, survived and could not run, which files they covered, the tool's version, and the fact that the auditor chose the mutants.
3. **Given** a run in which every mutant could not run, **When** the report is written, **Then** the score is `unmeasured`, not 0 or 100.
4. **Given** a survivor the auditor judges to be equivalent (the edit changes nothing observable), **When** the report is written, **Then** the survivor is still listed and counted, with the judgment beside it.
5. **Given** a run in which every mutant was killed, **When** the audit gives its verdict, **Then** the sampled score is still listed as a gap, so the verdict is at best `PASS_WITH_GAPS`.

---

### User Story 3 - Run the same mutants again later (Priority: P3)

The mutant list is kept with the feature's other TDD evidence. After a fix, a later audit runs the same list, shows which survivors are now killed, and adds mutants only for code that changed since the last audit. During the TDD loop, the same tool supplies the recorded mutant that the fork's rubric asks for when a test passes on its first run.

**Why this priority**: Remediation and re-audits depend on replaying earlier mutants, which today means retyping them from prose. Fresh mutants in every round are also why audits keep finding new survivors and never finish. It builds on Story 1.

**Independent Test**: Run a list with one survivor, strengthen the test, run the unchanged list again and check that the verdict becomes *killed*.

**Acceptance Scenarios**:

1. **Given** a saved list and unchanged code and tests, **When** it is run again, **Then** every verdict is the same.
2. **Given** a saved list and code that has since changed so that a mutant's target text is gone, **When** it is run again, **Then** that mutant is reported as *could not run*, never as killed or survived.
3. **Given** a new test that isn't committed yet, **When** the tool runs during the TDD loop, **Then** the copy includes that test and the report says that uncommitted changes were included.
4. **Given** a feature that was audited before, **When** it is audited again, **Then** the saved list is run first, and every new mutant is in code that changed since the last audit.

### Edge Cases

- **Tests already failing**: the relevant tests fail, or match no test, before any edit. Every mutant that relies on them is *could not run*, because a failure would prove nothing.
- **Broken syntax**: the edit leaves a file that fails a syntax check. The verdict is *could not run*, because any test would fail on it.
- **Failure without an assertion**: the syntax is valid, but the test fails with an error, such as a missing export or a crash. The verdict is *killed*, flagged so that the auditor can judge whether the mutant was a fair one.
- **Unreadable result**: the adapter can't read the test counts. *Could not run*.
- **Endless run**: the edit makes the tests hang. The tool stops them, including anything they started, after a time limit and reports *could not run: timed out*. The auditor can judge it from there.
- **Edit that changes nothing**: the replacement text is the same as the original. *Could not run*.
- **Out-of-bounds target**: the file is outside the feature's tree, is ignored by git, is reached through a link that leads outside it, or is itself a test file. *Could not run*.
- **Separate code worktree**: for staged and upstream-bound features, the code is in a different worktree from the spec. The copy is made from the code worktree.
- **Database tests**: a throwaway copy of the files doesn't isolate a database. A mutant whose relevant tests are SQL checks is *could not run*, with that reason. If the full suite would use a database, survivors aren't rechecked and the report says so.
- **Full suite unusable**: the full suite fails on the unmodified copy. Survivors stay *survived*, and the report says they weren't rechecked.
- **Tests that need installed packages**: the copy leaves out ignored files such as `node_modules`. If the relevant tests can't pass without them, the mutants are *could not run*.
- **Removed worktree**: the plan names a worktree that no longer exists (fork issue #40). The tool stops and shows the adapter's own message.
- **Unreadable list**: the list is missing, empty or malformed. The tool stops before making a copy and says what is wrong.
- **Interrupted run**: a copy may be left behind. It is outside the real worktree and safe to delete.

## Requirements *(mandatory)*

### Functional Requirements

**Isolation**

- **FR-001**: The tool MUST make every edit and run every test in a throwaway copy outside the real worktree.
- **FR-002**: The tool MUST NOT change any file in the real worktree, or its repository's branches, stash, list of worktrees, settings or active feature. The only exception is the run report (FR-024). This holds when a run fails or is interrupted.
- **FR-003**: After a run, the tool MUST check that the real worktree's files are unchanged, apart from the run report, and MUST report any difference as an error.
- **FR-004**: The copy MUST match the feature's tree as it stands, including uncommitted changes and new files. The report MUST name the commit and say whether uncommitted changes were included.
- **FR-005**: The tool MUST NOT copy files that git ignores, such as `.env` files and installed packages.
- **FR-006**: The tool MUST use one copy per run, keep the temporary files and test environments that the run creates with it, and remove it all when the run ends. The package download caches that the test runners already share between runs are the only exception. If it can't, it MUST say where the copy is.

**Applying a mutant**

- **FR-007**: The auditor MUST be able to give a list of mutants, each with an id, one or more edits, the relevant tests and, optionally, the behavior it targets. Each edit names a file, the exact text to replace and the replacement.
- **FR-008**: The tool MUST apply one mutant at a time, each to otherwise unmodified code. After each mutant, it MUST restore the copy and confirm that it matches the unmodified code before the next one.
- **FR-009**: The tool MUST apply an edit only when the target text appears exactly once. Before running tests, it MUST confirm that the copy differs from the unmodified code by exactly that mutant's edits. If any edit fails, the whole mutant is *could not run*.
- **FR-010**: The tool MUST refuse a mutant that edits a test file or any file outside the feature's tree.

**Running tests**

- **FR-011**: The tool MUST run tests only through the existing TDD adapter, and MUST NOT change the adapter's commands, results or exit codes. It MUST use the adapter from the unmodified checkout, never a mutated one.
- **FR-012**: The tool MUST confirm that the tests run against the copy. If it can't confirm this, the verdict MUST be *could not run*.
- **FR-013**: Before testing mutants, the tool MUST run their relevant tests on the unmodified copy, and they must pass with at least one test.
- **FR-014**: The tool MUST stop a mutant's tests, and everything they started, when they exceed a time limit that the auditor can change.
- **FR-015**: Before running tests, the tool MUST check the syntax of each mutated file whose language has a check available. A file that fails is *could not run*.
- **FR-016**: The tool MUST rerun each survivor on the full suite, provided the suite passes on the unmodified copy and uses no database. If another test catches it, the verdict is *killed*, marked as caught only by the full suite. If the rerun isn't possible or gives no clear result, the verdict stays *survived* and the report says why.

**Verdicts and report**

- **FR-017**: Every mutant in the list MUST get exactly one verdict:
  - *killed*: the edit was confirmed, and at least one relevant test, or a test in the full-suite rerun, was reported as failed. A failure that isn't an assertion is flagged.
  - *survived*: the edit was confirmed, every relevant test ran and passed, and the full-suite rerun, where possible, caught nothing.
  - *could not run*: anything else, with the reason.
- **FR-018**: The tool MUST NOT report a mutant as killed or survived when it is unsure. Unclear results are *could not run*.
- **FR-019**: For each mutant, the report MUST give its id, files, edits, the tests that ran, the verdict and, when killed, the failure that shows it.
- **FR-020**: The score MUST be given as a sample: killed out of killed plus survived, for example `sampled 38/41`. The counts for all three verdicts MUST appear with it, and it MUST be `unmeasured` when no mutant was killed or survived.
- **FR-021**: The run's overall result MUST let a caller tell apart "all killed", "some survived", "some could not run" and "the tool itself failed". When some survived and others could not run, both MUST be visible.

**Use by the audit**

- **FR-022**: The TDD profile MUST name the tool as its mutation command, and no longer say that no mutation tool exists.
- **FR-023**: The fork's rubric override MUST tell the auditor how to choose mutants for the tool, how to judge survivors, and how to record the score with its scope. It MUST say that a sampled score can't be compared between features and always counts as a gap, so a feature's verdict is at best `PASS_WITH_GAPS`.
- **FR-024**: The mutant list and the report MUST be kept with the feature's TDD evidence, so that a later audit can run the same list. The tool MUST write only the report.
- **FR-025**: A re-audit MUST run the saved list first, and MUST add mutants only for code that changed since the commit that the last audit verified.
- **FR-026**: The `/speckit-tdd-verify` skill MUST tell the auditor to use the tool, allow the mutant list and run report as files an audit may write, and follow FR-025. Every copy of the skill in the repository MUST say the same.
- **FR-027**: The tool MUST be usable during the TDD loop, and its report MUST hold what the rubric asks for in a recorded mutant: the edit, the failure and the confirmed restore. The fork's loop instructions MUST name it as a way to make that record.
- **FR-028**: The fork's documentation MUST explain how to write a list, run it and read the three verdicts.

**Dependencies**

- **FR-029**: The feature MUST NOT add a dependency, configuration or any other file to an upstream folder, and the tool MUST NOT need a third-party package.

### Key Entities

- **Mutant**: one deliberate fault: id, one or more edits, relevant tests and, optionally, the targeted behavior.
- **Mutant list**: the mutants for one feature, kept with its TDD evidence.
- **Verdict**: killed, survived or could not run, with the evidence or the reason.
- **Run report**: the verdicts of one run, the score and counts, the commit tested, whether uncommitted changes were included, and the tool's version.

### Testing Requirements *(mandatory)*

- **Runner**: the fork tooling's existing test suite in `.fork/ci/test/`, red-green-refactor with the failing test first
- **Behaviors that MUST have tests**:
  - each verdict, through the tool's real entry point (FR-017 to FR-019)
  - every *could not run* case under Edge Cases (FR-009, FR-010, FR-012 to FR-014, FR-018, FR-015)
  - a flagged non-assertion failure, and a mutant with several edits (FR-007, FR-017)
  - a survivor that the full suite catches, one that it misses, and one that can't be rechecked (FR-016)
  - a mutant that breaks the copy's own adapter (FR-011)
  - the real worktree and its repository unchanged after a normal, a failed and an interrupted run, with and without uncommitted changes (FR-001 to FR-004)
  - a plan that names its worktree by absolute path, and a feature with a separate code worktree (FR-012)
  - ignored files absent from the copy, and the copy, caches and temporary files removed (FR-005, FR-006)
  - each mutant starting from unmodified code (FR-008)
  - the score, including `unmeasured`, and each overall result (FR-020, FR-021)
  - the profile, rubric, skill, loop and documentation wording (FR-022, FR-023, FR-028, FR-025 to FR-027)
  - the adapter's existing tests still passing unchanged (FR-011)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a reference list with known outcomes that includes every *could not run* case under Edge Cases, 100% of the verdicts are correct.
- **SC-002**: The real worktree and its repository are identical before and after 100% of runs, including interrupted ones, apart from the run report.
- **SC-003**: The auditor runs a list of 41 mutants, the size of spec 016's audit, with one command and no manual step between mutants.
- **SC-004**: The first audit that uses the tool records a sampled mutation score with its counts and scope, and needs no hand-made mutant script.
- **SC-005**: Running a saved list twice on unchanged code gives identical verdicts.
- **SC-006**: When a feature is re-audited and its code hasn't changed, the audit adds zero new mutants.
- **SC-007**: The feature changes zero files in upstream folders.

## Assumptions

- The auditor writes the mutants; the tool runs them and doesn't invent them (owner decision, 2026-12-15, after an independent review).
- Timeouts count as *could not run*, although some mutation tools count them as killed. A slow machine would otherwise turn into a passing result.
- SQL mutants stay a manual step in this version, as they were in spec 007's audit.
- The relevant tests give the same result every time. The tool doesn't detect flaky tests.
- The rubric's other verdict rules stay as they are. A survivor inside a `DONE` behavior is still a `HIGH` finding.
- Existing audit reports aren't rewritten or re-scored.

### Out of scope

- Generating mutants automatically.
- Other TDD tools: an evidence checker, red replay, and a report of changed code that no mutant covers. Each would be its own spec.
- Coverage tooling.
- Fork issue #40 (the TDD adapter and a removed worktree).
- Running mutation checks in fork CI, or making a score a merge gate.
