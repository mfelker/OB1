# Quickstart: validating spec 015

Commands run in the code worktree's recipe folder, `/Users/mfelker/Projects/ob1/.worktrees/contrib-retrieval-benchmark/recipes/retrieval-benchmark`, unless a step says otherwise. Interfaces: [contracts/cli.md](contracts/cli.md), [contracts/external-calls.md](contracts/external-calls.md). Files: [data-model.md](data-model.md).

| # | Validates | Do | Expect |
|---|-----------|----|--------|
| V1 | Story 1, SC-001 | `python3 -B score.py > "$(mktemp -d)/r.json"` and compare with `sample-report.json` as parsed JSON | equal |
| V2 | Story 1, FR-020 | `python3 -m pytest -q` (venv with only pytest) | Danny's 12 tests plus every harness test pass, with no network (run it once with networking off) |
| V3 | FR-001 | `git show --stat <import commit>`, then compare each file with the unpacked ZIP (`cmp`) | 9 files, byte-identical; message has the ZIP SHA-256 and Danny's `Co-authored-by` trailer |
| V4 | FR-002 | change one byte of `score.py` locally, run pytest, then restore it | the frozen-import test fails, then passes again |
| V5 | R4 (deferred spike) | against the spare Cloud project and a scratch 006 stack: run a count, then a DELETE with `id=eq.00000000-0000-0000-0000-000000000000` | count read accepted; DELETE 2xx with nothing removed; key style recorded; OpenRouter `GET /api/v1/key` returns 200 (R11) |
| V6 | Story 2, SC-004 | Cloud: `wipe` (owner confirms the contents first), then `run --target cloud …`, then `scan` | one command from empty to `report.json`; scan clean |
| V7 | Story 3, SC-002 | read `report.json` from V6 | recall@5 7/7, recall@10 7/7, abstentions 3/3; decisions compared with Danny's 10/10 |
| V8 | FR-013 | `cleanup --run-dir <V6 dir>` | 19 deleted; count 0 |
| V9 | Story 3, SC-003, FR-016 | scratch 006 stack with Qwen3 through Ollama: `run --target selfhosted …`, then `scan`, then `cleanup` | 19/19 map; scorer accepts; `run.json` has the embedding model and dimensions |
| V10 | FR-017, FR-026 | copy both run directories to `evidence/` (fork) and `results/v1-*` (recipe); re-hash `capture.json` and `verified-map.json` | digests equal those in `observations.json`; the two copies are byte-identical (`diff -r`) |
| V11 | FR-018 | the draft #529 reply is saved under `specs/015-retrieval-benchmark/` | not posted; owner approval pending |
| V12 | Principle V, Gate 5 | `git diff --stat upstream/main...HEAD` in the code worktree | only `recipes/retrieval-benchmark/` |

A stop during V6 or V9 leaves the rows in place by design (FR-024). Run `wipe` and start again in a new run directory.
