# Implementation Plan: shell guard follows the snapshotted checkout and survives a removed cwd

**Branch**: `fork/spec-013-guard-cwd-fixes` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/013-guard-cwd-fixes/spec.md`

## Summary

Two fixes in the spec 010 shell guard (`.fork/ci/bin/feature-guard.mjs`), both from the T067 dogfood run:

1. `bashPost` uses the cwd after the command only to find the clone's snapshot store. It compares and restores the
   active feature of `snap.checkout`, and does nothing when that checkout no longer exists (research R1, R2).
2. `bashPre` and `bashPost` treat a cwd that is an absolute path that no longer exists as nothing to protect.
   The owner-only check still runs first. The command is allowed with an `additionalContext` warning, and no
   snapshot is written. Every other failure stays fail-closed (R3, R4).

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-013-guard-cwd-fixes` from fork `main`
**Contribution folder**: `.fork/ci`
**Worktree**: `/Users/mfelker/Projects/ob1/.worktrees/spec-013-guard-cwd-fixes` (fork feature done in place)

## Technical Context

**Language/Version**: Node (plain ESM `.mjs`, no dependencies)

**Primary Dependencies**: none (node:fs, node:path, git CLI)

**Storage**: the existing snapshot store in `<git-common-dir>/fork-feature/snapshots/` (unchanged format)

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`); acceptance tests
in `.fork/ci/test/feature-guard.acceptance.test.mjs`, which spawn the real guard with hook JSON on stdin and use
the git fixtures in `.fork/ci/test/helpers/git-fixture.mjs`

**Target Platform**: Claude Code hooks on the owner's machine; Fork CI

**Project Type**: fork tooling

**Constraints**: fail closed except for the one removed-cwd case (FR-006); no change to the snapshot format or to
any existing message

**Scale/Scope**: two functions (`bashPre`, `bashPost`) in one file, one test file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Additive-only data**: no data or SQL touched
- [x] **II. Remote MCP only**: no MCP server touched
- [x] **III. Contribution contract**: N/A (fork-only tooling under `.fork/`, no upstream contribution folder)
- [x] **IV. Test-First**: `node --test` via the fork adapter; tests in `.fork/ci/test/`; red-green-refactor with
  the red recorded in `tdd/cycle-log.md`; the first red test is the dogfood step 4 scenario; no credentials
- [x] **V. Lane separation**: fork lane on `fork/spec-013-…` from fork `main`; touches only `.fork/` and `specs/`
- [x] **VI. Security, content & licensing**: no secrets, binaries or new deps. The one relaxation of fail-closed
  is bounded to a cwd that does not exist, and owner-only commands are still refused there
- [x] **VII. Sync discipline**: branched from fork `main` at the reservation commit `4aca9b0c`; no staged PR

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/013-guard-cwd-fixes/
├── plan.md
├── research.md
├── quickstart.md
├── contracts/guard-cwd.md   # amendment to specs/010-parallel-sessions/contracts/guard.md
└── tasks.md                 # /speckit-tasks
```

No `data-model.md`: no new entities or state. The snapshot record already carries `checkout` (research R1).

### Source Code (repository root)

```text
.fork/ci/
├── bin/feature-guard.mjs                    # bashPre, bashPost
└── test/feature-guard.acceptance.test.mjs   # new tests next to U100-U104 and U218/U227
```

**Structure Decision**: fork tooling under `.fork/ci/`, the existing guard CLI and its acceptance tests.

## Complexity Tracking

| Item | Why accepted |
|------|--------------|
| Known limit: a command that removes the session's cwd *and* changes another held checkout's active feature is not checked | With the cwd gone, the post-hook cannot locate the clone's snapshot store. Covering it would mean locating the store some other way (for example from the guard's own path), which tests can't exercise without copying the guard into fixtures. The case needs a deliberate `rm` of the cwd plus a write, and the `--bash-pre` write check (spec 010 contract, rule 2) already refuses the write forms in a held checkout. |
