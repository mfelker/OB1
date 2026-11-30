# Implementation Plan: the TDD loop ticks a verified characterization task

**Branch**: `fork/spec-014-tdd-run-ticks-baseline` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/014-tdd-run-ticks-baseline/spec.md`

## Summary

`/speckit-tdd-run` Phase 6 ticks a task only when its behaviors are `DONE` and says "never tick one whose
behavior is … `BASELINE`". A characterization behavior never becomes `DONE`, so its task stays open and `land`
refuses the feature (spec 012 T003). The fix amends the vendored spec-kit-tdd 2.0.1 command in place: Phase 1's
characterization step records the killed mutant in the cycle log, and Phase 6 ticks a task whose behaviors are
each `DONE` or `BASELINE` with that recorded mutant. A fork test pins the amended text in both physical copies
and the project skill's link to the rendered copy.

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-014-tdd-run-ticks-baseline` from fork `main`
**Contribution folder**: `.fork/ci` (test); the amended command is under `.specify/extensions/tdd/`
**Worktree**: none (spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-014-tdd-run-ticks-baseline`, fork feature done in place)

## Technical Context

**Language/Version**: Markdown agent instructions; Node (plain ESM `.mjs`) for the test

**Primary Dependencies**: none (node:fs, node:path)

**Storage**: N/A

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`); new file `.fork/ci/test/tdd-run-baseline.test.mjs`

**Target Platform**: local fork tooling (owner's machine, Fork CI)

**Project Type**: fork tooling

**Constraints**: the two physical copies differ only in front matter and `__SPECKIT_COMMAND_*__` placeholders (research R2); the amendment must be identical in both

**Scale/Scope**: two paragraphs in two copies of one command, one test file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Additive-only data**: no data or SQL touched
- [x] **II. Remote MCP only**: no MCP server touched
- [x] **III. Contribution contract**: N/A, fork-only tooling, no upstream contribution folder
- [x] **IV. Test-First**: the pinning test is written and run red against the unamended copies first, red recorded in `tdd/cycle-log.md`; `before_implement` TDD hook stays enabled. The change also strengthens IV's enforcement: the loop's checkboxes stay truthful for characterization work
- [x] **V. Lane separation**: fork lane; touches `.specify/`, `.fork/` and `specs/` only (fork roots in `principle-v.mjs`); no upstream-tracked files
- [x] **VI. Security, content & licensing**: no secrets, binaries or new deps; the vendored extension is MIT-licensed and the amendment is marked as a fork change (research R1)
- [x] **VII. Sync discipline**: branched from fork `main` at the reservation commit `2cc2822f`; no staged PR

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/014-tdd-run-ticks-baseline/
├── plan.md
├── research.md
├── quickstart.md
├── contracts/tick-rule.md
└── tasks.md             # /speckit-tasks
```

No `data-model.md`: no entities or state; the `BASELINE` state and cycle-log entry already exist (research R4).

### Source Code (repository root)

```text
.specify/extensions/tdd/
├── commands/speckit.tdd.run.md                                   # source command (placeholders)
└── .specify-dev/agent-commands/claude/speckit-tdd-run/SKILL.md   # rendered skill
.claude/skills/speckit-tdd-run/SKILL.md                           # symlink to the rendered skill (unchanged)
.fork/ci/test/tdd-run-baseline.test.mjs                           # new pinning test
```

**Structure Decision**: amend the vendored command in place, both physical copies, pinned by one fork test.

## Complexity Tracking

None.
