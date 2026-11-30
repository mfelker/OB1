---

description: "Tasks for spec 013: shell guard follows the snapshotted checkout and survives a removed cwd"
---

# Tasks: shell guard follows the snapshotted checkout and survives a removed cwd

**Input**: Design documents from `/specs/013-guard-cwd-fixes/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/guard-cwd.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: write each test first and confirm it FAILS for the right reason. Record the red in `tdd/cycle-log.md`.

**TDD loop**: the `after_tasks` hook (`tdd.plan`) adds `[U#]`/`[A#]` markers and writes `tdd/test-list.md`. **Never tick a marked task by hand.** Unmarked tasks are ticked when done.

**Unchanged behavior** is pinned by the existing U100–U104, U218, U219, U227 and U257. No separate characterization task is added (spec 012 audit Finding 6: the loop never ticks a `BASELINE` task, which blocked `land`).

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-013-guard-cwd-fixes` (spec worktree; fork feature done in place)
- `<TEST>` = `<ROOT>/.fork/ci/test/feature-guard.acceptance.test.mjs`
- `<GUARD>` = `<ROOT>/.fork/ci/bin/feature-guard.mjs`

## Phase 1: Setup

No setup: the guard, fixtures and test file exist (spec 010).

## Phase 2: Foundational

None.

## Phase 3: User Story 1 - A command that changes directory never rewrites another checkout's active feature (Priority: P1) 🎯 MVP

**Goal**: the post-hook checks only the snapshotted checkout (FR-001..FR-003).

**Independent Test**: pre-hook in a checkout held by X, post-hook with cwd in a worktree of the same clone held by Y. Y's `feature.json` is unchanged and nothing is printed.

### Tests for User Story 1 (mandatory; write first, confirm red)

- [X] T001 [US1] [A1] Acceptance test, first red, the dogfood step 4 replay: pre-hook cwd = a checkout held by X, post-hook cwd = a worktree of the same clone held by Y, no file changed. Y's `feature.json` is byte-for-byte unchanged, X's too, and stdout is empty, in `<TEST>`
- [X] T002 [US1] [A2] Acceptance test: same move, but X's `feature.json` was changed by the command. X's is restored, Y's is untouched, and the reason names X, in `<TEST>`
- [X] T003 [US1] [A4] Acceptance test: the snapshotted checkout was removed by the command (pre-hook in a held worktree, worktree removed, post-hook cwd = the main checkout). The removed directory is not recreated, and stdout is empty, in `<TEST>`

### Implementation for User Story 1

- [X] T004 [US1] [A1] [A2] [A4] In `bashPost`, compare and restore `activePath(snap.checkout)`, and return silently when `snap.checkout` no longer exists (contracts/guard-cwd.md, research R1, R2), in `<GUARD>`

**Checkpoint**: T001–T003 green; U101–U104 and U257 still green.

## Phase 4: User Story 2 - A session whose working directory was removed still has a shell (Priority: P2)

**Goal**: a removed cwd is allowed with a warning; everything else stays fail-closed (FR-004..FR-006).

**Independent Test**: `--bash-pre` with a cwd that does not exist allows `ls` with a warning naming it, and writes no snapshot. It still refuses an owner-only command.

### Tests for User Story 2 (mandatory; write first, confirm red)

- [X] T005 [US2] [A5] Acceptance test, the dogfood step 6 replay: `--bash-pre` with an absolute cwd that does not exist and the command `git status` exits 0, prints no deny, prints a PreToolUse `additionalContext` that names the directory and says the active feature was not checked, and writes no snapshot, in `<TEST>`
- [X] T006 [US2] [A6] Acceptance test: `--bash-pre` with a cwd that does not exist still denies an owner-only `feature.mjs land` with the owner-only reason, in `<TEST>`
- [X] T007 [US2] [A7] Acceptance test: `--bash-post` with a cwd that does not exist returns a PostToolUse `additionalContext` warning naming the directory, and no `decision: "block"`, in `<TEST>`
- [X] T008 [US2] [A8] Acceptance test: `--bash-pre` still fails closed with `feature-guard failed:` when `cwd` is missing from the input, when it is relative, and when it is an existing directory outside any git checkout, in `<TEST>`

### Implementation for User Story 2

- [X] T009 [US2] [A5] [A6] [A7] [A8] In `bashPre` (after the owner-only check) and `bashPost`, treat a cwd that is a string, absolute, and does not exist as removed: print the contract's warning, and write or restore nothing (contracts/guard-cwd.md, research R3, R4), in `<GUARD>`

**Checkpoint**: T005–T008 green; U99, U218, U219, U227 still green.

- [X] T012 [US1] [US2] Outer loop green: A1–A8 pass in `<TEST>` (A3 = existing U101) — 52/52 in the file, 2026-11-30

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T010 Run the quickstart (focused file + full suite) per `<ROOT>/specs/013-guard-cwd-fixes/quickstart.md` and record the result here — guard acceptance file 52/52 pass; suite tests=522 pass=522 fail=0 (sql-unverified, advisory); contract message text matches `removedCwdNote`
- [X] T011 (post-merge) Update the dogfood record's repair table only with a pointer to this spec (`specs/010-parallel-sessions/evidence/dogfood.md`, steps 4 and 6: "fixed by spec 013"). This is a post-land task for the owner: spec 010 is landed, and its folder is not writable from this held checkout (fork issue #39)
  - Done 2026-11-30: steps 4 and 6 of the dogfood record now say "fixed by spec 013", committed together with spec 010's T067 tick.

## Dependencies & Execution Order

- US1: T001 (first red) → T002, T003 (red) → T004 (green).
- US2: T005 (red) → minimal T009 green → T008 (red against that minimal green: an absent cwd is let through) → T006, T007 → T009 complete.
- US1 and US2 touch the same two files, so no [P] parallelism. US2 does not depend on US1.
- T010 after both; T011 post-land.

## Implementation Strategy

US1 is the MVP: it removes the only manual repair that kept spec 010's SC-005 from being met. US2 follows in the same branch.

## Phase 6: TDD remediation

From `specs/013-guard-cwd-fixes/tdd/verification.md` (verdict PASS_WITH_GAPS at `bc6b2b1b`). No blocking findings; these close the listed gaps.

- [X] T013 [US2] Finding 1 (MED, surviving mutant M10 at `<GUARD>:83`): add an acceptance test that `--bash-post` with `cwd` absent, and with a relative `cwd`, returns `decision: "block"` with a `feature-guard failed:` reason (FR-005 "absolute", spec Assumptions), in `<TEST>`. Done when the test passes on the current code and fails with `<GUARD>:83` mutated to `if (!existsSync(input.cwd ?? ''))`, restored after: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "<new title>"`
- [X] T014 Finding 2 (LOW, `specs/013-guard-cwd-fixes/tdd/test-list.md:28`): add U218 and U227 to the traces of US2-AS4 in the test list (or a note under A8), so the list names every test covering the five fail-closed conditions. Done when `grep -n "U218\|U227" specs/013-guard-cwd-fixes/tdd/test-list.md` shows them tied to US2-AS4
- [X] T015 Finding 3 (LOW, `<TEST>:634`): S013-A8 builds its base input from a plain `heldRepo(...)` instead of `removedCwd()`, since no case uses the removed worktree. Done when `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A8 --bash-pre still fails closed when cwd is absent, relative, or an existing directory outside any checkout"` passes
