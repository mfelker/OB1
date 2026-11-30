---

description: "Tasks for spec 012: new names the worktree that failed"
---

# Tasks: `new` names the worktree that failed

**Input**: Design documents from `/specs/012-worktree-failure-message/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/new-partial-message.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: write each test first and confirm it FAILS for the right reason; the red is recorded in `tdd/cycle-log.md`.

**TDD loop**: the `after_tasks` hook (`tdd.plan`) adds `[U#]`/`[A#]` markers and writes `tdd/test-list.md`. **Never tick a marked task by hand**; unmarked tasks are ticked when done.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message` (spec worktree; fork feature done in place)

## Phase 1: Setup

No setup: the CLI, fixtures and test file exist (spec 010).

## Phase 2: Foundational

None.

## Phase 3: User Story 1 - Owner sees which worktree `new` could not create (Priority: P1) 🎯 MVP

**Goal**: the partial-failure message names the worktree that failed (FR-001..FR-004).

**Independent Test**: fork-lane `new` with `.worktrees/` read-only says "spec worktree failed" and no "code worktree"; upstream-lane `new` with the code path blocked still says "code worktree failed".

### Tests for User Story 1 (mandatory; write first, confirm red — A3 is a characterization that must stay green)

- [X] T001 [US1] [A1] Acceptance test: a fork-lane `new` whose spec worktree cannot be created exits 3, says "spec worktree failed" with git's error text, and does not mention a code worktree, in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs
- [X] T002 [US1] [A2] Acceptance test: an upstream-lane `new` whose spec worktree cannot be created says "spec worktree failed" and not "code worktree failed", in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs
- [ ] T003 [US1] [A3] Characterization (green before T004) test: an upstream-lane `new` whose code worktree is blocked still says "code worktree failed" and not "spec worktree failed", and the rerun finishes with the same number (extend U161), in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs

### Implementation for User Story 1

- [X] T004 [US1] [A1] [A2] Label the partial failure with the step that failed (contracts/new-partial-message.md) in `newFeature` in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/bin/feature.mjs

**Checkpoint**: T001–T003 green; U161, U239, U254 still green.

- [X] T007 [US1] Outer loop green: A1–A4 pass in feature-cli.acceptance.test.mjs (A4 = existing U161 rerun) — 83/83 in the file, 2026-11-29

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T005 Amend the `new` exit-3 wording in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/specs/010-parallel-sessions/contracts/feature-cli.md only if it quotes "code worktree failed" (it currently does not; confirm and note) — confirmed: the contract states exit 3 only, no wording; no edit. The gap was recorded in specs/010-parallel-sessions/tdd/verification.md:36, left unedited (spec 010 is landed)
- [X] T006 Run the quickstart (focused file + full suite) per /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/specs/012-worktree-failure-message/quickstart.md and record the result — feature-cli file 83/83 pass; suite tests=509 pass=509 fail=0 (sql-unverified, advisory)

## Dependencies & Execution Order

- T003 (characterization, green) and T001–T002 (red) → T004 (green) → T007 → T005, T006.
- All tests share one file, so no [P] parallelism.

## Implementation Strategy

Single story = the MVP. One red per behavior, then the one-line-scope fix in `newFeature`.
