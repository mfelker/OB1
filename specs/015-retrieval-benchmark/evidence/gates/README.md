# Gates (T046–T050, T052), 2026-12-04

Code branch `contrib/mfelker/retrieval-benchmark` at `d1aa57fb`, cut from `upstream/main` `238df6ce`.

| Gate | Command | Result |
|------|---------|--------|
| T046 metadata | `jsonschema.validate(metadata.json, .github/metadata.schema.json)` | valid |
| T047 markdownlint | `npx markdownlint-cli2 --config .github/.markdownlint.jsonc "recipes/retrieval-benchmark/**/*.md"` | 0 issues in 5 files. Danny's `BENCHMARK.md` passes unchanged, so no ignore is needed |
| T048 README | sections, steps, credit, links | Prerequisites, 6 numbered steps, Expected Outcome, Results table, Credit (Danny Mitchell, MIT, #529 link). Relative links `LICENSE`, `BENCHMARK.md` and `../../docs/01-getting-started.md` all resolve |
| T049 secrets | `live_run.py scan` on `results/v1-cloud` and `results/v1-selfhosted` | clean |
| T049 key shapes | grep for `sb_secret_`, `sk-or-` and JWT triples | only the scanner's own patterns (`harness/ops.py`) and test fakes (`sk-or-test-0001`, a JWT-shaped string signed `signature-placeholder`) |
| T049 binaries, fork-only files, profanity | `find` / `grep` | none |
| T049 OB1 gate, run locally | the "Run review checks" step of `ob1-gate-v2.yml`, with the base schema from `238df6ce`, `CHANGED_FILES=$(git diff --name-only upstream/main...HEAD)` and the upstream title `[recipes] Retrieval benchmark: Danny Mitchell's synthetic suite plus a live-run harness` | `failed=false`, 15 of 15 checks pass, including "No credentials", "Scope check" and "Internal links" |
| T050 fork CI preview | `node .fork/ci/bin/run-folder.mjs --path recipes/retrieval-benchmark --mode strict --origin fork` | pass: python runtime, 163 passed |
| T052 scope | `git diff --stat upstream/main...HEAD` | 60 files, all under `recipes/retrieval-benchmark/`; no `specs/`, `.specify/` or `.fork/` |
| Re-run after remediation (`05251041`) | fork CI preview and scope | pass, 168 tests; still only `recipes/retrieval-benchmark/` |
| Re-run after T070 (`496e8a1f`) | fork CI preview, OB1 gate review checks, scope | pass: 219 tests; 15 of 15 gate checks; only `recipes/retrieval-benchmark/` |

Open for the owner before the upstream PR: the Cloud project ref appears in `results/v1-cloud/` (the recorded MCP and REST URLs; `capture.json` is digest-pinned).
