---
feature: 014-tdd-run-ticks-baseline
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 5
planned_at: 4fd424a7
updated_at: 28c18967 # last behavior state change (A3 BASELINE); audit Finding 4, T013
suite_baseline: green
---

# Test List: the TDD loop ticks a verified characterization task

Trace ids: `US1-AS<n>` = User Story 1, Acceptance Scenario n in `spec.md`; `FR-00n` = Functional Requirement.

## Outer loop: acceptance behaviors

The feature's real entry point is the command text the agent reads: each installed copy of `/speckit-tdd-run`
(`<SRC>` = `.specify/extensions/tdd/commands/speckit.tdd.run.md`, `<SKILL>` = the rendered
`.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-run/SKILL.md`, reached through
`.claude/skills/speckit-tdd-run/SKILL.md`). The tests read those files; there is no runtime to drive.

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| A1  | In both copies, Phase 6 holds exactly one `fork: baseline tick (spec 014)` block, identical in both, that ticks a task whose behaviors are each `DONE` or `BASELINE` with a recorded killed mutant, keeps `BASELINE`-without-mutant, `RED`, `GREEN`, `BLOCKED` and unmarked tasks open, and the unconditional "never tick … `BASELINE`" wording is gone | US1-AS1, US1-AS2, US1-AS3, US1-AS4, US1-AS5, FR-001, FR-002, FR-004, FR-005, FR-006 | example | DONE | `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open` |
| A2  | In both copies, Phase 1's characterization bullet sits in one `fork: baseline tick (spec 014)` block, identical in both, that requires recording the mutant, its failure output and the exact restore in the cycle log before setting `BASELINE` | FR-003, FR-004, FR-005, FR-006 | example | DONE | `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A2 both copies of /speckit-tdd-run make a characterization cycle record its killed mutant before setting BASELINE` |
| A3  | `.claude/skills/speckit-tdd-run/SKILL.md` resolves to `<SKILL>` | FR-004, FR-005 | characterization | BASELINE | `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A3 the project skill .claude/skills/speckit-tdd-run/SKILL.md resolves to the rendered copy` |

A3 runs last on purpose: it is the feature's own characterization behavior, so the amended Phase 6 rule (A1) is the
one that ticks its task (SC-001 dogfood, T007).

## Inner loop: unit behaviors

None. The change is agent-instruction prose in two files; there is no code component to unit-test.

## Invariants and edge cases still to place

None. (Edge case "rendered and source differ only in front matter and placeholders" is A1/A2's identity check.)

## Out of scope

- Ticking pre-014 `BASELINE` tasks retroactively (spec Edge Cases).
- The playbook, rubric, `/speckit-tdd-verify` and `land`: unchanged (research R4).
- Whether an agent actually obeys the prose: not testable by the suite; SC-001 is checked by dogfood (T007).

## Verification commands

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none in profile
- Mutation: none in profile
