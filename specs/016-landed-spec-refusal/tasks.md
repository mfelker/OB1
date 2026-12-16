---

description: "Tasks for spec 016: a refusal for a landed spec names routes that work"
---

# Tasks: A refusal for a landed spec names routes that work

**Input**: Design documents from `/specs/016-landed-spec-refusal/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/guard-landed.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: write each test first and confirm it FAILS for the right reason. Record the red in `tdd/cycle-log.md`.

**TDD loop**: the `[U#]`/`[A#]` markers refer to `tdd/test-list.md`, which `/speckit-tdd-run` works through. **Never tick a marked task by hand.** Unmarked tasks are ticked when done.

**Characterization tests**: a task marked *(passes today)* pins behavior that must not change, so it has no red. Run it green on untouched code, then record a killed mutant before it counts as `BASELINE` (spec 014); the test list names the mutant for each.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: the user story the task belongs to

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-016-landed-spec-refusal` (spec worktree; fork feature done in place)
- `<UNIT>` = `<ROOT>/.fork/ci/test/feature-guard.test.mjs`
- `<ACC>` = `<ROOT>/.fork/ci/test/feature-guard.acceptance.test.mjs`
- `<DECIDE>` = `<ROOT>/.fork/ci/lib/feature-guard.mjs`
- `<GUARD>` = `<ROOT>/.fork/ci/bin/feature-guard.mjs`
- "The landed reason" and "today's message" are the two texts in `<ROOT>/specs/016-landed-spec-refusal/contracts/guard-landed.md`

## Phase 1: Setup

No setup: the guard, its fixtures and its test files exist (spec 010). Baseline on 2026-12-15: 526 tests, all passing.

## Phase 2: Foundational (blocks US1 and US2)

**Purpose**: one shared Status reader, so the guard and the CLI agree on what a spec's Status is (plan Complexity Tracking).

- [X] T001 [U5] Unit test: `statusOf` returns the Status line's value from a spec text, and undefined when there is no Status line, in `<ROOT>/.fork/ci/test/feature-model.test.mjs`
- [X] T002 [U5] Move `statusOf` from `<ROOT>/.fork/ci/bin/feature.mjs` to an export of `<ROOT>/.fork/ci/lib/feature-model.mjs`, and import it in `bin/feature.mjs`. No behavior change: `feature-cli.acceptance.test.mjs` stays green

**Checkpoint**: T001 green, existing feature CLI tests green.

## Phase 3: User Story 1 - A refused commit says how to record the bookkeeping (Priority: P1) 🎯 MVP

**Goal**: the commit guard names the two routes for a landed spec, and drops its `--no-verify` line when every refused path is landed (FR-001 to FR-005, FR-007 to FR-009, FR-011).

**Independent Test**: in a checkout held by X, stage a change to the folder of a spec that fork `main` records as landed, commit, and read the refusal.

### Tests for User Story 1 (mandatory; write first, confirm red)

- [X] T003 [US1] [A1] Acceptance test, first red, the issue #39 replay: checkout held by X, Y's Status on `main` is `Landed <date> via <sha>`, a staged change to `specs/Y/tasks.md`. `--staged` exits 1 with the landed reason, and the output does not contain "from its own worktree", in `<ACC>`
- [X] T004 [US1] [A2] Acceptance test: the same with `Landed <date> via fork PR #<N>`, in `<ACC>`
- [X] T005 [US1] [U1] Unit test: given Y in the set of landed specs, `decide()` refuses with exactly the landed reason and marks the refusal as landed, in `<UNIT>`
- [X] T006 [US1] [U2] Unit test *(passes today)*: `decide()` gives exactly today's message, with no landed mark, when Y is not in the set and when no set is given, in `<UNIT>`
- [X] T007 [US1] [U3] [U4] Unit test *(passes today)*: a landed holder may still write in its own folder, and an unheld checkout may write in a landed spec's folder, in `<UNIT>`
- [X] T008 [US1] [U8] [U9] Acceptance test *(passes today)*: for each of `Draft`, `Spec landed — awaiting fork PR`, `Abandoned <date>`, an unrecognized Status, no Status line, and no `spec.md` on `main`, the commit is refused with exactly today's message and the `--no-verify` line, in `<ACC>`
- [X] T009 [US1] [U6] Acceptance test: Y is landed on `main` while the held checkout, a worktree on an older branch, still has Y as `Draft`. The refusal is the landed reason, in `<ACC>`
- [X] T010 [US1] [U7] Acceptance test *(passes today)*: the held checkout's copy of Y says `Landed …` but `main` says `Draft`. The refusal is today's message, in `<ACC>`
- [X] T011 [US1] [A5] Acceptance test: when every refused path belongs to a landed spec, including paths in two different landed specs, the output does not contain `--no-verify`, in `<ACC>`
- [X] T012 [US1] [U10] Acceptance test: a commit that touches one landed and one not-landed spec gives each path its own message and keeps the `--no-verify` line, in `<ACC>`
- [X] T013 [US1] [U11] Acceptance test *(passes today)*: a path outside a commit grant keeps the `--no-verify` line even when it belongs to a landed spec, in `<ACC>`
- [X] T017 [US1] [A3] Acceptance test *(passes today)*: route 1. After a refused commit, in an owner environment: release X, set Y, commit, release Y, set X, all through `bin/feature.mjs`. The commit succeeds with the pre-commit hook active, and the checkout is held by X again, in `<ACC>`
- [X] T018 [US1] [A4] Acceptance test *(passes today)*: route 2. With the main checkout held by X, commit a change to landed spec Y in a new worktree on a `fork/` branch that holds no feature. The commit succeeds with the pre-commit hook active, in `<ACC>`

### Implementation for User Story 1

- [X] T014 [US1] [U1] [U2] [U3] [U4] In `decide()`, accept the optional set of landed spec names and, in the branch that refuses another feature's existing folder, return the landed reason and mark for a spec in the set (contract "File mode", research R1, R3), in `<DECIDE>`
- [X] T015 [US1] [A1] [A2] [U6] [U7] [U8] [U9] Add the landed lookup: for the spec folders a write touches, read `spec.md` from local `main` and keep those whose Status parses as landed. Any failure means not landed (contract "When a spec counts as landed", research R2), in `<GUARD>`
- [X] T016 [US1] [A1] [A2] [A5] [U10] [U11] In `stagedCheck()`, pass the landed set to `decide()`, and leave out the closing `--no-verify` line only when every refused path is marked landed (contract "Commit mode", research R3), in `<GUARD>`

- [X] T037 [US1] [A1] [A2] [A3] [A4] [A5] Outer loop green for US1: these pass as plain tests, with no `todo` left, in `<ACC>`

**Checkpoint**: T003 to T018 green; U74, U80, U105 to U111 unchanged and green. This is a usable MVP: the case in fork issue #39 is fixed.

## Phase 4: User Story 2 - A refused agent edit says the same (Priority: P2)

**Goal**: the agent edit guard gives the same explanation, with route 1 as the owner's action (FR-005, FR-006).

**Independent Test**: send the guard an agent edit of a landed spec's file from a held checkout and read the denial.

### Tests for User Story 2 (mandatory; write first, confirm red)

- [X] T019 [US2] [A6] Acceptance test: in a checkout held by X, `--hook` with a Write to landed Y's folder denies with exactly the landed reason, the same text `--staged` prints for that path, in `<ACC>`
- [X] T020 [US2] [U12] Acceptance test *(passes today)*: `--hook` with a write to a spec whose Status on `main` is `Spec landed — awaiting fork PR` denies with exactly today's message, in `<ACC>`
- [X] T021 [US2] [A7] Acceptance test: that denial gives route 1 to "the owner, in their own terminal" and never names the release subcommand as a command to run (the rule U80 applies to the other refusals), in `<ACC>`

### Implementation for User Story 2

- [X] T022 [US2] [A6] [A7] [U12] In `hook()`, pass the landed set for the target path to `decide()`, using the lookup from T015, in `<GUARD>`

- [X] T038 [US2] [A6] [A7] Outer loop green for US2: these pass as plain tests, with no `todo` left, in `<ACC>`

**Checkpoint**: T019 to T021 green; U95 to U98, A10 to A17 and A20 unchanged and green.

## Phase 5: User Story 3 - The README documents both routes (Priority: P3)

**Goal**: the full steps of both routes are in the fork README, under the heading the message names (FR-010).

**Independent Test**: follow each route using only the README.

### Tests for User Story 3 (mandatory; write first, confirm red)

- [X] T023 [US3] [A8] [U14] Docs test: `.fork/README.md` has a section "Change a landed spec's folder" inside "Parallel sessions" that gives route 1 (owner only; release, set, commit, release, set, in that order), route 2 (a worktree on a `fork/` branch that holds no feature, then a fork PR), when each fits, and the `SPECIFY_FEATURE_DIRECTORY` limit, in `<ROOT>/.fork/ci/test/feature-docs.test.mjs`
- [X] T024 [US3] [U13] Docs test: the README section named in the landed reason exists as a heading in `.fork/README.md`, so the two can't drift apart, in `<ROOT>/.fork/ci/test/feature-docs.test.mjs`

### Implementation for User Story 3

- [X] T025 [US3] [A8] [U13] [U14] Add the section after "Abandon a feature", with each route's commands in order (contract "README", research R4, R5), in `<ROOT>/.fork/README.md`
- [X] T026 [P] [US3] Update the `--hook` and `--staged` rows to describe the landed message and the closing line, in `<ROOT>/.fork/ci/README.md`

- [X] T039 [US3] [A8] Outer loop green for US3: these pass as plain tests, with no `todo` left, in `<ROOT>/.fork/ci/test/feature-docs.test.mjs`

**Checkpoint**: T023 and T024 green; U190 and U191 still accept every command the READMEs name.

## Phase 6: Gate Self-Check

- [X] T027 Refactor with tests green, in `<DECIDE>` and `<GUARD>`
  - Done 2026-12-15: refactored mid-loop in `80bf787a` (refusals as a list, one `specFolder` pattern). The reread here changed only a stale comment in `<DECIDE>`.
- [X] T028 Run the automated part of `<ROOT>/specs/016-landed-spec-refusal/quickstart.md` and record the suite counts here
  - Result 2026-12-15: `feature-guard` 17/17, `feature-guard.acceptance` 67/67, `feature-model` 37/37, `feature-docs` 22/22; suite tests=548 pass=548 fail=0 (sql-unverified, advisory). No existing test changed: the only line removed from a test file is an import that gained `statusOf`.
- [X] T029 Run quickstart by-hand steps 1 and 2 (specs 015 and 009, changes nothing) and record both messages here
  - Result 2026-12-15, live guard in this worktree. 015 (landed): `specs/015-retrieval-benchmark belongs to feature 015-retrieval-benchmark, which has landed; this session is held by 016-landed-spec-refusal. Two routes work: (1) …; (2) …. Steps: .fork/README.md, "Change a landed spec's folder"`, as the contract gives it. 009 (not landed): `specs/009-stage-pr-513-mcp-auth-401 belongs to feature 009-stage-pr-513-mcp-auth-401; this session is held by 016-landed-spec-refusal; work on 009-stage-pr-513-mcp-auth-401 from its own worktree`.
- [X] T030 [P] `markdownlint-cli2 --config .github/.markdownlint.jsonc` passes on `<ROOT>/.fork/README.md`, `<ROOT>/.fork/ci/README.md` and `<ROOT>/specs/016-landed-spec-refusal/**/*.md`
  - Result 2026-12-15: 0 issues.
- [X] T031 Scope check: `git diff --stat main...HEAD` lists only `.fork/` and `specs/016-landed-spec-refusal/`
  - Result 2026-12-15: only those two paths.
- [X] T032 TDD audit: `/speckit-tdd-verify` writes `<ROOT>/specs/016-landed-spec-refusal/tdd/verification.md` with verdict PASS or PASS_WITH_GAPS
  - Result 2026-12-15: PASS_WITH_GAPS at `e389295c`, after FAIL at `e6d62a35` and `3c2780cd` (remediation T040 to T048).

## Phase 7: Post-merge

The land command does not count open tasks under this heading, so landing is not blocked by them.

- [X] T033 Owner, in their own terminal: land `016-landed-spec-refusal` (`.fork/README.md`, "Land a finished feature"), then push `main`
  - Done 2026-12-15: merge `0b6e6e5f`, Status commit `20b2b3ef`, pushed to fork `main`.
- [X] T034 Confirm the push run's `fork-ci-verdict` and "Spec Status check" pass, and record the run ID in `specs/016-landed-spec-refusal/tasks.md`
  - Result 2026-12-15: run 49718357876 on `20b2b3ef`: `fork-ci-verdict` success, "Spec Status check" success.
- [X] T035 Record T033 and T034 in `specs/016-landed-spec-refusal/tasks.md` by one of the two documented routes, without `--no-verify` (quickstart by-hand steps 3 and 4; SC-002 in real use)
  - Done 2026-12-15 by route 2: this commit, made in a worktree that holds no feature, on `fork/spec-016-closeout`, with the commit guard active. Route 1 (by-hand step 4) was not run again; the owner used the same steps for specs 015 and 008 earlier that day.
- [X] T036 Comment on fork issue #39 with the result and close it (owner approval before posting)
  - Done 2026-12-15, with owner approval: <https://github.com/mfelker/OB1/issues/39#issuecomment-7759257817>, issue closed.

## Dependencies & Execution Order

- T001 (red) → T002 (green). Both block T015.
- **US1**: write T003, T004, T009, T011 and T012 first and record each red against today's code, with `{ todo: true }` so the suite stays green. Run the baselines T006, T007, T008, T010, T013, T017 and T018 green on the same code. Then T005 (red) → T014 → T015 → T016, flipping each `todo` as it passes, and T037 last.
- **US2**: needs T014 and T015. T019 and T021 (red), T020 (baseline) → T022 (green) → T038.
- **US3**: T024 needs the landed reason from T014. T023, T024 (red) → T025 (green) → T039. T026 is independent.
- Phase 6 follows all three stories. Phase 7 follows T032.

### Parallel opportunities

US1 and US2 share `<ACC>`, `<UNIT>` and `<GUARD>`, so run them one after the other. Only T026 (its own file) and T030 (read-only) can run beside other tasks:

```bash
Task: "T025 Add the section to .fork/README.md"
Task: "T026 Update the --hook and --staged rows in .fork/ci/README.md"
```

## Implementation Strategy

1. **MVP**: Phase 2 and US1. It fixes the case reported in fork issue #39.
2. **US2** adds one call in the edit guard and proves that both guards say the same thing.
3. **US3** adds the README section. Land it together with US1, because the message points to it.

One session is enough: the code change is small and the stories share files.

## Phase 8: TDD remediation

From `specs/016-landed-spec-refusal/tdd/verification.md` (verdict FAIL at `e6d62a35`). **The feature is not done until T040 to T042 are cleared** and T032's re-audit reads PASS or PASS_WITH_GAPS. `<DOCS>` = `<ROOT>/.fork/ci/test/feature-docs.test.mjs`. Each "fails with" mutant is applied, observed and restored exactly.

- [X] T040 [US3] Finding 1 (HIGH, `<DOCS>:203`, `:208`): S016-A8 asserts what each route fits, as the contract gives it: route 1 one small change to one spec; route 2 several specs at once, or a change that should go through CI. Done when `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-docs.test.mjs` passes and S016-A8 fails with route 1's "Fits" sentence reworded (R1)
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T041 [US3] Finding 2 (HIGH, `<DOCS>:200`, `:204`): S016-A8 asserts the arguments too: route 1 sets the landed spec first and the previous feature last; route 2 cuts a `fork/` branch from `main` and opens the PR with `-R mfelker/OB1 --base main`. Done when the same file passes and S016-A8 fails with each of R2, R3, R4 and M18
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T042 Finding 3 (HIGH, `<ROOT>/.fork/ci/test/feature-model.test.mjs:178`): S016-U5 gains a spec text that quotes a Status mid-line before its real Status line, and expects the real one. Done when `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-model.test.mjs` passes and S016-U5 fails with `^` removed from `statusOf` (M14)
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T043 [US2] Finding 4 (MED, `<GUARD>` `hook()`): add an acceptance test that an agent edit of a landed spec's file in an unheld worktree is allowed while the session's directory is a checkout held by X, in `<ACC>`. Done when it passes and fails with the holder taken from `input.cwd` (R5)
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T044 [US2] Finding 5 (MED, `<ACC>:829`): add the landed refusal to the list in U80 in `<UNIT>`, so one rule covers every refusal, and keep S016-A7 as the end-to-end check for US2-AS2 with a comment saying so. Done when `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-guard.test.mjs` passes
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T045 [US3] Findings 6 and 7 (LOW): in `<ROOT>/.fork/README.md`, say that `set` takes the id without `specs/`, that the last `set` is skipped when nothing held the checkout, and start route 2 with a `cd` to the fork-`main` checkout. Done when the docs tests and markdownlint pass
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T046 Findings 9 to 11 (LOW): `assertRefusedWith` reports stderr on failure; U8 compares the whole output; U7, U11 and `landedSpecSection()` reuse the existing helpers; the test list's `updated_at` is current. Done when `node .fork/ci/bin/tdd.mjs suite` passes
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 7.
- [X] T047 Finding 8 (LOW, owner decision): either name the fork-`main` checkout in route 1 of the refusal (contract, `guard-text.mjs` and `<DECIDE>` change together, red first), or record here that the README pointer is enough
  - Owner decision 2026-12-15: the README pointer is enough. The refusal text and the contract stay as they are.
- [X] T048 [US3] Re-audit finding 1 (HIGH, `<DOCS>`, S016-A8): compare each route's whole command list, so that no lost or changed step or argument can pass. Done when S016-A8 fails with `git add` removed from either route, the commit's pathspec removed, or the `where` step removed
  - Done 2026-12-15, evidence in `tdd/cycle-log.md`, cycle 8. It completes T041, which checked only the arguments the first audit named.
