---
description: "Tasks for spec 011: land reports a failed origin fetch"
---

# Tasks: Land reports a failed origin fetch

**Input**: Design documents from `specs/011-land-fetch-failure-message/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/land-fetch-failure.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: red-green-refactor, reds in `tdd/cycle-log.md`.

**TDD loop**: the `after_tasks` hook adds the `[U#]`/`[A#]` markers; `/speckit-implement` ticks marked tasks. **Never tick a marked task by hand.**

## Path Conventions

Root is the spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message`; every source path below is under its `.fork/ci/`.

## Phase 1: Setup

No setup: the branch, worktree and reservation exist (spec 010 `new`), and the test runner is the fork adapter.

## Phase 2: Foundational

None.

## Phase 3: User Story 1 - Owner sees the real reason land stopped (Priority: P1) 🎯 MVP

**Goal**: a PR-lane `land` with its spec merged and an unfetchable origin stops with `cannot fetch origin: <git error>; fix access to origin, then run land again` and changes nothing.

**Independent Test**: U245 end to end (quickstart step 2).

### Tests for User Story 1 (MANDATORY) ⚠️

- [X] T001 [P] [US1] [U262] [U263] [U264] [U265] Unit test: `selectPhase` with `fetchError` set (`data-model.md` Landing state.fetchError) stops with the fetch-failure message, includes the error text, omits `: <error>` when it is `''`, never says "merge the fork PR" or "push main", and still selects phase 1 when the spec is not merged, and keeps only git's first error line [U265], in `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message/.fork/ci/test/feature-land.test.mjs`
- [X] T002 [P] [US1] [A45] Acceptance test: correct U245 so the stop line is the fetch-failure message carrying git's error and the old "merge the fork PR" advice is absent; keep its nothing-changed assertions, in `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message/.fork/ci/test/feature-cli.acceptance.test.mjs`

### Implementation for User Story 1

- [X] T003 [US1] [U262] [U263] [U264] [U265] Add the `fetchError` stop to `selectPhase` after the phase-1 rule, per `contracts/land-fetch-failure.md`, in `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message/.fork/ci/lib/feature-land.mjs` (depends on T001)
- [X] T004 [US1] [A45] Make `remoteState` return `{ fetchError }` (`data-model.md` Landing state.fetchError: trimmed stderr or message) instead of the fake not-merged values, in `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message/.fork/ci/bin/feature.mjs` (depends on T002, T003)

- [X] T009 [US1] [A45] Outer-loop test A45 (U245) green before US1 is complete

## Phase 4: Polish

- [X] T005 Add the fetch-failure stop to the land recipe in `/Users/mfelker/Projects/ob1/.worktrees/spec-011-land-fetch-failure-message/.fork/README.md`
- [X] T006 Run the full suite through the fork adapter (`suite` mode) → green (SC-002)
- [X] T007 Run `/speckit-tdd-verify` and record the verdict in `specs/011-land-fetch-failure-message/tdd/verification.md`

## Phase 5: Post-merge

- [ ] T008 (post-merge) Owner lands spec 011 with the feature CLI's land command in their own terminal

## Dependencies

T001 → T003; T002 + T003 → T004; T004 → T005, T006 → T007. One story only.

## Parallel Example

T001 and T002 touch different files and can be written together.

## Implementation Strategy

US1 is the whole feature (MVP = everything). Keep the change to one stop rule and one catch block.

## Phase 6: TDD remediation

From `tdd/verification.md` (verdict PASS_WITH_GAPS at `3f9f5ea3`). All findings are LOW, and none blocks landing.

- [X] T010 [US1] [U266] Finding 1: pin or drop the per-line trim in the fetch-failure stop (`.fork/ci/lib/feature-land.mjs:14`, with `.fork/ci/bin/feature.mjs:165`). Either add a `selectPhase` unit test with a whitespace-only first line and a trailing-space error line, after stating the rule in `contracts/land-fetch-failure.md`, or remove the redundant trim. Done when mutant M5 (drop `.map(l => l.trim())`) fails `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-land.test.mjs`, or the trim is gone and the file stays green
- [X] T011 [US1] [A47] Finding 2: extend U245 (`.fork/ci/test/feature-cli.acceptance.test.mjs:993-1013`) to assert the feature's active marker in its worktrees is unchanged after the stop (FR-004 "release"). Done when `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U245 a PR-lane land rerun with origin unreachable stops and changes nothing"` passes and fails with a mutant that calls `releaseEverywhere` before the stop
- [X] T012 Finding 3: reword `spec.md` SC-002 so it matches research R3 (U245's stop-line assertion was deliberately corrected; every other existing `land` test passes unchanged). Done when SC-002 and R3 agree (`grep -n "SC-002" specs/011-land-fetch-failure-message/spec.md`)
