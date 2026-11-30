---
feature: 012-worktree-failure-message
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 4 # A5 added by T009 (audit round 1 Finding 2)
planned_at: 656a0993
updated_at: a532908d
suite_baseline: green
---

# Test List: `new` names the worktree that failed

Trace ids: `US1-AS<n>` = User Story 1, Acceptance Scenario n in `spec.md`; `FR-00n` = Functional Requirement.

## Outer loop: acceptance behaviors

All are observed through the real entry point, `node .fork/ci/bin/feature.mjs new …`, against the git fixtures.

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| A1  | A fork-lane `new` whose spec worktree cannot be created exits 3 with "spec worktree failed: <git error>" and no mention of a code worktree | US1-AS1, FR-001, FR-003, FR-004 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A1 a fork-lane new whose spec worktree cannot be created says the spec worktree failed and never mentions a code worktree` |
| A2  | An upstream-lane `new` whose spec worktree cannot be created says "spec worktree failed" and not "code worktree failed" | US1-AS2, FR-001, FR-003 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A2 an upstream-lane new whose spec worktree cannot be created says the spec worktree failed, not the code worktree` |
| A3  | An upstream-lane `new` whose code worktree is blocked says "code worktree failed" and not "spec worktree failed" | US1-AS3, FR-002, FR-003 | characterization | BASELINE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number` |
| A4  | After a partial failure, the same command run again finishes with the same number | US1-AS4, FR-004 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U161` |
| A5  | After a spec-worktree partial, the same command run again creates the spec worktree (with its active feature) and keeps the number | US1-AS4 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A5 after a spec-worktree partial, the same command run again creates the spec worktree with the same number` |

## Inner loop: unit behaviors

None. The label is chosen inside `newFeature` in `.fork/ci/bin/feature.mjs`, a CLI entry with no unit seam (it
drives git directly). Adding a seam for one word would be scope creep, so the outer loop alone pins the behavior.

## Invariants and edge cases still to place

None. (Spec edge case "spec worktree exists, only code fails on a rerun" is the A3 path: U161's setup creates the
spec worktree and blocks only the code path.)

## Out of scope

- Staged-lane spec-worktree failure as its own test: staged and upstream share the same spec step and label; A2 covers it.
- Rewording anything else in the partial message: FR-004 keeps it.

## Verification commands

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none in profile
- Mutation: none in profile
