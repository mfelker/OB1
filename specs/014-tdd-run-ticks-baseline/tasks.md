---

description: "Tasks for spec 014: the TDD loop ticks a verified characterization task"
---

# Tasks: the TDD loop ticks a verified characterization task

**Input**: Design documents from `/specs/014-tdd-run-ticks-baseline/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/tick-rule.md, quickstart.md

**Tests**: MANDATORY (constitution Principle IV). Fork lane: write each test first and confirm it FAILS for the right reason; the red is recorded in `tdd/cycle-log.md`.

**TDD loop**: the `after_tasks` hook (`tdd.plan`) adds `[U#]`/`[A#]` markers and writes `tdd/test-list.md`. **Never tick a marked task by hand**; unmarked tasks are ticked when done.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-014-tdd-run-ticks-baseline` (spec worktree; fork feature done in place)
- `<SRC>` = `<ROOT>/.specify/extensions/tdd/commands/speckit.tdd.run.md` (source command)
- `<SKILL>` = `<ROOT>/.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-run/SKILL.md` (rendered skill)

## Phase 1: Setup

No setup: the command copies, the project-skill symlink and the fork test runner exist.

## Phase 2: Foundational

None.

## Phase 3: User Story 1 - A verified characterization task is ticked by the loop (Priority: P1) 🎯 MVP

**Goal**: the loop ticks a task whose behaviors are `DONE` or `BASELINE` with a recorded killed mutant, in every installed copy (FR-001..FR-006, contracts/tick-rule.md).

**Independent Test**: `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-run-baseline.test.mjs` passes; it fails if either copy loses or changes the amended text.

### Tests for User Story 1 (mandatory; write first, confirm red; the symlink test T001 is a characterization that passes at once and runs after T004/T005, so the amended loop ticks it)

- [X] T001 [US1] [A3] Characterization test: `.claude/skills/speckit-tdd-run/SKILL.md` resolves to `<SKILL>`, in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs (verify with a deliberate mutant: repoint the link in a temp copy or swap the expected target, record it in the cycle log)
- [X] T002 [US1] [A1] Test: in both `<SRC>` and `<SKILL>`, Phase 6 holds exactly one `<!-- fork: baseline tick (spec 014) -->` block that ticks a task whose behaviors are `DONE` or `BASELINE` with a recorded killed mutant, keeps `RED`/`GREEN`/`BLOCKED`/unmarked/`BASELINE`-without-mutant open, and the old "never tick … `BASELINE`" sentence is gone; the block text is identical in both copies, in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs
- [X] T003 [US1] [A2] Test: in both copies, Phase 1's characterization bullet sits in a fork block that tells the agent to record the mutant, its failure output and the exact restore in the cycle log; identical in both copies, in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs

### Implementation for User Story 1

- [X] T004 [US1] [A1] Amend Phase 6's tick rule per contracts/tick-rule.md, identically, in `<SRC>` and `<SKILL>`
- [X] T005 [US1] [A2] Amend Phase 1's characterization bullet per contracts/tick-rule.md, identically, in `<SRC>` and `<SKILL>`

**Checkpoint**: T001–T003 green; `tdd-overrides`, `tdd-docs` tests still green.

- [X] T008 [US1] Outer loop green: A1–A3 pass in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs — 3/3, 2026-11-30

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T006 Run the quickstart per <ROOT>/specs/014-tdd-run-ticks-baseline/quickstart.md (pin file + full suite) and record the result here — pin file 3/3; 2 fork blocks in each copy; the unconditional BASELINE ban is gone; suite tests=518 pass=518 fail=0 (sql-unverified, advisory), 515 + 3 new
- [X] T007 Dogfood SC-001: confirm T001 (characterization) was ticked by the amended loop with no manual edit, and note it in <ROOT>/specs/014-tdd-run-ticks-baseline/tdd/cycle-log.md — confirmed, cycle 3 note (28c18967)
- [X] T009 Update the vendored-content comment in <ROOT>/.specify/extensions/.markdownlint-cli2.jsonc (it said "never edited") to allow delimited, test-pinned fork blocks, and record the policy change in research.md R1 — found during cycle 1

## Dependencies & Execution Order

- T002, T003 (red) → T004, T005 (green) → T001 (characterization, green at once, run last on purpose so the amended rule is the one that ticks it) → T008 → T006, T007.
- All tests share one file and both edits share two files, so no [P] parallelism.

## Implementation Strategy

Single story = the MVP. One red per behavior, then the two paragraph amendments in both copies.

## Phase 5: TDD remediation

From `tdd/verification.md` (audit at `3dc21f88`, verdict FAIL). **The feature is not done until T010 and T011 are cleared**: both are surviving mutants inside `DONE` behavior A1. Each is a test-strengthening cycle: write the stronger assertion, confirm it is red against the recorded mutant, restore, confirm green, and record it in `tdd/cycle-log.md`.

- [X] T010 [US1] [A1] Finding 1 (HIGH): pin the stay-open polarity in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:43-45 (assert the prohibition sentence "Never tick a task with no behavior marker, never tick one whose behavior is `RED`, `GREEN`, or `BLOCKED`, or `BASELINE` without a recorded killed mutant", or compare the block to fixed expected text). Done when mutant M3 (`Never tick … never tick one` → `Always tick … always tick one` in both copies) makes `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open"` fail, and it passes after restore — M3 killed (cycle 4)
- [X] T011 [US1] [A1] Finding 2 (HIGH): assert US1-AS4's several-behaviors rule ("A task that names several behaviors is ticked only when all of them qualify") in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:37-52. Done when mutant M2 (`all of them qualify` → `any of them qualify` in both copies) makes the same A1 single command fail, and it passes after restore — M2 killed (cycle 4)
- [X] T012 [US1] [A2] Finding 3 (MED): pin "Verify it with a deliberate mutant, and record" in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:58-62. Done when mutant M7 (`Verify it with a deliberate mutant, and record` → `Skip the deliberate mutant; just record` in both copies) makes `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A2 both copies of /speckit-tdd-run make a characterization cycle record its killed mutant before setting BASELINE"` fail, and it passes after restore — M7 killed (cycle 5)
- [X] T013 Finding 4 (LOW): set `updated_at` in <ROOT>/specs/014-tdd-run-ticks-baseline/tdd/test-list.md:7 to the commit that last changed a behavior's state. Done when `git log -1 --format=%h -- specs/014-tdd-run-ticks-baseline/tdd/test-list.md` is at or after the recorded SHA — updated_at 28c18967

## Phase 6: TDD remediation (round 2)

From `tdd/verification.md` (audit at `b56d29fc`, verdict FAIL). **The feature is not done until T014 is cleared**: mutant M8 survives inside `DONE` behavior A1 and switches the tick off entirely. T015 is the recommended way to clear T014 and Finding 2 together. Each is a test-strengthening cycle: write the stronger assertion, confirm it is red against the recorded mutant, restore, confirm green, and record it in `tdd/cycle-log.md`.

- [X] T014 [US1] [A1] Finding 1 (HIGH): pin the tick action in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:42 (assert ``Mark `[X]` every open task whose text references this behavior id, once each behavior it names is `DONE`, or `BASELINE` with a recorded killed mutant`` on the flattened block, or adopt T015's fixed-text comparison). Done when mutant M8 (``- Mark `[X]` every open task whose text`` → `- Leave open every task whose text` in both copies) makes `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open"` fail, and it passes after restore — M8 killed by the fixed-text check (cycle 6)
- [X] T015 [US1] [A1] Finding 2 (MED): compare each fork block to fixed expected text (from contracts/tick-rule.md) in <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:41-49 and :62-67, e.g. `assert.equal(flat(source), EXPECTED_PHASE6)`. Done when mutant M10 (append "A `BASELINE` task may also be ticked without a mutant." after "only when all of them qualify." in both copies) makes the A1 single command above fail, and it passes after restore; then `node .fork/ci/bin/tdd.mjs suite` → 518/518 — M10 (and M8, M9, M11, M12) killed, suite 518/518 (cycle 6)

## Phase 7: TDD remediation (round 3, quick)

From `tdd/verification.md` (quick audit on `b56d29fc` + working tree, verdict PASS_WITH_GAPS). Both findings are LOW and non-blocking; the owner may close them or defer them.

- [X] T016 Finding 1 (LOW): reword the provenance comment at <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:37 and the messages at :72 and :91 so they do not claim the literal text comes from contracts/tick-rule.md (e.g. "the approved text of the fork block"), or quote the literal blocks in <ROOT>/specs/014-tdd-run-ticks-baseline/contracts/tick-rule.md. Done when `grep -n "as contracts/tick-rule.md" .fork/ci/test/tdd-run-baseline.test.mjs` finds nothing (or the contract holds the literal text) and `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-run-baseline.test.mjs` passes 3/3 — closed by owner 2026-11-30 without change (LOW, waived; audit round cap)
- [X] T017 Finding 2 (LOW): make the whole-block checks at <ROOT>/.fork/ci/test/tdd-run-baseline.test.mjs:72 and :91 report the changed clause (compare clause arrays with `assert.deepEqual` instead of joined strings). Done when the M8 mutant from cycle 6 fails the A1 single command with a diff naming the "Mark `[X]`" clause, and it passes after restore — closed by owner 2026-11-30 without change (LOW, waived; audit round cap)
