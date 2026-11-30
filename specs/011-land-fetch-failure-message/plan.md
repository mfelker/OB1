# Implementation Plan: Land reports a failed origin fetch

**Branch**: `fork/spec-011-land-fetch-failure-message` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-land-fetch-failure-message/spec.md`

## Summary

`remoteState` in `.fork/ci/bin/feature.mjs` catches a failed `git fetch origin` and returns `{ prMerged: false, ahead: 0, fastForward: true }`, so `selectPhase` in `.fork/ci/lib/feature-land.mjs` cannot tell "unreachable" from "PR not merged" and prints "merge the fork PR, then run land again". The fix carries the failure into the landing state as `fetchError` (git's trimmed stderr) and gives `selectPhase` one new stop, checked right after the phase-1 rule: `cannot fetch origin: <error>; fix access to origin, then run land again`.

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-011-land-fetch-failure-message` from fork `main`
**Contribution folder**: `.fork/ci/`
**Worktree**: none (the feature's spec worktree) — fork feature done in place

## Technical Context

**Language/Version**: Node ESM (`.mjs`), no dependencies

**Primary Dependencies**: none (node:test, node:assert, git CLI)

**Storage**: N/A

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`)

**Target Platform**: owner's terminal (fork tooling)

**Project Type**: fork tooling

**Constraints**: No secrets in files; no binaries >1 MB; FSL-1.1-MIT-compatible deps; remote MCP only; `selectPhase` stays pure; stop exit code stays `0` like the other stops

**Scale/Scope**: one function, one helper, two tests

## Constitution Check

- [x] **I. Additive-only data** — no SQL
- [x] **II. Remote MCP only** — no MCP code
- [x] **III. Contribution contract** — fork-only tooling; no contribution folder
- [x] **IV. Test-First** — fork lane: red-green-refactor, red recorded in `tdd/cycle-log.md`; tests in `.fork/ci/test/`; `before_implement` TDD hook stays enabled; no credentials
- [x] **V. Lane separation** — only fork-only paths (`.fork/`, `specs/`)
- [x] **VI. Security, content & licensing** — nothing added
- [x] **VII. Sync discipline** — fork feature; no ledger row

## Project Structure

### Documentation (this feature)

```text
specs/011-land-fetch-failure-message/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/land-fetch-failure.md
├── tdd/test-list.md
└── tasks.md
```

### Source Code (repository root)

```text
.fork/ci/
├── lib/feature-land.mjs                    # selectPhase: new fetchError stop
├── bin/feature.mjs                         # remoteState: return { fetchError } on fetch failure
└── test/
    ├── feature-land.test.mjs               # new U262 (pure)
    └── feature-cli.acceptance.test.mjs     # U245 assertion corrected
```

**Structure Decision**: amend the existing `land` code in `.fork/ci/`; no new files.

## Complexity Tracking

No violations.
