# Implementation Plan: A refusal for a landed spec names routes that work

**Branch**: `fork/spec-016-landed-spec-refusal` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/016-landed-spec-refusal/spec.md`

## Summary

The feature guard keeps refusing what it refuses today. When the refused path belongs to a spec that fork `main`
records as landed, the message names two routes that work instead of a worktree that landing removed.

1. `decide()` takes one more input, the set of landed spec names, and uses it only to choose the wording of a refusal
   it has already made. It marks that refusal as landed (research R1, R3).
2. The guard CLI works out that set from the Status on fork `main`, for both the agent edit guard and the commit guard
   (R2).
3. The commit guard leaves out its `--no-verify` line when every refused path is marked as landed (R3).
4. `.fork/README.md` gets a section with the full steps of both routes; `.fork/ci/README.md` describes the new message
   (R5).

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-016-landed-spec-refusal` from fork `main`
**Contribution folder**: `.fork/ci`
**Worktree**: `/Users/mfelker/Projects/ob1/.worktrees/spec-016-landed-spec-refusal` (fork feature done in place)

## Technical Context

**Language/Version**: Node (plain ESM `.mjs`, no dependencies)

**Primary Dependencies**: none (node built-ins, git CLI)

**Storage**: none added; reads each spec's Status line from the local `main` branch

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`). Unit tests for the
decision in `feature-guard.test.mjs`, acceptance tests that spawn the real guard against git fixtures in
`feature-guard.acceptance.test.mjs`, README checks in `feature-docs.test.mjs`. Baseline on 2026-12-15: 526 tests, all
passing.

**Target Platform**: Claude Code hooks and the git `pre-commit` hook on the owner's machine; Fork CI

**Project Type**: fork tooling

**Constraints**: the set of refused writes does not change (FR-001, SC-003); today's message stays word for word for
specs that have not landed (FR-008); the decision module stays free of I/O; no message tells an agent to release a
checkout (FR-005, existing test U80)

**Scale/Scope**: one decision function, its two callers, one small shared helper, two READMEs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Additive-only data**: no data or SQL touched
- [x] **II. Remote MCP only**: no MCP server touched
- [x] **III. Contribution contract**: N/A (fork-only tooling under `.fork/`, no upstream contribution folder)
- [x] **IV. Test-First**: `node --test` via the fork adapter; tests in `.fork/ci/test/`; red-green-refactor with the red
  recorded in `tdd/cycle-log.md`; the first red is the issue #39 commit; the `before_implement` hook stays enabled; no
  credentials
- [x] **V. Lane separation**: fork lane from fork `main`; touches only `.fork/` and `specs/`
- [x] **VI. Security, content & licensing**: no secrets, binaries or new dependencies. The guard is not relaxed: the new
  lookup can change wording only
- [x] **VII. Sync discipline**: branched from fork `main` at the reservation commit `628e271b`; no staged PR

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/016-landed-spec-refusal/
├── plan.md
├── research.md
├── quickstart.md
├── contracts/guard-landed.md   # amendment to specs/010-parallel-sessions/contracts/guard.md
└── tasks.md                    # /speckit-tasks
```

No `data-model.md`: no new entity or stored state. The only new value, the set of landed spec names, is computed for
each call and described in the contract.

### Source Code (repository root)

```text
.fork/
├── README.md                                # new section under "Parallel sessions"
└── ci/
    ├── README.md                            # --hook and --staged rows
    ├── bin/
    │   ├── feature-guard.mjs                # hook(), stagedCheck(), the landed lookup
    │   └── feature.mjs                      # uses the shared Status reader
    ├── lib/
    │   ├── feature-guard.mjs                # decide(): wording for a landed spec
    │   └── feature-model.mjs                # statusOf(), moved here from bin/feature.mjs
    └── test/
        ├── feature-guard.test.mjs
        ├── feature-guard.acceptance.test.mjs
        ├── feature-model.test.mjs
        └── feature-docs.test.mjs
```

**Structure Decision**: fork tooling under `.fork/ci/`, in the existing guard modules and their test files.

## Complexity Tracking

| Item | Why accepted |
|------|--------------|
| `statusOf()` moves from `bin/feature.mjs` to `lib/feature-model.mjs` | The guard needs the same reader, and `bin/feature.mjs` runs its CLI on import. A second copy could disagree about what counts as landed. Behavior does not change; the existing suite covers the move. |
| Known limit: a session held through `SPECIFY_FEATURE_DIRECTORY` is refused in an unheld worktree too | That hold follows the session everywhere, by design (spec 010, FR-014). The README says to start a session without it. |
