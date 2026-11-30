# Implementation Plan: Safe parallel sessions (one feature per worktree)

**Branch**: `fork/spec-010-parallel-sessions` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-parallel-sessions/spec.md` (19 clarifications, grilled 2026-11-27/28)

## Summary

Make parallel spec-kit sessions safe with one Node CLI and two guard rules, all in fork-only paths:

- **`feature.mjs`** (in `.fork/ci/bin/`) gets eight subcommands:
  - `new`: reserve, worktrees, start line;
  - `release`;
  - `land`: one phase for the fork lane, two for PR lanes;
  - `abandon`;
  - `check-status`: format and facts;
  - `backfill-status`;
  - `where`;
  - `list`.
- **A feature guard rule** (pure decision functions in `.fork/ci/lib/`) runs through one CLI in four modes:
  - an agent file hook;
  - an agent shell pre-hook;
  - an agent shell post-hook;
  - a commit hook, chained after the Principle V commit guard.
- **Docs and configuration:**
  - the constitution goes to v1.4.0 with a new parallel-sessions rule;
  - the plan and tasks templates are updated;
  - the runbook gains start-up, release, land, abandon and fallback recipes;
  - the fork-owned `speckit-specify` skill honours a reserved folder;
  - a new always-on Status check step joins fork-ci's `self-test` job.

The approach reuses spec 005's design. Pure rule functions are unit-tested with in-memory inputs. Thin I/O helpers are tested against throwaway git repositories made with the existing `test/helpers/git-fixture.mjs`. Acceptance tests drive the real CLI entry points with hook-shaped JSON on stdin.

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-010-parallel-sessions` from fork `main` (`89bfd059`); spec number reserved on `main` by `5c9906d3`
**Contribution folder**: `.fork/ci`
**Worktree**: none (fork feature done in place in its own spec worktree, `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions`; the TDD adapter's repo root is that checkout)

## Technical Context

**Language/Version**: Node 26, plain ES modules (`.mjs`), like the rest of `.fork/ci/`. No TypeScript, no build step.

**Primary Dependencies**: none new. Uses only Node built-ins (`node:child_process`, `node:fs`, `node:path`, `node:util` `parseArgs`, `node:test`) and the `git` CLI (2.40+ for `merge-tree --write-tree`; the owner's machine and GitHub's `ubuntu-latest` both have it). `gh` is **not** required; fork PR merge state is read from git (research R9).

**Storage**: files only:

- the reservation record (`specs/NNN-<name>/reservation.json`, committed);
- the per-checkout active feature (`.specify/feature.json`, gitignored);
- the clone-wide lock and the commit-pass grant, under `git rev-parse --git-common-dir`;
- shell-hook snapshots, under the same directory.

See [data-model.md](data-model.md).

**AI Gateway**: none

**Testing**: `node --test .fork/ci/test/` (constitution Testing Standards, plain Node scripts). Git fixtures from `test/helpers/git-fixture.mjs`; a bare repository plays `origin`, and local refs stand in for `upstream/main` and `pull/<N>/head`, so no test touches the network.

**Target Platform**: the owner's macOS clone, with Claude Code hooks from `.claude/settings.json` and git hooks from `core.hooksPath .fork/githooks`, plus fork-ci on GitHub `ubuntu-latest` for `check-status`.

**Project Type**: fork tooling (`.fork/ci/`), not an upstream category

**Constraints**:

- Fork-only paths only (Principle V).
- No secrets.
- The guard fails closed (FR-015).
- No tool ever moves `main` from outside the fork-`main` checkout (VP-007), pushes, stashes or rebases.
- The guard must not slow every agent write noticeably. Target: under 300 ms per hook call, the same order as the Principle V hook. Verified in quickstart §6, not a spec criterion.

**Scale/Scope**: one owner, one clone, a handful of worktrees and about 10–50 specs.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design (below).*

- [x] **I. Additive-only data**: no database work.
- [x] **II. Remote MCP only**: no MCP server.
- [x] **III. Contribution contract**: N/A. This is fork tooling, not an upstream contribution folder; like specs 001, 003 and 005 it has no `metadata.json`. The docs gates still apply (markdownlint on changed Markdown, docs-drift tests).
- [x] **IV. Test-First**:
  - **Runner**: `node --test`.
  - **Location**: tests in `.fork/ci/test/`, inside the contribution folder.
  - **Lane rule**: red-green-refactor, with each red recorded in `tdd/cycle-log.md`.
  - **Hook**: the mandatory `before_implement` hook stays enabled.
  - **Credentials**: none needed.
  - **Not unit-testable**: three edits can't be unit-tested: `.claude/settings.json` hook registration, the `fork-ci.yml` step, and the speckit-specify skill text. They are covered by docs or wiring tests that read the files, the way spec 005 covered `settings.json`.
- [x] **V. Lane separation**: only fork-only paths change:
  - `.fork/ci/**`, `.fork/githooks/pre-commit`, `.fork/README.md`;
  - `.specify/memory/constitution.md`, `.specify/templates/plan-template.md`, `.specify/templates/tasks-template.md`;
  - `.claude/settings.json`, `.claude/skills/speckit-specify/SKILL.md`;
  - `.github/workflows/fork-ci.yml` (fork-owned, `fork-*` naming class).

  No upstream-tracked file is modified.
- [x] **VI. Security, content & licensing**: no secrets, binaries or dependencies.
- [x] **VII. Sync discipline**: no `upstream/main` content is involved. The tool itself enforces the "sync before a new `contrib/` branch" rule (FR-005).

No violations. Complexity Tracking lists two deliberate exceptions: the order of the hook registration, and how 010 itself lands.

**Post-design re-check (after Phase 1)**: still passes.

- Every file in Project Structure is in a fork-only path (V).
- The contracts add no upstream-visible behavior.
- The tests are fixture-based and need no credentials (IV).
- `fork-ci.yml` gains one step that adds no new action or download (VI).
- The constitution amendment is MINOR (a rule replaced and a section added) and follows Governance: version 1.3.0 → 1.4.0, the Sync Impact Report, and propagation to `plan-template.md` and `tasks-template.md`.
- One design point needs the owner's machine: research R2 (whether `!` commands reach the agent hooks). The design is safe either way, and quickstart §6 records the result.

## Project Structure

### Documentation (this feature)

```text
specs/010-parallel-sessions/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── feature-cli.md   # feature.mjs subcommands, exit codes, outputs
│   ├── guard.md         # the four guard modes, hook JSON in/out, decision table
│   └── status.md        # Status values, check-status rules, backfill
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (paths relative to this spec worktree)

```text
.fork/ci/
├── bin/
│   ├── feature.mjs              # NEW: CLI for new | release | land | abandon | check-status | backfill-status | where | list
│   └── feature-guard.mjs        # NEW: guard CLI for --hook | --bash-pre | --bash-post | --staged
├── lib/
│   ├── feature-model.mjs        # NEW, pure: names, numbering, lanes, branch/folder derivation, Status parse/format
│   ├── feature-guard.mjs        # NEW, pure: the guard decision table (holder, target → allow/deny + reason)
│   ├── feature-shell.mjs        # NEW, pure: shell command classification (owner-only command, writes the active feature)
│   ├── feature-status.mjs       # NEW, pure: check-status rules over (specs, merge subjects); backfill planning
│   ├── feature-land.mjs         # NEW, pure: landing preconditions and phase selection over a state snapshot
│   ├── feature-git.mjs          # NEW, I/O: worktree list, lock, path-limited commit, merge, ff, ahead/behind, merge subjects
│   └── feature-state.mjs        # NEW, I/O: active feature (env, then feature.json), reservation records, grants, snapshots
├── test/
│   ├── feature-model.test.mjs
│   ├── feature-guard.test.mjs
│   ├── feature-shell.test.mjs
│   ├── feature-status.test.mjs
│   ├── feature-land.test.mjs
│   ├── feature-git.test.mjs              # git fixtures
│   ├── feature-cli.acceptance.test.mjs   # new/release/land/abandon end to end on fixtures
│   ├── feature-guard.acceptance.test.mjs # hook JSON through the real CLI
│   └── feature-docs.test.mjs             # constitution, runbook, templates, settings, workflow, skill wiring
└── README.md                    # gains the feature.mjs / feature-guard.mjs section

.fork/githooks/pre-commit        # runs principle-v-guard --staged, then feature-guard --staged
.fork/README.md                  # Parallel sessions section; "Where spec-kit runs" rewritten; old procedure kept for 006/007/009
.claude/settings.json            # adds the Bash PreToolUse and PostToolUse hooks; the file hook gains feature-guard
.claude/skills/speckit-specify/SKILL.md   # step 3 honours a reserved, still-empty active feature folder
.specify/memory/constitution.md  # v1.4.0, parallel-sessions rule
.specify/templates/plan-template.md, tasks-template.md   # Worktree wording without "spec-kit runs from fork main"
.github/workflows/fork-ci.yml    # self-test job: always-on "Spec Status check" step
```

**Structure Decision**: fork tooling inside `.fork/ci/`, laid out like spec 005: pure `lib/` modules, thin `bin/` CLIs, and `node:test` suites in `test/`. Two CLIs, not one: `feature.mjs` holds the owner and agent commands, and `feature-guard.mjs` holds the hook entry points. Each hook entry point reads JSON from stdin and must print only a hook decision, so keeping them apart keeps that contract simple.

## Complexity Tracking

| Exception | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Hook registration in `.claude/settings.json` is the **last** implementation task. | The guard fails closed (FR-015), and registering it makes it live for the session implementing it. A half-built guard would refuse that session's own writes. | Registering it early: every guard bug then blocks the implementation itself. |
| 010 is landed by its own tools run from this worktree (`node <worktree>/.fork/ci/bin/feature.mjs land 010-parallel-sessions`), and the 001–009 Status backfill commit goes on `main` just before that landing (FR-029, FR-032). | The tools and the Status check reach `main` only when 010 lands. The backfill has to be on `main` first so the first fork-ci run with the check is green. | Landing by hand: loses the dogfood run SC-005 asks for. Backfilling after landing: the first push with the check goes red. |
