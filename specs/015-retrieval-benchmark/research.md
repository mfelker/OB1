# Research: Retrieval benchmark (spec 015)

Each entry gives the decision, why, and what else was weighed. "Read" means checked against code or docs at planning time; "ran" means executed here; "deferred" means the evidence comes from the live run.

## R1: Danny's ZIP and baseline (ran)

- **Decision**: import the ZIP as downloaded from `https://github.com/user-attachments/files/35635420/open-brain-retrieval-v1.zip`. SHA-256 `ee89358d0e6bf639119d7b33ccb70f44e1df7bb941ebe5efb3d1822b7c094054`, 9 files, re-downloaded 2026-12-03 and matching the hash recorded at specify.
- **Evidence**: the code was read before running. It is stdlib only, with no network, subprocess or file writes. `python3 -I -B -m unittest discover -s <unpacked> -t <unpacked>` gave 12 tests, OK, on Python 3.15.2. `score.py` with no arguments prints a report equal to `sample-report.json` (parsed JSON comparison).
- **Alternatives**: none. FR-001 fixes the bytes.

## R2: `verify_mapping.py` and the export shape (read)

- **Decision**: extract the README's `verify_mapping.py` code block byte for byte (FR-022). The harness runs it as a child process, `python -I -B <folder>/verify_mapping.py <run>/stored-rows.json`, and treats a non-zero exit as a stop (FR-005).
- **Why it fits**: the script finds `fixtures/corpus.json` through its own `__file__`, so it must sit beside `score.py`, and `-I` does not hurt it. It writes `verified-map.json` next to the export in exclusive mode (`open("x")`), which already refuses a reused run directory. It needs only `id` (a non-empty string) and `content` per row.
- **Export source**: `GET <SUPABASE_URL>/rest/v1/thoughts?select=id,content` returns a JSON array of exactly `{"id","content"}` objects (PostgREST's default shape). `thoughts.id` is a `uuid`, which serializes as a string. The harness writes that array to `stored-rows.json` as UTF-8 JSON, leaving values unchanged.
- **Exact-text join holds**: both backends store `p_content` verbatim through `upsert_thought` (`docs/01-getting-started.md` step 2.6; `integrations/self-hosted-llm-mcp/lib/thought_store.ts:65`). The upsert's fingerprint lowercases and collapses whitespace. All 19 corpus texts stay distinct under that normalization, including the deliberate near-duplicate pair `r-delivery-a` and `r-delivery-b`, so capture never merges two fixtures.

## R3: MCP access from the harness (read)

- **Decision**: a minimal JSON-RPC 2.0 client over HTTP POST to the MCP URL. It uses the `x-brain-key` header, sends `Accept: application/json, text/event-stream`, and reads either a plain JSON body or the `data:` line of an SSE `message` event. The MCP server is stateless, so no session is kept.
- **Why**: both servers build a fresh `McpServer` and `StreamableHTTPTransport` per request (`server/index.ts:603-635` on `upstream/main`; `integrations/self-hosted-llm-mcp/lib/app.ts:52`). Both read `x-brain-key` (or `?key=`). `server/test-stateless.mjs` notes that the transport can answer as raw JSON or SSE.
- **Preflight**: `tools/list` before any write. It proves the key works, because an unauthorized call returns JSON-RPC error `-32001` with HTTP 200, and it proves that `capture_thought` and `search` exist.
- **Failure mapping** (FR-006): a JSON-RPC `error`, an HTTP or transport failure, a timeout, or a tool result with `isError: true` makes that case an error case, and the raw text or error is kept. A tool result whose text parses to `{"results":[...]}` is `ok`, even with an empty array.
- **Alternatives**: the Python MCP SDK would add a dependency and break stdlib-only. The `search_thoughts` tool returns prose with no IDs. Rejected.

## R4: REST access for count, export, cleanup and wipe (read; live check deferred)

- **Decision**: all four use `<SUPABASE_URL>/rest/v1/thoughts` with the service-role key (FR-021).
  - Count: `HEAD ?select=id` with `Prefer: count=exact`, read from `Content-Range` (`*/N`).
  - Export: R2.
  - Cleanup (FR-013): `DELETE ?id=in.(<the 19 mapped UUIDs>)`, then a count that must be 0.
  - Wipe (FR-023): `DELETE ?id=not.is.null`, sent only after the typed confirmation, then a count that must be 0.
- **Key styles**: legacy keys are JWTs and go in both `apikey` and `Authorization: Bearer`. New Cloud secret keys (`sb_secret_…`) go only in `apikey`. The harness sends `Authorization` only when the key has JWT form (three dot-separated parts). Spec 006's stack uses JWT keys.
- **Always filtered**: every DELETE carries an explicit filter, which keeps Principle I's intent and satisfies Supabase's safe-update guard (`DELETE requires a WHERE clause`) where it is enabled.
- **Deferred (owner decision 2026-12-03)**: whether each backend accepts its key style and a filtered DELETE is checked live as the first task of the live-run phase. That task sends one count read and one DELETE with `id=eq.00000000-0000-0000-0000-000000000000`, which matches no row, against the spare Cloud project and a scratch 006 stack. If a backend refuses, the fix is limited to the REST adapter.
- **Alternatives**: direct `psql` was rejected. It needs a database password and a port that the Cloud pooler and the 006 stack expose differently, and FR-021 already fixed REST.

## R5: The consumer through OpenRouter (read)

- **Decision**: `POST https://openrouter.ai/api/v1/chat/completions` with the `ob1-consumer-v1` prompt text verbatim as the `system` message. The `user` message is `JSON.stringify`-equivalent `{"question": …, "evidence": [...]}`, built with `json.dumps(…, ensure_ascii=False)`. The model comes from `--consumer-model`, which is required, and the settings come from `--consumer-settings` (JSON). The default is `{"max_tokens": 32}`.
- **What is recorded** (FR-025): the input, `choices[0].message.content` exactly as returned, `model` (the served model), `provider`, and `usage`. For a failed call only the error's `message` is recorded. Raw bodies, `id` (generation ID) and headers are never kept.
- **Label rule** (FR-008): accepted only when the content equals `supported` or `insufficient_evidence` exactly. No trimming, case folding or extraction. Anything else stops the run before observations, and the reply is kept.
- **Model choice**: OS-003 leaves it open. OpenRouter currently lists `anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`, `anthropic/claude-opus-5.5` and `anthropic/claude-fable-5.2`. None of them accept `temperature` (their `supported_parameters` have no sampling knobs), so the default settings carry only `max_tokens`. The owner picks the model at the first live run, and both v1 runs use the same one (FR-014).
- **Alternatives**: a direct Anthropic API call was rejected by the owner (clarification, 2026-12-02), because OpenRouter lets later runs swap consumers.

## R6: Backend revision and embedding provenance (read)

- **Decision**: the operator supplies `--backend-revision` (40 lowercase hex; validated). The harness cannot read which commit a deployed Edge Function came from. Cloud uses the `upstream/main` commit deployed to the spare project, and self-hosted uses the fork `main` commit of `integrations/self-hosted-llm-mcp/`. The operator also supplies `--embedding-model`. The harness measures the embedding dimension itself from one row (`GET ?select=embedding&limit=1`; it counts the vector's elements) and records both in the run's provenance (FR-016).
- **Alternatives**: reading `match_thoughts` signatures was rejected as indirect and backend-specific.

## R7: Test layout and CI (read)

- **Decision**: harness tests go in `recipes/retrieval-benchmark/tests/test_*.py`, and a small `conftest.py` at the folder root puts the folder on `sys.path`, so both `score` and the harness package import. Danny's `test_score.py` stays at the root unchanged, and pytest runs its `unittest` classes as they are.
- **Why**: fork CI's runtime scan (`.fork/ci/lib/runtimes.mjs`) groups every `.py` in a contribution folder into one `python` runtime rooted at the folder. It runs `python -m pytest -q` there on Python 3.13, in a venv with only `pytest` installed, plus `requirements.txt` if present. The harness is stdlib only, so there is no `requirements.txt`. The local TDD adapter (`.fork/ci/lib/tdd-commands.mjs`) uses the same command, with `-k` for a single test.
- **Python floor**: 3.10 (Danny's README). The harness avoids newer syntax and stdlib APIs.
- **Alternatives**: `unittest` only was rejected, because the constitution names pytest for Python. A `pyproject.toml` with `pythonpath` would work too, but a conftest is one fewer config surface for upstream reviewers.

## R8: Frozen-import check (design)

- **Decision**: a test pins the SHA-256 of each frozen file: `score.py`, `test_score.py`, `sample-report.json`, the three fixtures, `verify_mapping.py`, `BENCHMARK.md` and `LICENSE`. It fails on any difference (FR-002). The ZIP's own hash is recorded in the import commit message (FR-001), not in a file.
- **Why a test**: it runs everywhere the suite runs, including fork CI and upstream reviewers' machines, with no extra tooling.

## R9: No secrets in artifacts (design)

- **Decision**: credentials come only from the environment, or from `--env-file` when that file is mode 600 or stricter; any other mode is refused (FR-012). Artifacts are built from explicit allow-listed fields, never by dumping request objects. A `scan` subcommand checks every file in a run directory for the exact values of every credential that is set (`OB1_MCP_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and a `key=` value embedded in `OB1_MCP_URL`) and for generic key shapes (`sb_secret_`, `sk-or-`, JWT triples). It exits non-zero on any hit, which is the SC-005 gate before evidence is committed.

## R10: Overlap (read at specify; unchanged)

Upstream #298 (exact vs indexed latency) and open PR #354 (psql `match_thoughts` snapshot diff) are adjacent, not overlapping. Neither has judged answers, an MCP path or consumer decisions.

## R11: Preflight order (design; the key-check endpoint is confirmed live in V5)

- **Decision**: `run` checks everything it can before its first write to the brain, in this order:
  1. flags and environment (presence, `SHA40` shape, settings JSON);
  2. the run directory does not exist, then it is created and `run.json` written;
  3. MCP `tools/list` lists `capture_thought` and `search`;
  4. OpenRouter `GET https://openrouter.ai/api/v1/key` returns 200 (it checks the key without spending credit);
  5. the REST count is 0.

  Any failure here exits before loading, so the brain stays as it was.
- **Why**: everything that can fail after loading leaves 19 rows behind (FR-024) and forces a `wipe`. A wrong OpenRouter key is the most likely operator slip, and without step 4 it would surface only at the first consumer call, after loading. The consumer model ID is not pre-checked: OpenRouter's catalogue call needs no key, so it proves nothing about access. An unknown model fails at the first consumer call, which is a stop after loading.
- **Alternatives**: a one-token chat completion as the key check was rejected, because it spends credit and leaves a generation record.
