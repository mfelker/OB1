# Implementation Plan: Retrieval benchmark (Danny Mitchell's synthetic suite plus a live-run harness)

**Branch**: `contrib/mfelker/retrieval-benchmark` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/015-retrieval-benchmark/spec.md`

## Summary

A new recipe, `recipes/retrieval-benchmark/`, ships Danny Mitchell's synthetic retrieval suite from upstream #529 unchanged, plus a stdlib Python harness that runs it live against an Open Brain with one command.

- **Frozen import first.** The ZIP (SHA-256 `ee89358d…094054`, re-downloaded and re-hashed 2026-12-03) goes in byte for byte as the first code commit, with Danny as co-author. Two follow-up commits extract `verify_mapping.py` verbatim from his README and rename his README to `BENCHMARK.md`. A pinned-hash test guards all of it (R1, R8). His 12 tests pass here on Python 3.15.2, and the default score equals `sample-report.json`.
- **Harness (`live_run.py`).** It automates his manual procedure:
  - Preflight, before any write: the MCP `tools/list` call, an OpenRouter key check and a REST count of 0 (R11).
  - Load: 19 `capture_thought` calls.
  - Map: a REST export, then his `verify_mapping.py` as a child process.
  - Search and decide: 10 `search` calls, then the fixed `ob1-consumer-v1` prompt through OpenRouter.
  - Score: write `observations.json` with real SHA-256 provenance, then score it with his `score.py`.
  - Separate `cleanup`, `wipe` (typed confirmation) and `scan` (no secrets) subcommands.
  - Never reads `judgments.json` and never deletes on a stop (R2–R6, R9).
- **No new dependencies.** It uses a hand-rolled JSON-RPC client over stateless Streamable HTTP, because both servers create a fresh transport per request (R3). REST goes through `urllib` with an explicit filter on every DELETE (R4).
- **Tests.** pytest with fakes for MCP, REST and OpenRouter. Fork CI already picks up `test_*.py` in the folder (R7).
- **Live v1.** The spare Cloud project (`text-embedding-3-small`, to reproduce Danny's 7/7, 7/7, 3/3) and a scratch spec 006 stack (Qwen3 through Ollama). The first live task checks REST auth and a filtered no-match DELETE on both (R4, deferred by the owner).

## Lane

**Lane**: upstream-bound feature
**Branch / Base**: `contrib/mfelker/retrieval-benchmark`, cut from `upstream/main` (`238df6ce`, unchanged at planning time). Lands as an upstream PR linked to #529 and on fork `main` through a fork PR, like spec 007.
**Contribution folder**: `recipes/retrieval-benchmark/`
**Worktree**: `/Users/mfelker/Projects/ob1/.worktrees/contrib-retrieval-benchmark` (exists, clean, at `238df6ce`). All source paths in this plan and in tasks.md are rooted here. Spec-kit commands run in the spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-015-retrieval-benchmark`.

## Technical Context

**Language/Version**: Python 3.10+ (CI runs 3.13; checked locally on 3.15.2)

**Primary Dependencies**: none beyond the standard library (`urllib`, `json`, `hashlib`, `subprocess`, `argparse`). pytest is used for tests only.

**Storage**: the existing `thoughts` table, read and deleted through Supabase REST; no schema change. Run artifacts are JSON files in a run directory.

**AI Gateway**: OpenRouter, for the consumer model only. The brains' own embeddings are unchanged: Cloud uses `openai/text-embedding-3-small` through OpenRouter, and self-hosted uses Qwen3 through Ollama.

**Testing**: pytest (`python -m pytest -q` at the folder root), which also runs Danny's `unittest` suite unchanged. Fakes stand in for every network call. No credentials are needed.

**Target Platform**: an operator's machine (local script). It talks to remote MCP servers (Supabase Edge Functions) and is an MCP **client**, not a server.

**Project Type**: recipe

**Constraints**: no secrets in files or artifacts; no binaries; MIT-licensed import kept with its LICENSE; frozen files byte-identical; never an unfiltered DELETE; scorer input ≤ 256 KiB (Danny's limit, comfortably met).

**Scale/Scope**: 19 rows, 10 questions, 10 consumer calls per run; two live v1 runs.

## Constitution Check

*Re-checked after Phase 1 design: still passing.*

- [x] **I. Additive-only data**: no schema change. Deletes are always filtered: by the 19 mapped IDs, or `id=not.is.null` behind typed confirmation. There are no SQL files.
- [x] **II. Remote MCP only**: the harness is a client of the existing remote MCP servers. It adds no MCP server, no stdio and no `claude_desktop_config.json`. Secrets come from the environment.
- [x] **III. Contribution contract**: one folder from `recipes/_template/`, with a new `README.md` (Prerequisites, numbered Steps, Expected Outcome, links to #529 and `BENCHMARK.md`) and a `metadata.json` validated against the schema.
- [x] **IV. Test-First**: pytest, with tests inside the folder. Red-green-refactor applies to every harness behavior, with the red recorded in `tdd/cycle-log.md`. Danny's tests are `BASELINE` rows, each ticked with a recorded killed mutant of a copy of `score.py`. The mandatory `before_implement` TDD hook stays enabled. No live credentials are used in tests.
- [x] **V. Lane separation**: the branch is cut from `upstream/main` and touches only `recipes/retrieval-benchmark/`. Specs, evidence and drafts stay in the spec worktree on the fork.
- [x] **VI. Security, content & licensing**: MIT import, compatible with FSL-1.1-MIT. Credentials are kept out of artifacts by allow-listed fields and the `scan` gate. No binaries.
- [x] **VII. Sync discipline**: `upstream/main` is unchanged since the reservation (`238df6ce`). The `contrib/` branch is recorded in `.fork/staged-prs.md` when it merges into fork `main`.

## Project Structure

### Documentation (this feature)

```text
specs/015-retrieval-benchmark/
├── spec.md
├── plan.md            # this file
├── research.md        # R1–R11
├── data-model.md      # run directory, artifacts, stop rules
├── quickstart.md      # V1–V12
├── contracts/
│   ├── cli.md             # live_run.py subcommands, flags, exit codes, env
│   └── external-calls.md  # MCP, REST, OpenRouter, child processes
├── tasks.md           # /speckit-tasks
├── tdd/               # test-list, cycle-log, verification
└── evidence/{cloud,selfhosted}/   # live run directories (after scan)
```

### Source Code (code worktree)

```text
recipes/retrieval-benchmark/
├── LICENSE                 # Danny, MIT (frozen)
├── BENCHMARK.md            # Danny's README, renamed (frozen)
├── README.md               # new recipe README
├── metadata.json
├── score.py                # frozen
├── test_score.py           # frozen; runs under pytest
├── sample-report.json      # frozen
├── verify_mapping.py       # extracted verbatim (frozen)
├── fixtures/               # frozen: corpus, questions, judgments, contract-observations
├── live_run.py             # CLI entry point (contracts/cli.md)
├── harness/                # harness modules (layout settled by the TDD loop)
├── conftest.py             # puts the folder on sys.path for tests/
├── tests/test_*.py         # harness tests + frozen-import test
└── results/v1-cloud/, results/v1-selfhosted/   # after the live runs (FR-026)
```

**Structure Decision**: a script recipe at `recipes/retrieval-benchmark/`. Danny's files stay at the paths his code expects (`score.py` and `verify_mapping.py` find `fixtures/` through `__file__`). New code lives in `live_run.py` and `harness/`, and new tests in `tests/`.

### Commit order on the code branch

1. `[recipes] Import Danny Mitchell's retrieval benchmark v1 (unchanged)`: the 9 ZIP files, with the ZIP SHA-256 in the message and the `Co-authored-by: Danny Mitchell <170748958+dannymitchelldev@users.noreply.github.com>` trailer (FR-001).
2. `[recipes] Extract verify_mapping.py from the benchmark README`: verbatim, credited (FR-022).
3. `[recipes] Rename the benchmark README to BENCHMARK.md`: a pure `git mv` (FR-019).
4. Then the TDD cycles for the harness, the recipe README and metadata, and finally the results.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Danny's `score.py` and `test_score.py` were not written test-first in this repo | They are an imported, MIT-licensed baseline whose bytes are fixed (FR-001, FR-002); Principle IV is met by `BASELINE` rows ticked by recorded killed mutants | Rewriting them test-first would change his code and break the frozen import the owner chose (option B) |
| The `wipe` subcommand can delete every row (`id=not.is.null`) | A disposable brain must start empty, and the owner chose a harness step over manual SQL (FR-023) | A manual delete in the dashboard has no typed confirmation and no filter |
| The live adapter check (V5) runs at the start of the live phase, not at plan time | Owner decision 2026-12-03: don't touch the spare Cloud project or a 006 stack during planning (R4) | Probing now would need the owner's spare project before the harness exists |
| Two live v1 runs need real credentials and are not repeatable in CI | They are the feature's purpose (Story 3) | Fakes alone cannot reproduce Danny's numbers; CI stays offline (FR-020), and the live runs are evidenced by committed run directories |
