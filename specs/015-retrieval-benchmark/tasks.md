---

description: "Tasks for the retrieval benchmark (spec 015): Danny Mitchell's frozen suite plus a live-run harness, built test-first by an integrator and three Sonnet-class streams"
---

# Tasks: Retrieval benchmark (Danny Mitchell's synthetic suite plus a live-run harness)

**Input**: Design documents from `specs/015-retrieval-benchmark/`

**Prerequisites**: plan.md, spec.md (US1–US3, FR-001–FR-026, SC-001–SC-006), research.md (R1–R11), data-model.md, contracts/cli.md, contracts/external-calls.md, quickstart.md (V1–V12)

**Tests**: MANDATORY (constitution Principle IV, upstream-bound lane: red-green-refactor). This feature runs through the installed spec-kit-tdd loop:

- After this file is written, the `after_tasks` hook (`tdd.plan`) writes `tdd/test-list.md` and adds the `[U#]`/`[A#]` behavior markers to these tasks. Danny's twelve `test_score.py` behaviors become `BASELINE` rows (spec Testing Requirements). **Never tick a marked task by hand.** The integrator ticks it when all of its behaviors are `DONE`.
- One behavior per cycle:
  1. Write the test first. Name the function with its behavior id, for example `test_U7_refuses_existing_run_dir`.
  2. **Watch it fail for the right reason**, and record the decisive failure line.
  3. Make the smallest change that turns it green.
  4. Run the full suite.
  5. Refactor.
- Never commit on red. Commit at green, with test and implementation together, one cycle per commit. Never weaken a test.
- A test that passes on its first run gets a deliberate mutant, and that is recorded.
- A `BASELINE` row is ticked only when a mutant of a **copy** of `score.py`, killed by that test, is recorded. `F/score.py` itself is never edited (FR-002).
- **Streams run pytest directly in their own worktree**, from `recipes/retrieval-benchmark/`:
  - single: `python3 -m pytest -q -k "test_<id>_" tests/`. Every single run must report exactly `1 passed` or `1 failed`. A `no tests ran` or `deselected`-only run proves nothing and is never recorded. Check that an id like `U7` can't also match `U70`: the trailing `_` in `-k "test_U7_"` makes the match unique.
  - full: `python3 -m pytest -q` from the folder root. This also runs Danny's `test_score.py`.

  This is fork CI's command (R7). There is **no network**: MCP, REST and OpenRouter are always the fake transport (Seams). Streams never use `tdd.mjs`, which resolves the plan's Worktree `W` rather than the stream's tree. The integrator uses the profile commands in `W`.

**Single writers**:

- `tasks.md`, `tdd/test-list.md` and `tdd/cycle-log.md` live only in the spec worktree (`S`), never on a `contrib/` branch (Principle V). Only the integrator (the main session) edits them.
- Each stream appends its cycle entries to **`S/specs/015-retrieval-benchmark/tdd/cycle-log.d/<stream>.md`**, an absolute path outside its worktree. That is the only `S` file a stream writes, and it reports which behaviors are `DONE`.

**Stream agents**: each stream is one Sonnet subagent (`Agent` with `model: "sonnet"`). Its brief contains:

- its worktree, branch and task IDs
- the TDD rules above, the single-writer rule and the **Seams** section
- the contract, data-model and research sections its tasks cite

A stream edits only the files listed for it in the ownership table. It never edits a frozen file, `harness/types.py`, `tests/helpers/*` or `conftest.py`. If a seam must change, the stream stops and reports to the integrator.

**Rules every stream brief must repeat**:

- **Working directory**: the shell resets after every tool call. Start every command with `cd <stream worktree>/recipes/retrieval-benchmark &&`, or use `git -C <stream worktree>`. **Never run git in `S`.** The stream writes its `cycle-log.d/<stream>.md` with the file tools and never stages or commits it.
- **Design documents are read-only, at absolute paths**: the stream worktree has no `specs/`. Every citation here (`data-model.md` …, `contracts/…`, `research.md` R…, `tdd/test-list.md`) means `S/specs/015-retrieval-benchmark/<file>`.
- **Commit messages**: `[recipes] <behavior id>: <short description>`, ending with the session's `Co-Authored-By` trailer. These commits go into the upstream PR, so a stream branch never uses `[fork]`.
- **No live services, no secrets**: never call a real endpoint, never write a real key, and use only the placeholder values in `tests/helpers/env.py`.
- **Stdlib only, Python 3.10 floor**: no `match` guards on 3.11+ types, no `tomllib`, no `ExceptionGroup`, no `typing.Self`; no third-party import outside tests (and only `pytest` there).
- **Contracts state behavior, not implementation**: build only what a failing test demands.

## Path Conventions

- `S` = `/Users/mfelker/Projects/ob1/.worktrees/spec-015-retrieval-benchmark`: the spec worktree on `fork/spec-015-retrieval-benchmark`. Every `/speckit-*` command and every `specs/` edit happens here.
- `W` = `/Users/mfelker/Projects/ob1/.worktrees/contrib-retrieval-benchmark`: the code worktree on `contrib/mfelker/retrieval-benchmark`, cut from `upstream/main` (plan **Worktree**). It is the only branch that becomes the upstream PR.
- `F` = `W/recipes/retrieval-benchmark`: the contribution folder. **Inside a stream, `F` means that stream's own copy**: `/Users/mfelker/Projects/ob1/.worktrees/rb-<stream>/recipes/retrieval-benchmark`.
- Stream worktrees: `/Users/mfelker/Projects/ob1/.worktrees/rb-<stream>` on local branches `contrib/mfelker/retrieval-benchmark-<stream>`, cut from `contrib/mfelker/retrieval-benchmark`. Use a hyphen, never `/<stream>`: a ref can't be both a branch and a directory.
- `Z` = the verified ZIP: `/private/tmp/claude-501/s/357608882972/scratchpad/zip529/dl/retrieval.zip` (SHA-256 `ee89358d0e6bf639119d7b33ccb70f44e1df7bb941ebe5efb3d1822b7c094054`). If it is gone, ask the owner to re-download it from the URL in research R1 into a new empty directory.

## Streams and file ownership

| Stream | Worktree / branch suffix | Wave | Owns (under `F`) |
|--------|--------------------------|------|------------------|
| Integrator | `W` | 0, merges, live | frozen files (import only), `conftest.py`, `harness/__init__.py`, `harness/types.py`, `tests/helpers/*`, `tests/test_frozen_import.py`, `tests/test_acceptance.py` (writes todos; streams flip them), `results/` |
| C: clients | `rb-clients` | 1 | `harness/http.py`, `harness/mcp.py`, `harness/rest.py`, `harness/consumer.py`, `tests/test_http.py`, `tests/test_mcp.py`, `tests/test_rest.py`, `tests/test_consumer.py` |
| O: operations | `rb-ops` | 1 | `harness/settings.py`, `harness/ops.py`, `tests/test_settings.py`, `tests/test_ops.py` |
| D: docs | `rb-docs` | 1 | `README.md`, `metadata.json` |
| P: pipeline | `rb-pipeline` | 2 | `harness/pipeline.py`, `live_run.py`, `tests/test_pipeline.py`, `tests/test_cli.py`; flips the `[A#]` todos in `tests/test_acceptance.py` (the only shared file, flipped by P alone) |

## Seams (written by the integrator in T007–T008, frozen during the waves)

The seams fix names and data shapes only. Behavior comes from the tests.

- `harness/types.py`:
  - `Response(status: int, headers: dict[str, str], body: bytes)` (header names lower-cased)
  - `TransportError(Exception)`: a network failure or timeout, with a message that never holds a credential
  - `Transport = Callable[[str, str, dict[str, str], bytes | None, float], Response]`: method, URL, headers, body, timeout
  - `ToolOutcome(ok: bool, text: str | None, is_error: bool | None, error: str | None)`: one MCP tool call (contracts/external-calls.md "MCP")
  - `ConsumerReply(label: str | None, reply_text: str | None, served_model: str | None, provider: str | None, usage: dict | None, error_message: str | None)`: one consumer call (data-model.md Consumer record `cases[]`, FR-025)
  - `Stop(Exception)`: a stop condition, with `reason: str` (one line) and `rows_loaded: bool`
  - `Credentials(mcp_url, mcp_key, supabase_url, service_role_key, openrouter_key)`: any may be `None` until a subcommand requires it
- Stub classes with these public methods, each raising `NotImplementedError` until a stream fills it:
  - `harness/mcp.py`: `McpClient(url, key, transport, timeout)` with `list_tools() -> list[str]` and `call_tool(name, arguments) -> ToolOutcome`
  - `harness/rest.py`: `RestClient(supabase_url, service_role_key, transport, timeout)` with `identifier() -> str`, `count() -> int`, `export() -> list[dict]`, `embedding_dimensions() -> int`, `delete_ids(ids) -> None`, `delete_all() -> None`
  - `harness/consumer.py`: `PROMPT_VERSION = "ob1-consumer-v1"`, `PROMPT_TEXT` (BENCHMARK.md's prompt block, verbatim), `Consumer(api_key, model, settings, transport, timeout)` with `check_key() -> None` and `decide(question, evidence) -> ConsumerReply`
  - `harness/http.py`: `urllib_transport: Transport`
  - `harness/settings.py`: `load_credentials(environ, env_file) -> Credentials` and `validate_revision(value) -> str`
  - `harness/ops.py`: `cleanup(run_dir, rest)`, `wipe(rest, read_line, write)`, `scan(run_dir, credentials) -> list[str]`
  - `harness/pipeline.py`: `run(options, deps) -> int`, where `deps` carries the three clients, a clock and the child-process runner
- `tests/helpers/`:
  - `env.py`: placeholder credentials (`test-mcp-key`, `test-service-role`, `sk-or-test`, …) and a `JWT_LIKE` sample key
  - `fake_transport.py`: `FakeTransport` routes by method and URL to handlers, records every request (method, URL, headers, body), and can raise `TransportError` or answer with a status
  - `fake_brain.py`: a fake MCP endpoint plus fake REST over one in-memory row list, so that `capture_thought` adds a row with a fresh UUID and verbatim content, `search` returns configured ID lists as `{"results":[{"id","title","url"}]}` (plain JSON or SSE, selectable), and REST implements count, export, the embedding read and the filtered deletes
  - `fake_openrouter.py`: `/api/v1/key` and `/chat/completions` with configured replies per question
  - `paths.py`: absolute paths of `F`, its fixtures, `score.py` and `verify_mapping.py`

---

## Phase 1: Setup (integrator, in `S` then `W`)

**Purpose**: a current branch, the frozen import in the order FR-001, FR-019 and FR-022 fix, and the test list.

- [X] T001 In `W`, confirm the branch is still right:
  1. `git -C W fetch upstream`, then compare `upstream/main` with `238df6ce`.
  2. `git -C W status --short` is empty and `git -C W log --oneline -1` is `238df6ce`.
  3. If upstream moved, check that `W/server/index.ts` (VP-001–VP-003), `W/recipes/_template/` and `W/.github/metadata.schema.json` are unchanged, and that no `recipes/retrieval-benchmark/` or other retrieval benchmark has appeared (spec Clarifications, overlap). If anything changed, stop and re-plan. If only unrelated files moved, **ask the owner** before recutting the still-empty branch.
- [X] T002 In `S`, confirm `specs/015-retrieval-benchmark/tdd/test-list.md` and the baseline `tdd/cycle-log.md` exist (written by the `after_tasks` hook). Create `specs/015-retrieval-benchmark/tdd/cycle-log.d/.gitkeep`, then commit in `S` (`[fork] Spec 015: test list`).
- [X] T003 Import commit (FR-001, research R1):
  1. `shasum -a 256 Z` equals `ee89358d…094054`. Stop if it does not.
  2. Unpack `Z` into a new empty scratch directory. List its 9 files and check that none is a symlink and that no path leaves the directory.
  3. Copy the 9 files into `F` with the same relative paths and nothing else. Check with `cmp` per file, then `git -C W add recipes/retrieval-benchmark`.
  4. Commit in `W` with the message `[recipes] Import Danny Mitchell's retrieval benchmark v1 (unchanged)`, a body that states the ZIP URL and its SHA-256 and links #529, and the trailer `Co-authored-by: Danny Mitchell <170748958+dannymitchelldev@users.noreply.github.com>` (VP-005) before the session trailers.
  5. From `F`: `python3 -I -B -m unittest discover -s . -t .` reports 12 tests OK, and `python3 -B score.py` parses equal to `sample-report.json` (quickstart V1).
- [X] T004 [A3] [U1] Frozen-import test, red first (FR-002, research R8). Write `F/tests/test_frozen_import.py` and `F/conftest.py` (the conftest puts `F` on `sys.path`). The test pins the SHA-256 of `LICENSE`, `score.py`, `test_score.py`, `sample-report.json`, the four `fixtures/*.json`, and `BENCHMARK.md` (pinned to the imported `README.md`'s hash). It also checks that `verify_mapping.py` equals, byte for byte, the fenced `python` block that follows "Save the following as `verify_mapping.py`" in `BENCHMARK.md`, plus one trailing newline.
  - Run the test and record the red: `BENCHMARK.md` and `verify_mapping.py` are missing. **Do not commit it yet.**
- [X] T005 Rename commit (FR-019): `git -C W mv recipes/retrieval-benchmark/README.md recipes/retrieval-benchmark/BENCHMARK.md`, nothing else staged. Commit `[recipes] Rename the benchmark README to BENCHMARK.md`, with Danny's `Co-authored-by` trailer. `git -C W show --stat -M HEAD` shows a 100% rename.
- [X] T006 [A3] [U1] [U2] Extract commit (FR-022): write `F/verify_mapping.py` from the block T004's test reads, extracted by a short script (never retyped), and stage only that file. Commit `[recipes] Extract verify_mapping.py from BENCHMARK.md (verbatim)`, with Danny's trailer. Then T004's test is green. Pin `verify_mapping.py`'s SHA-256 in the test as well, and commit `tests/test_frozen_import.py` and `conftest.py` (`[recipes] Pin the frozen import`). Record the cycle with the T004 red. Quickstart V3 and V4 now pass.

---

## Phase 2: Foundational (integrator, blocking)

**Purpose**: the seams, the fakes, the outer-loop todos, and the owner questions that block the waves.

- [X] T007 Write the seams in `F/harness/__init__.py`, `F/harness/types.py` and the throwing stubs in `F/harness/{http,mcp,rest,consumer,settings,ops,pipeline}.py`, exactly as listed under **Seams**. `python3 -m compileall -q F/harness` passes, and so does `python3 -m pytest -q` from `F` (Danny's 12 plus T006's test). Commit `[recipes] Harness seams`.
- [X] T008 Write `F/tests/helpers/{__init__,env,fake_transport,fake_brain,fake_openrouter,paths}.py` per **Seams**. Prove the fakes with one throwaway check that runs `verify_mapping.py` (as a child process, R2) on a `fake_brain` export of the 19 corpus texts and gets `Verified 19/19 backend IDs.`. Keep that check as `tests/test_helpers_selfcheck.py` only if it is fast and offline. Commit.
- [X] T009 [A4] [A5] [A6] [A7] [A8] [A9] [A10] [A11] [A12] [A13] [A14] [A15] [A16] Outer loop first: write `F/tests/test_acceptance.py` with one test per Story 2 acceptance scenario (spec US2 scenarios 1–10) plus the SC-004 single-command path. Each test drives `live_run.main(argv, deps)` against `fake_brain` and `fake_openrouter`, and is marked `@pytest.mark.skipif(not os.environ.get("RUN_TODO"), reason="todo")`. Run `RUN_TODO=1 python3 -m pytest -q tests/test_acceptance.py` and record each `[A#]` red (`NotImplementedError` from a stub counts only if it is the stub the scenario needs). Commit with them skipped. The suite stays green.
- [X] T010 Fork-ci proof: from `W`'s root, `node S/.fork/ci/bin/run-folder.mjs --path recipes/retrieval-benchmark --mode strict --origin fork --out "$TMPDIR/rb-r.json"`. The python runtime is detected and passes with the skipped todos. If the runner cannot reach `S/.fork`, use `/Users/mfelker/Projects/ob1/.fork/ci/bin/run-folder.mjs`.
- [X] T011 Owner questions, **asked one at a time** (say how many remain). Record each answer in `S/specs/015-retrieval-benchmark/spec.md` Clarifications and the contract it affects, then commit in `S`. Questions 1–2 must be answered before T012, and 3–6 before T036:
  1. Streams or one sequential loop? Recommend three streams (C, O, D in wave 1; P in wave 2), as planned here.
  2. `--target` values: keep `cloud` and `selfhosted` (contracts/cli.md), or derive the target from `SUPABASE_URL`?
  3. Which spare Cloud project, and does the owner confirm that it holds nothing needed (FR-015)? Spec 007's kept `ob1-selfhosted-llm-test` is the likely candidate. It still holds 007's test data, function, bucket and secrets.
  4. The pinned consumer model (OS-003, research R5) and any settings beyond `{"max_tokens": 32}`.
  5. Where the scratch 006 stack runs (this Mac or the pve throwaway CT), and which Qwen3 embedding model tag and dimensions it uses.
  6. Which commit is deployed as the Cloud backend revision: `upstream/main` at T036 (recommended), or the commit Danny used (`89bfd05`)?

**Checkpoint**: the seams, fakes and todos are committed, and the suite is green with the todos skipped. Wave 1 can start.

---

## Phase 3: User Story 1 - Score the shipped contract observations offline (Priority: P1) 🎯 MVP

**Goal**: Danny's suite, imported faithfully, scores offline from a clean checkout.

**Independent Test**: quickstart V1–V4: the scorer's default report equals `sample-report.json`, his 12 tests pass under pytest, and the frozen-import test fails on a one-byte change.

- [X] T012 [US1] [U4] [U5] [U6] [U7] [U8] [U9] [U10] [U11] [U12] [U13] [U14] [U15] BASELINE rows (integrator, in `W`): for each of the 12 `BASELINE` rows in `tdd/test-list.md`, make a scratch **copy** of `F` outside `W`, apply one surgical mutant to the copy's `score.py`, and run that one test there (`python3 -m pytest -q -k <test name> test_score.py`). Record the mutant, the grep that confirms it applied, and the failing line in `tdd/cycle-log.md`, then mark the row `DONE`. `F/score.py` is never touched.
- [X] T013 [US1] [A1] [A2] Tests in `F/tests/test_offline_scorer.py` characterizing the frozen scorer through its entry points: `python3 -B score.py` with no arguments equals `sample-report.json` (parsed), and `python3 -m pytest -q test_score.py` reports `12 passed`, each run as a child process. They are green against untouched code, so each is set to `BASELINE` only with a recorded killed mutant of a copy of `score.py`, as in T012. Then record quickstart V1–V4 in `tdd/cycle-log.md` under "US1 acceptance". `git -C W diff 238df6ce -- recipes/retrieval-benchmark/score.py` is empty.

**Checkpoint**: Story 1 is done and is the MVP: the import alone is a reviewable upstream PR.

---

## Phase 4: User Story 2 - Run the benchmark live with a single command (Priority: P1)

**Goal**: `live_run.py run` takes an empty brain to `observations.json` and `report.json` with no manual step, plus `cleanup`, `wipe` and `scan`.

**Independent Test**: the acceptance todos in `tests/test_acceptance.py` (T009) all run green with `RUN_TODO` unset and their skip marks removed, against the fakes only. The real `score.py` accepts the harness's `observations.json` as `observed_rankings`.

### Stream C: clients (`rb-clients`, wave 1)

- [X] T014 [P] [US2] [U16] [U17] [U18] [U19] [U20] Tests first in `F/tests/test_http.py`, then `urllib_transport` in `F/harness/http.py`: it returns `Response` for every HTTP status (a 4xx or 5xx is a response, not an exception), lower-cases header names, applies the timeout, and turns a network failure or timeout into `TransportError` whose message carries no header value. Use a local `http.server` on `127.0.0.1` with port 0, the only socket any test opens.
- [X] T015 [P] [US2] [U21] [U22] [U23] [U24] [U25] [U26] [U27] [U28] [U29] [U30] [U31] Tests first in `F/tests/test_mcp.py`, then `McpClient` in `F/harness/mcp.py` (contracts/external-calls.md "MCP", research R3):
  - the request shape: one JSON-RPC 2.0 POST with the `accept` header for both JSON and SSE, and `x-brain-key`
  - `list_tools()` returns tool names; an unauthorized `-32001` error raises `Stop` with `rows_loaded=False`
  - `call_tool("search", {"query": q})` sends only `query`
  - the reply is read from plain JSON and from SSE `data:` lines
  - `ToolOutcome` mapping: a JSON-RPC error, an HTTP failure, a `TransportError` and `isError: true` are each `ok=False` with the raw text or error kept; a text that parses to `{"results": []}` is `ok=True`
- [X] T016 [P] [US2] [U32] [U33] [U34] [U35] [U36] [U37] [U38] [U39] [U40] [U41] [U42] [U43] [U44] [U45] Tests first in `F/tests/test_rest.py`, then `RestClient` in `F/harness/rest.py` (contracts/external-calls.md "Supabase REST", research R4):
  - `identifier()` is the project ref for a `*.supabase.co` host, and `host:port` otherwise
  - `apikey` is always sent; `authorization: Bearer` only for a JWT-form key
  - `count()` reads `content-range` `*/N` from a `HEAD ?select=id` with `prefer: count=exact`
  - `export()` sends `GET ?select=id,content` and returns the array unchanged (data-model.md Run directory `stored-rows.json`)
  - `embedding_dimensions()` counts the vector's elements from `GET ?select=embedding&limit=1`, accepting both a JSON array and pgvector's text form `"[0.1,…]"`
  - `delete_ids(ids)` sends `DELETE ?id=in.(…)` with exactly those IDs and refuses an empty list; `delete_all()` sends `DELETE ?id=not.is.null`
  - no request ever goes to `/rest/v1/thoughts` with `DELETE` and no filter (a test walks every recorded request); a non-2xx answer raises `Stop` with the status and no body field beyond `message`
- [X] T017 [P] [US2] [U46] [U47] [U48] [U49] [U50] [U51] [U52] [U53] [U54] [U55] [U56] [U57] [U58] [U59] [U60] Tests first in `F/tests/test_consumer.py`, then `Consumer` in `F/harness/consumer.py` (contracts/external-calls.md "OpenRouter", research R5, FR-008, FR-025):
  - `PROMPT_TEXT` equals the prompt block in `F/BENCHMARK.md`, which the test reads from the file
  - `check_key()` sends `GET /api/v1/key`; any status other than 200 raises `Stop` with `rows_loaded=False` (research R11)
  - `decide()` sends one chat completion with the system prompt, a user message that is `json.dumps({"question", "evidence"}, ensure_ascii=False)`, the requested model and the settings merged in
  - the label is exact: `supported` and `insufficient_evidence` are accepted; `" supported"`, `"Supported"`, `"supported."` and anything else give `label=None` with `reply_text` kept
  - the recorded fields are only `reply_text`, `served_model`, `provider` and `usage`; an error body gives only `error_message`, and a body carrying `id`, `user_id` or nested `error.metadata` keeps none of it (compare the whole `ConsumerReply`)

### Stream O: operations (`rb-ops`, wave 1)

- [X] T018 [P] [US2] [U61] [U62] [U63] [U64] [U65] [U66] [U67] [U68] Tests first in `F/tests/test_settings.py`, then `F/harness/settings.py` (contracts/cli.md "Credentials", FR-012):
  - `load_credentials` reads the five variables from `environ`, and from `--env-file` (`KEY=value` lines; blanks and `#` comments ignored; the environment wins)
  - an env file whose mode grants any group or other bit is refused, and the message names the mode, never a value
  - `validate_revision` accepts exactly 40 lowercase hex characters
- [X] T019 [P] [US2] [U69] [U70] [U71] [U72] Tests first in `F/tests/test_ops.py`, then `cleanup` in `F/harness/ops.py` (FR-013, contracts/cli.md "cleanup"): it reads `verified-map.json`, deletes exactly its 19 `backend_id`s in one filtered call, then confirms a count of 0. A count above 0 afterwards fails and names `wipe`. A run directory with no map fails before any request.
- [X] T020 [P] [US2] [U73] [U74] [U75] [U76] [U77] Tests first in `F/tests/test_ops.py`, then `wipe` (FR-023, contracts/cli.md "wipe"):
  - it shows the identifier and count; a count of 0 returns without reading input
  - an input other than the exact identifier (with a trailing newline stripped and nothing else) deletes nothing and fails
  - the exact identifier sends `delete_all()`, then confirms 0
  - spec US2 scenario 9: 5 rows, a wrong identifier, then the right one
- [X] T021 [P] [US2] [U78] [U79] [U80] [U81] [U82] [U83] [U84] [U85] Tests first in `F/tests/test_ops.py`, then `scan` (research R9, SC-005): it reports each file under the run directory that contains any credential value that is set (including a `key=` value inside `mcp_url`) or a generic key shape (`sb_secret_`, `sk-or-`, a JWT triple). It lists file paths only, never the matched text. A clean directory returns `[]`.

### Stream D: docs (`rb-docs`, wave 1)

- [X] T022 [P] [US2] `F/metadata.json` from `W/recipes/_template/metadata.json`: name, a description that credits Danny Mitchell's suite, `category: "recipes"`, author `{"name": "Marcus Felker", "github": "mfelker"}`, `requires.open_brain: true`, `requires.services` (Supabase, OpenRouter), `requires.tools` (Python 3.10+), tags, difficulty, a placeholder `estimated_time` until T044, and dates. It validates against `W/.github/metadata.schema.json` (one `author` object only; Danny's credit goes in the description and the README).
- [X] T023 [P] [US2] `F/README.md` per the spec's README Contract: credit to Danny and the #529 link (FR-003); a link to `BENCHMARK.md`; Prerequisites (both backends, the five variables with names only, Python 3.10+); numbered Steps (the offline check, the environment and a mode-600 env file, `wipe` if needed, `run`, the score, `scan`, `cleanup`); Expected Outcome; a Troubleshooting section built from contracts/cli.md's stop conditions (every stop names `wipe`, FR-024); and a results table with `pending live run` cells (filled in T044). Relative links resolve in `W`.

### Stream P: pipeline and CLI (`rb-pipeline`, wave 2, after C and O merge)

- [X] T024 [US2] [U86] [U87] [U88] [U89] [U90] [U91] [U92] [U137] Tests first in `F/tests/test_pipeline.py`, then `run` in `F/harness/pipeline.py`, preflight and run directory (research R11, FR-011, FR-004; data-model.md Run directory `run.json`):
  - the run directory must not exist; it is created and `run.json` is written before any network call
  - the preflight order is `tools/list`, then the OpenRouter key check, then the count. Each failure stops with no `capture_thought` call sent, and `run.json` ends `status: stopped` with the reason
  - a count above 0 stops before writing (spec US2 scenario 2)
- [X] T025 [US2] [U93] [U94] [U95] [U96] [U97] [U98] [U99] [U143] Tests first in `F/tests/test_pipeline.py`, then load and map (FR-004, FR-005; data-model.md Run directory `load.json`, `stored-rows.json`, `verified-map.json`):
  - 19 `capture_thought` calls in corpus order with the texts verbatim
  - any failed capture stops (rows loaded)
  - the export is written as UTF-8 JSON, unchanged
  - `verify_mapping.py` runs as a child process with the harness's interpreter, `-I -B`
  - a non-zero exit stops, and the harness never writes `verified-map.json` itself (a test asserts that the map file's bytes are what the child wrote)
- [X] T026 [US2] [U100] [U101] [U102] [U103] [U104] [U105] [U106] [U136] Tests first in `F/tests/test_pipeline.py`, then search and capture (FR-006, FR-007; data-model.md Raw capture):
  - 10 `search` calls in `questions.json` order, `query` only
  - a failed case is `error`, with the raw error kept and no consumer call
  - `{"results": []}` is `ok` with an empty list
  - `capture.json` has the fields data-model.md lists
  - the harness never opens `fixtures/judgments.json`: a test makes it unreadable in a copy of `F` and the run still completes
- [X] T027 [US2] [U107] [U108] [U109] [U110] [U111] [U112] [U113] [U114] [U115] [U116] Tests first in `F/tests/test_pipeline.py`, then translation and consumer (FR-008, FR-009, FR-025; data-model.md Consumer record):
  - the evidence is the exported texts of the returned IDs, in returned order (both rows of the `r-delivery-a`/`r-delivery-b` pair stay in their slots)
  - an unknown ID, a repeated ID, more than 10 rows, or a missing case stops before `observations.json`
  - a non-exact label stops, with the reply kept in `consumer.json`
  - `consumer.json` is written before `observations.json`
- [X] T028 [US2] [U117] [U118] [U119] [U120] [U121] [U122] [U123] Tests first in `F/tests/test_pipeline.py`, then observations, scoring and the end of the run (FR-010; data-model.md Observations, Run directory `report.json`, `provenance.md`):
  - `suite_fingerprints` copied from `fixtures/contract-observations.json`
  - settings `{"limit": 10, "threshold": 0.5, "filter": {}}`
  - provenance `observed_rankings` with the revision and the SHA-256 of the exact bytes of `capture.json` and `verified-map.json`
  - `score.py --observations` run as a child process into `report.json`; a scorer rejection stops
  - `run.json` is rewritten once with `complete` and the embedding dimensions
  - `provenance.md` is written
- [X] T029 [US2] [U124] [U125] [U138] Tests first in `F/tests/test_pipeline.py`: no stop ever sends a REST `DELETE` (FR-024). Parametrize over every stop condition after loading, and assert that the message names `wipe` and says the rows remain (spec US2 scenario 10).
- [X] T030 [US2] [U126] [U127] [U128] [U129] [U130] [U131] [U132] [U133] [U134] [U144] Tests first in `F/tests/test_cli.py`, then `F/live_run.py` (contracts/cli.md): `main(argv, deps=None)` dispatches `run`, `cleanup`, `wipe` and `scan`; flags, `--consumer-settings` default `{"max_tokens": 32}`, and `--timeout` default 60. Exit codes are 0, 1 (stop, one line on stderr) and 2 (usage). No credential value appears in stdout or stderr for any path (the test captures both). Runs as `python3 -B live_run.py` from `F`.
- [X] T031 [US2] [A4] [A5] [A6] [A7] [A8] [A9] [A10] [A11] [A12] [A13] [A14] [A15] [A16] Flip every `[A#]` todo in `F/tests/test_acceptance.py` (remove the skip) in the commit that makes it pass, recording each green in P's cycle log. The end-to-end test runs the real `score.py` and `verify_mapping.py` on the fake brain's output and asserts `provenance.kind == "observed_rankings"`.

### Integration (integrator)

- [X] T032 [US2] Merge each stream into `W` only after verifying it yourself (the [fork-feature-pipeline] recipe):
  - check out each of its commits in a throwaway worktree and run `python3 -m pytest -q` there
  - `git diff --name-only` touches only its owned files, and every commit has its trailers
  - replay one red per task (the test from its commit, the code from the parent)
  - re-apply a sample of its recorded mutants on a copy, confirmed by grep, and see each fail

  Merge with `git -C W merge --no-ff contrib/mfelker/retrieval-benchmark-<s>`. C, O and D merge before P's worktree is cut.
- [X] T033 [US2] After each merge, fold `S/specs/015-retrieval-benchmark/tdd/cycle-log.d/<s>.md` into `tdd/cycle-log.md` in behavior order. Set the test-list rows to `DONE` with `file::test name`, tick the tasks whose behaviors are all `DONE`, normalize for markdownlint, and commit in `S`.
- [X] T034 [US2] [U135] Red first: `F/tests/test_stdlib_only.py` (INV-2) fails against a deliberately added third-party import in a scratch copy. Then refactor with the suite green in `W`. `grep -rn NotImplementedError F/harness` is empty, `RUN_TODO=1` runs no skipped test, and the suite passes on the 3.10 floor: `uv run --python 3.10 --with pytest python -m pytest -q` from `F`, or a 3.10 container if `uv` is missing.
- [X] T035 [US2] Offline end-to-end by hand: from a scratch copy of `F`, drive `live_run.main` against the fakes once (a short script outside `F`), then run `scan` on the run directory. The scan is clean, and `python3 -B score.py --observations <run>/observations.json` from the copy equals `report.json`.

- [X] T059 [US2] [U139] Integrator, after stream C merges (gap found at the merge): test first in `F/tests/test_consumer.py`, then `F/harness/consumer.py`: a 200 chat reply that is not JSON or lacks `choices[0].message.content` gives `label=None` and an `error_message`, without raising (FR-008, FR-025). Stream P can then treat every `decide()` return as a recorded reply.
- [X] T060 [US2] [U140] [U141] [U145] Integrator, after stream P merges (gaps found at the merge): tests first in `F/tests/test_cli.py`, then `F/live_run.py`: `--env-file` is passed to `settings.load_credentials` for every subcommand, and `run` validates `--backend-revision` with `settings.validate_revision` before any network call (exit 1).
- [X] T061 [US2] [U142] Integrator: test first in `F/tests/test_mcp.py`, then `F/harness/mcp.py`: a 2xx reply that is not JSON gives `ToolOutcome(ok=False, error=…)` instead of raising, so a failed capture stops naming `wipe` and a failed search is an error case.
- [X] T058 [US2] Outer loop closed: in `F`, `python3 -m pytest -q tests/test_acceptance.py` and the same with `RUN_TODO=1` report identical counts with 0 skipped, and A4–A16 are `DONE` in `tdd/test-list.md`. Story 2 is not complete before this.

**Checkpoint**: Story 2 is done against fakes. The live adapter check (T037) is the first contact with a real backend.

---

## Phase 5: User Story 3 - Publish the Cloud and self-hosted v1 results (Priority: P2)

**Goal**: two live runs with the same consumer, committed as evidence, shipped as `results/`, and a draft #529 reply.

**Independent Test**: quickstart V5–V11; `evidence/cloud/` and `evidence/selfhosted/` each hold a scanned run directory whose re-hashed `capture.json` and `verified-map.json` match its `observations.json`.

- [X] T036 [US3] **Owner-run setup**, owner present (T011 answers 3–6 first). Nothing runs from inside `F`: use a scratch checkout of `W` for the harness, and keys go in mode-600 env files outside every repo, never printed.
  - **Cloud**: the owner confirms that the spare project holds nothing needed. The upstream `server/` at the T011-6 revision is deployed as its core MCP function (the Supabase CLI gets `--yes` only with the owner's consent), with OpenRouter embeddings (`text-embedding-3-small`, VP-004).
  - **Self-hosted**: a scratch spec 006 stack with its own Compose project name and Qwen3 through Ollama, plus `integrations/self-hosted-llm-mcp/` from fork `main` at a recorded commit (FR-016).
- [X] T037 [US3] Live adapter check, quickstart V5 (research R4, R11; owner decision 2026-12-03). On both backends:
  - `count()`
  - `delete_ids(["00000000-0000-0000-0000-000000000000"])`, which answers 2xx and removes nothing
  - the key style used
  - OpenRouter `GET /api/v1/key` returns 200

  Record the results in `S/specs/015-retrieval-benchmark/evidence/adapter-check/README.md` with no key values. If a backend refuses, fix `F/harness/rest.py` test-first (a new `U#` row) and re-run.
- [X] T038 [US3] **Cloud v1 run**, quickstart V6–V8:
  1. `wipe` with the owner typing the project ref, if the count is above 0
  2. `run --target cloud --backend-revision <T011-6 SHA> --embedding-model openai/text-embedding-3-small --consumer-model <T011-4>`
  3. `scan`, then `cleanup`

  A stop: record it, fix test-first if it is a harness defect, `wipe`, and start again in a new run directory.
- [X] T039 [US3] SC-002 check on the Cloud `report.json`: recall@5 7/7, recall@10 7/7, abstentions 3/3. **A recall or abstention miss blocks landing**: investigate (the stored texts, the map, the raw `search` responses, Danny's run on `89bfd05`) and write the explanation in `S/specs/015-retrieval-benchmark/evidence/cloud/README.md` before any later task. A decisions-only miss names the differing case and the consumer's label, and does not block (spec US3 scenario 4).
- [X] T040 [US3] **Self-hosted v1 run**, quickstart V9: the same commands with `--target selfhosted`, the self-hosted revision, the Qwen3 model name and **the same consumer model and settings** as T038 (FR-014). Then `scan`, `cleanup`, and `docker compose -p <scratch name> down -v`.
- [X] T041 [US3] Evidence (FR-017, quickstart V10): copy each run directory, after `scan` is clean, to `S/specs/015-retrieval-benchmark/evidence/{cloud,selfhosted}/`. Re-hash `capture.json` and `verified-map.json` against each `observations.json`, re-run `scan` on the copies, and commit in `S` (`[fork] Spec 015: v1 evidence`).
- [X] T042 [US3] [A17] Red first: `F/tests/test_results.py` checks each `results/v1-*/observations.json` digest against its sibling files, and fails while `results/` is missing. Then `F/results/v1-cloud/` and `F/results/v1-selfhosted/` as byte copies of the evidence directories (FR-026). `diff -r` against each evidence copy is empty. Commit in `W` (`[recipes] v1 results: Cloud and self-hosted`).
- [X] T043 [US3] Comparison in `S/specs/015-retrieval-benchmark/evidence/comparison.md`: Danny's run, Cloud and self-hosted side by side (recall@5, recall@10, abstentions, decisions, embedding model and dimensions, consumer served model, backend revisions), with every difference named.
- [X] T044 [US3] [A18] Red first: add A18 to `F/tests/test_results.py` (the README table's figures equal `results/v1-*/report.json`), failing on the `pending live run` cells. Then fill the README results table in `F/README.md` from the two `report.json` files and set `F/metadata.json` `estimated_time` from the runs. The figures match the reports exactly (spec US3 scenario 5). Commit in `W`.
- [X] T045 [US3] Draft reply for #529 in `S/specs/015-retrieval-benchmark/evidence/issue-529-draft.md` (FR-018, quickstart V11), based on T043. **Nothing is posted.** Show it to the owner for approval of the wording.

**Checkpoint**: all three stories are done; the gates follow.

---

## Phase 6: Gates and landing (integrator)

- [X] T046 [P] `F/metadata.json` validates against `W/.github/metadata.schema.json`.
- [X] T047 [P] `npx markdownlint-cli2 --config .github/.markdownlint.jsonc "recipes/retrieval-benchmark/**/*.md"` in `W`. If Danny's `BENCHMARK.md` fails a rule, **do not edit it** (FR-002): add a markdownlint ignore for that one file only if the gate allows one, otherwise record the finding for the owner.
- [X] T048 [P] README check of `F/README.md`: Prerequisites, numbered steps, Expected Outcome, results table, credit and #529 link; every relative link resolves in `W`.
- [X] T049 [P] Scan `F` for secrets (`live_run.py scan --run-dir` on each `results/` directory plus a repo-wide grep for key shapes), binaries over 1 MB, profanity and fork-only files. Then run the OB1 gate's review checks locally with the upstream title, per the [fork-feature-pipeline] recipe (`CHANGED_FILES=$(git diff --name-only upstream/main...HEAD)`).
- [X] T050 [P] Fork-ci preview from `W`'s root: `node /Users/mfelker/Projects/ob1/.fork/ci/bin/run-folder.mjs --path recipes/retrieval-benchmark --mode strict --origin fork --out "$TMPDIR/rb-r.json"`. The python runtime passes, with no network.
- [X] T051 **Cold-context TDD audit**: launch a fresh Opus agent with no conversation context to run `/speckit-tdd-verify` in `S`. It writes `S/specs/015-retrieval-benchmark/tdd/verification.md` with PASS or PASS_WITH_GAPS (Quality Gate 1). The live-only criteria (SC-002, SC-003, the live half of SC-004 and SC-005) are named for an owner ruling. Remediation tasks are appended as a new phase and done before T053. The stop rule follows [cap-tdd-audit-rounds]: after about two rounds of test gaps only, propose owner closure.
- [X] T052 Scope check: `git -C W diff --stat upstream/main...HEAD` lists only `recipes/retrieval-benchmark/`, with no `specs/`, `.specify/` or `.fork/` (Principle V, quickstart V12).
- [X] T053 **Fork landing, asking the owner before each push or PR**:
  1. Check `git log origin/main..main` in the main checkout first, so that fork `main` doesn't diverge ([fork-main-divergence-before-pr-merge]).
  2. `git -C W push -u origin contrib/mfelker/retrieval-benchmark`.
  3. `gh pr create -R mfelker/OB1 --base main --head contrib/mfelker/retrieval-benchmark --title "[recipes] Retrieval benchmark (fork landing)"`. The body follows `W/.github/PULL_REQUEST_TEMPLATE.md` and ends with the "Generated with Claude Code" line only.
  4. Owner-only, in their own terminal: `node .fork/ci/bin/feature.mjs land 015-retrieval-benchmark` (phase 1 merges the spec branch), push `main`, the **owner** merges the fork PR with `--merge` once `fork-ci-verdict` and `OB1 Review` are green, then `land` again (phase 2 writes the status and the ledger row).

---

## Phase 8: TDD remediation (from the T051 cold audit, verdict FAIL)

**Purpose**: clear the findings in `tdd/verification.md` before the fork landing (T053). T062–T066 are required, and T064 must land before T055. The integrator runs these in `W`, test-first, and proves every mutant on a scratch copy.

- [X] T062 [Finding 1, HIGH] Pin cleanup's one-row boundary (`F/harness/ops.py:23`, `F/tests/test_ops.py:61-67`). Add a U71 case, or a new row, where the count after the delete is exactly 1, and assert `Stop` naming `wipe`. Remove the unread `6` from `counts=(25, 6)`. Prove: on a scratch copy, `if remaining != 0:` → `if remaining > 1:` fails `-k "test_U71_"`; then the suite gives 163+ passed.
- [X] T063 [Finding 2, HIGH] Pin scan recursion (`F/harness/ops.py:57`, `F/tests/test_ops.py` U78–U82). Add a test with a credential value in `sub/dir/leak.json` that `scan` must report. Prove: on a scratch copy, `rglob("*")` → `glob("*")` fails the new test.
- [X] T064 [Finding 3, HIGH] Correct the `@5` edge claim. Append a correction entry to `S/specs/015-retrieval-benchmark/tdd/cycle-log.md` (append-only; it amends line 84). The mutant survives `test_frozen_reference_and_sample_report` alone, but `test_returned_order_overrides_scores_and_keeps_cutoff` (`test_score.py:52-53`) kills it. Rewrite or remove item 2 of `S/specs/015-retrieval-benchmark/evidence/issue-529-draft.md:28`, and get the owner's approval of the new wording again before T055. Prove: on a scratch copy, `rank <= 5` → `rank < 5`, then `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider test_score.py` → `1 failed, 11 passed`.
- [X] T065 [Finding 4, HIGH] Make U119 assert unconditionally (`F/tests/test_pipeline.py:604-609`). Assert the case-id list equals the questions order, then compare the whole `cases` list to one expected list with no `if`. Prove: on a scratch copy, filtering error cases out of `observations["cases"]` in `harness/pipeline.py` fails `-k "test_U119_"`.
- [X] T066 [Finding 5, HIGH] Use literal headline lines in U123 and U133 (`F/tests/test_pipeline.py:690-691`, `F/tests/test_cli.py:165-166`). Prove: `grep -n '%g/%d' tests/` is empty, both tests assert `recall_at_5: 5.5/7` (and the other three lines) literally, and `-k "test_U123_ or test_U133_"` passes.
- [X] T067 [Finding 6, MED] Extend U131 (`F/tests/test_cli.py:123-133`) to `cleanup` and `wipe` with `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` unset: exit 1, one stderr line naming the variable, no request. Prove: on a scratch copy, emptying the `cleanup` row at `live_run.py:84` fails `-k "test_U131_"`.
- [X] T068 [Finding 7, MED] Make U123's dimensions check exact (`F/tests/test_pipeline.py:687,692-693`). Assert the line `- embedding model: <model> (384 dimensions)`, and optionally use counter-based IDs in `F/tests/helpers/fake_brain.py:75`. Prove: on a scratch copy, removing the dimensions from `_provenance_md` fails `-k "test_U123_"` on every run (run it 20 times).
- [X] T069 [Finding 8, MED] Remove U83's dead `capsys` assertion (`F/tests/test_ops.py:186-194`), or move the check to `live_run.main(["scan", …])` with exact stdout. Prove: `-k "test_U83_"` passes, and a scratch mutant printing matched text in `live_run.py:95-96` fails the CLI-level check.
- [X] T070 [Findings 9–14, 16–18, MED/LOW, owner may defer] Optional test hygiene, no behavior change:
  - test_http.py: release the slow handler with a `threading.Event`, and set `poll_interval`.
  - Replace `FakeRest` with the `fake_brain` helper.
  - Guard the U129 loops with a length assertion.
  - Parametrize the scenario loops.
  - Exact phrases instead of single-digit `in` checks.
  - Factor out `Harness`/`Cli` and the repeated transforms.
  - Remove the unused imports.
  - Add a two-part-key case for `rest.py:21`.

  Prove: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider` stays green, with the same or a higher count.

---

## Phase 7: Post-merge recording

**Purpose**: work after the fork merge. `feature.mjs land` does not count open tasks under this heading as pre-merge (spec 010, FR-017).

- [X] T054 **Upstream PR, after T053. Ask the owner first.** `gh pr create -R NateBJones-Projects/OB1 --head mfelker:contrib/mfelker/retrieval-benchmark --title "[recipes] Retrieval benchmark: Danny Mitchell's synthetic suite plus a live-run harness"`, linked to #529, with the body from `W/.github/PULL_REQUEST_TEMPLATE.md`, ending with the "Generated with Claude Code" line only. Update the ledger row in `.fork/staged-prs.md`.
- [X] T055 Post the approved #529 reply (T045) only with the owner's go-ahead, and invite Danny to review the upstream PR. Done 2026-12-04: [reply posted](https://github.com/NateBJones-Projects/OB1/issues/529#issuecomment-7423349731), Danny invited to review #541.
- [X] T056 Confirm the push run's `fork-ci-verdict` and "Spec Status check" pass on fork `main`. Both passed on the landing merge `3ef3a12b` (run 47414699592) and on the latest `main`, `a47c6723` (run 49611189857).
- [ ] T057 Cleanup: after T053 merges, remove the `rb-*` worktrees and branches (each checked clean and merged first), the scratch checkouts and env files, and the scratch 006 stack with its volumes. Keep the spare Cloud project unless the owner says otherwise. After the upstream PR merges or closes, remove `W` and its local branch, and reconcile the ledger. Progress: the `rb-*` worktrees and branches, the scratch 006 stack and `selfhosted.env` are gone; the Cloud project and `cloud.env` are kept (owner). Open until #541 merges or closes (approved 2026-12-16 UTC, merge waiting on upstream #559).

---

## Success criteria coverage

| Criterion | Tasks |
|-----------|-------|
| SC-001 offline scorer equals `sample-report.json`; Danny's tests pass | T003, T012, T013 |
| SC-002 Cloud 7/7, 7/7, 3/3 (blocking); decisions reported | T038, T039 |
| SC-003 self-hosted 19/19 map, scorable report | T040 |
| SC-004 one command, empty brain to observations | T009, T024–T031, T035, T038 |
| SC-005 no credential in any file or artifact | T017, T018, T021, T030, T041, T049 |
| SC-006 CI passes with no network | T010, T014 (loopback only), T050 |

| Requirement | Tasks |
|-------------|-------|
| FR-001, FR-003 | T003, T022, T023 |
| FR-002, FR-019, FR-022 | T004–T006, T047 |
| FR-004, FR-011 | T024 |
| FR-005 | T025 |
| FR-006, FR-007 | T015, T026 |
| FR-008, FR-025 | T017, T027 |
| FR-009 | T027 |
| FR-010 | T028, T031 |
| FR-012 | T018, T021, T030 |
| FR-013 | T019 |
| FR-014 | T017, T038, T040 |
| FR-015, FR-016 | T036, T038, T040 |
| FR-017, FR-026 | T041, T042, T044 |
| FR-018 | T045, T055 |
| FR-020 | T010, T050 |
| FR-021 | T016 |
| FR-023 | T020 |
| FR-024 | T029 |

---

## Dependencies & Execution Order

### Phase and wave dependencies

- **Phase 1** (T001–T006) is strictly in order: the import, rename and extract commits must be the branch's first three code commits (plan "Commit order").
- **Phase 2** (T007–T011) depends on Phase 1. T011's questions 1–2 block the waves; 3–6 block T036.
- **US1** (T012–T013) depends only on Phase 1, and can run while wave 1 runs.
- **Wave 1** (C: T014–T017, O: T018–T021, D: T022–T023) starts after T010, all three in parallel.
- **Wave 2** (P: T024–T031) starts after C and O merge (T032), because the pipeline tests use the real clients over the fake transport.
- **US3** (T036–T045) starts after T035 and T058. T037 precedes every live run, T039 gates everything after it, and T040 uses T038's consumer settings.
- **Gates** (T046–T052) follow US3; T051's remediation precedes T053.
- **Post-merge** (T054–T057) follows T053.

### Within each stream

- Tests are written first and fail for the right reason, recorded in `cycle-log.d/<stream>.md`.
- One behavior per commit, green at every commit.

### Parallel Opportunities

- Wave 1's three streams run at once, in separate worktrees.
- T012 (BASELINE mutants) runs in the integrator while wave 1 runs.
- The gate checks T046–T050 can run together.

## Parallel Example: Wave 1

```text
Agent (sonnet): "Stream C, worktree /Users/mfelker/Projects/ob1/.worktrees/rb-clients, tasks T014–T017"
Agent (sonnet): "Stream O, worktree /Users/mfelker/Projects/ob1/.worktrees/rb-ops, tasks T018–T021"
Agent (sonnet): "Stream D, worktree /Users/mfelker/Projects/ob1/.worktrees/rb-docs, tasks T022–T023"
```

Launch all three in one message, after T010 and T011 questions 1–2.

## Implementation Strategy

### MVP (User Story 1)

Phase 1 plus T012–T013: Danny's suite, imported faithfully, scored offline, and pinned. On its own it is a reviewable upstream contribution.

### Incremental delivery

1. US1: the import and the BASELINE mutants.
2. US2: the harness against fakes (waves 1 and 2).
3. US3: the live adapter check, then Cloud (which can block landing), then self-hosted.
4. Gates, the audit and the fork landing.
5. The upstream PR and the #529 reply, each with the owner's approval.

## Notes

- Ask the owner before any push, PR, deploy, `wipe` against a real brain, or comment on #529.
- `wipe` is the only all-rows delete, and only the owner types its confirmation.
- Never edit a frozen file. If a gate flags one, record it for the owner.
