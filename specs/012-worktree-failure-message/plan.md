# Implementation Plan: `new` names the worktree that failed

**Branch**: `fork/spec-012-worktree-failure-message` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/012-worktree-failure-message/spec.md`

## Summary

`feature new` reports a partial failure (exit 3) when a worktree cannot be created after the reservation. The
message always says "code worktree failed", including when the spec worktree failed, and for a fork-lane
feature, which has no code worktree. The fix labels the failure with the step that was running: spec worktree
or code worktree. Nothing else in the message, exit code, or resume behavior changes.

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-012-worktree-failure-message` from fork `main`
**Contribution folder**: `.fork/ci`
**Worktree**: none (spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-012-worktree-failure-message`, fork feature done in place)

## Technical Context

**Language/Version**: Node (plain ESM `.mjs`, no dependencies)

**Primary Dependencies**: none (node:fs, node:path, git CLI)

**Storage**: N/A

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`); acceptance tests in `.fork/ci/test/feature-cli.acceptance.test.mjs` with the git fixtures in `.fork/ci/test/fixtures.mjs`

**Target Platform**: local fork tooling (owner's machine, Fork CI)

**Project Type**: fork tooling

**Constraints**: message wording only; FR-004 keeps the rest of the partial message byte-for-byte

**Scale/Scope**: one function (`newFeature` in `.fork/ci/bin/feature.mjs`), one test file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Additive-only data** — no data or SQL touched
- [x] **II. Remote MCP only** — no MCP server touched
- [x] **III. Contribution contract** — N/A: fork-only tooling under `.fork/`, no upstream contribution folder
- [x] **IV. Test-First** — `node --test` via the fork adapter; tests in `.fork/ci/test/`; fork lane = red-green-refactor with the red recorded in `tdd/cycle-log.md`; `before_implement` TDD hook stays enabled; no credentials
- [x] **V. Lane separation** — fork lane on `fork/spec-012-…` from fork `main`; touches only `.fork/` and `specs/` (fork-only paths); no upstream-tracked files
- [x] **VI. Security, content & licensing** — no secrets, binaries or new deps
- [x] **VII. Sync discipline** — branched from fork `main` at the reservation commit `a16a1e77`; no staged PR

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/012-worktree-failure-message/
├── plan.md
├── research.md
├── quickstart.md
├── contracts/new-partial-message.md
└── tasks.md             # /speckit-tasks
```

No `data-model.md`: the feature adds no entities or state (research.md R3).

### Source Code (repository root)

```text
.fork/ci/
├── bin/feature.mjs                          # newFeature(): label the failed step
└── test/feature-cli.acceptance.test.mjs     # new acceptance tests next to U161 / U254
```

**Structure Decision**: fork tooling under `.fork/ci/`, the existing `feature` CLI and its acceptance tests.

## Complexity Tracking

None.
