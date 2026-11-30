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
- [X] T003 [US1] [A3] Characterization (green before T004) test: an upstream-lane `new` whose code worktree is blocked still says "code worktree failed" and not "spec worktree failed", and the rerun finishes with the same number (extend U161), in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs — ticked by hand on the owner's say-so 2026-11-30: A3 is BASELINE (cycle 1, c189c9a3), which the loop never ticks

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

## Phase 5: TDD remediation

Audit `tdd/verification.md` (verdict FAIL at `f84ae82d`). The feature is not done until T008 is cleared.

- [X] T008 [US1] Finding 1 (HIGH): make S012-A1 and S012-A2 pin git's error text instead of `\S` (e.g. `spec worktree failed: fatal: .*Permission denied`) in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs:407,417; done when mutant M4 (drop `${(e.stderr ?? e.message).trim()}` at .fork/ci/bin/feature.mjs:47) fails A1 via `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "<A1 name>"`, restored, suite green
- [X] T009 [US1] [A5] Finding 2 (MED): add a resume test: after a spec-step partial (A1 setup), restore permissions, rerun the same `new`, assert exit 0, spec worktree on `fork/spec-011-foo`, one reservation above 010, in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs; done when it passes and `node .fork/ci/bin/tdd.mjs suite` is green
- [X] T010 [US1] Finding 3 + 6 (MED/LOW): one `withWorktreesReadOnly(repo, fn)` helper used by U254, S012-A1, S012-A2 that `t.skip`s with a reason as root or on win32, in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs:371-401; done when the suite is green and no chmod try/finally remains outside the helper
- [X] T011 [US1] Findings 4, 5, 9 (MED/LOW): note the `S<spec>-` test-id scheme in the file header, label A2's and A1's unlabelled assertions with their FR, rename or comment U161 as also carrying spec 012 A3, and tighten A2 to `doesNotMatch(/code worktree/)` in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs; done when the suite is green

Not tasked: Finding 7 (cosmetic fixture choice) and Finding 8 (a rule of the loop, not of this feature; report upstream to the TDD extension instead).

## Phase 6: TDD remediation (round 2)

Audit `tdd/verification.md` round 2 (PASS_WITH_GAPS at `4b356f28`). Nothing blocking; T009–T011 above stay open.

- [X] T012 [US1] Round-2 Finding 1 (MED): make S012-A1/S012-A2 locale-independent (pin `LC_ALL=C`, clear `LANGUAGE` for the spawned `new`, or match the quoted `spec-011-foo` path instead of `fatal:`/`Permission denied`) in /Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs:397; done when `LC_ALL=de_DE.UTF-8 node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "<A1 name>"` passes and mutant M4 still fails A1
