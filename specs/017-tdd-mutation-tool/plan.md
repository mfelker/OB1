# Implementation Plan: A mutation tool for the TDD audit

**Branch**: `fork/spec-017-tdd-mutation-tool` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/017-tdd-mutation-tool/spec.md`

## Summary

A new command, `node .fork/ci/bin/mutate.mjs`, reads the feature's mutant list, tests each mutant in a throwaway copy and
writes a run report. The audit, rubric, loop playbook and profile are then changed to use it.

1. The copy is a new, standalone git repository in a temporary run folder. It holds the files that git tracks or would
   track (research R1).
2. The real checkout's adapter runs the tests, unmodified. A generated `plan.md` in the run folder points it at the copy
   (R2).
3. Each mutant is applied, confirmed, syntax-checked and tested, then the copy is reset and confirmed clean (R3, R4).
4. Verdicts come from the adapter's exit code and counts. Anything unclear is *could not run* (R5).
5. Survivors are rerun on the full suite (R6).
6. On a timeout or an interrupt, the tool stops the whole process tree, not only the adapter's process group (R7).

## Lane

**Lane**: fork feature
**Branch / Base**: `fork/spec-017-tdd-mutation-tool` from fork `main`
**Contribution folder**: `.fork/ci`
**Worktree**: none (spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-017-tdd-mutation-tool`, fork feature done in place)

## Technical Context

**Language/Version**: Node 26 or later (plain ESM `.mjs`), the same minimum as the adapter

**Primary Dependencies**: none (Node built-ins, the git CLI, `ps`). Syntax checks use `python3`, `bash` and `deno` when
they are installed

**Storage**: two JSON files in the feature's `tdd/` folder: the mutant list and the run report

**AI Gateway**: none

**Testing**: `node --test` through the fork adapter (`node .fork/ci/bin/tdd.mjs single|file|suite`). Unit tests for the
list rules, verdicts and score; acceptance tests that spawn the real tool on small fixture repositories; wording tests
for the audit documents. Baseline on 2026-12-15: 550 tests, all passing, about 39 s

**Target Platform**: the owner's Mac and Linux (Fork CI runs the tool's own tests there)

**Project Type**: fork tooling

**Constraints**: the real worktree never changes, apart from the run report (FR-002); the adapter's commands, results
and exit codes don't change (FR-011); no third-party package (FR-029); an unclear result is never killed or survived
(FR-018)

**Scale/Scope**: about 40 mutants per audit. Measured on this repository: 1,721 files, about 3 s to make the copy. A
survivor adds one full-suite run (about 39 s for `.fork/ci`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Additive-only data**: no data or SQL touched; mutants that need a database are refused
- [x] **II. Remote MCP only**: no MCP server touched
- [x] **III. Contribution contract**: N/A (fork-only tooling, no upstream contribution folder)
- [x] **IV. Test-First**: `node --test` via the fork adapter; tests in `.fork/ci/test/`; red-green-refactor with the red
  in `tdd/cycle-log.md`; the `before_implement` hook stays enabled; no credentials (the adapter blanks them)
- [x] **V. Lane separation**: fork lane from fork `main`; touches only `.fork/`, `.specify/` and `specs/`, plus the skill
  that `.claude/skills/speckit-tdd-verify/SKILL.md` links to inside `.specify/`
- [x] **VI. Security, content & licensing**: git-ignored files, such as `.env`, are never copied; no binaries or new
  dependencies
- [x] **VII. Sync discipline**: branched from fork `main` at the reservation commit `78707bc4`; no staged PR

Post-design re-check: all pass. Amending the vendored audit command is recorded in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/017-tdd-mutation-tool/
├── plan.md
├── research.md
├── data-model.md               # mutant list, run report, verdict rules
├── quickstart.md
├── contracts/
│   ├── mutate-cli.md           # the command, its output and exit codes
│   └── audit-documents.md      # what the profile, rubric, playbook, skill and READMEs must say
└── tasks.md                    # /speckit-tasks
```

### Source Code (repository root)

```text
.fork/
├── README.md                                   # TDD workflow: the tool, and the amended command
└── ci/
    ├── README.md                               # how to write a list, run it and read the verdicts
    ├── bin/
    │   └── mutate.mjs                          # new: the command
    ├── lib/
    │   ├── mutate-list.mjs                     # new: read and check the mutant list
    │   ├── mutate-copy.mjs                     # new: make, change, reset and remove the copy
    │   ├── mutate-run.mjs                      # new: run the adapter, time limit, stop the process tree
    │   ├── mutate-verdict.mjs                  # new: verdicts, score, overall result (no I/O)
    │   └── self-test-needed.mjs                # also triggered by the TDD profile
    └── test/
        ├── mutate-list.test.mjs                # new
        ├── mutate-copy.test.mjs                # new
        ├── mutate-run.test.mjs                 # new
        ├── mutate-verdict.test.mjs             # new
        ├── mutate-cli.acceptance.test.mjs      # new
        ├── mutate-docs.test.mjs                # new
        ├── tdd-overrides.test.mjs              # the two new fork sections added to REVIEWED
        └── self-test-needed.test.mjs
.specify/
├── memory/tdd-profile.md                       # mutation: the command
├── templates/overrides/tdd-test-quality-rubric.md
├── templates/overrides/tdd-loop-playbook.md
└── extensions/tdd/
    ├── commands/speckit.tdd.verify.md          # fork blocks
    └── .specify-dev/agent-commands/claude/speckit-tdd-verify/SKILL.md   # the same blocks
```

**Structure Decision**: fork tooling under `.fork/ci/`, beside the adapter it calls. `tdd.mjs` and the modules it uses
aren't edited.

## Order of work

1. **Story 1**: the list, the copy, the runner and the verdicts, ending with the command. This is useful on its own.
2. **Story 2**: the profile, rubric, skill and READMEs.
3. **Story 3**: replay and loop use: `--only`, the playbook section and the re-audit rule.
4. **Proof on a real feature**: this feature's own audit uses the tool (quickstart scenario 5).

## Complexity Tracking

| Item | Why accepted | Simpler alternative rejected because |
|------|--------------|--------------------------------------|
| Fork blocks inside the vendored `speckit.tdd.verify` command | The audit's own rules forbid writing the list and report, and commands can't be overridden the way templates can. Spec 014 set the precedent: marked blocks, pinned by a test | A rubric section alone would contradict the command's hard rules (R8) |
| The tool reads `result.json` from the adapter's temporary folder | It holds the only copy of a failing suite test's output, and the adapter may not change (FR-011). It decides a verdict in one case only: a failed suite whose counts were cut off (U87, U101) | Doing without it would leave a suite-only kill with no visible failure (FR-019) |
