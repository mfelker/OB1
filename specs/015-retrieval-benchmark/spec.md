# Feature Specification: Retrieval benchmark (Danny Mitchell's synthetic suite plus a live-run harness)

**Feature Branch**: `contrib/mfelker/retrieval-benchmark`

**Created**: 2026-12-02

**Status**: Landed 2026-12-04 via fork PR #41

**Input**: User description: "Spec 015 retrieval-benchmark (lane: upstream, like spec 007). Source: upstream issue NateBJones-Projects/OB1#529, Danny Mitchell's open-brain-retrieval-v1.zip (MIT). Owner decisions: (1) ahead of fork issues #39/#40; (2) import the ZIP unchanged as the first commit in the code worktree (recipes/retrieval-benchmark/), keep his LICENSE/copyright, Co-authored-by credit, mark his scorer + tests BASELINE; (3) v1 live run covers BOTH Supabase Cloud (text-embedding-3-small, reproduce his 7/7, 10/10) and self-hosted spec 006 (Qwen3 via Ollama). New work to TDD: a live-run harness automating the README's manual steps (load corpus, MCP search, verify ID map, fixed-prompt consumer ob1-consumer-v1, write --observations JSON). CI runs only the scorer and its tests. Not overlapping upstream #298. Follow the fork feature pipeline; ask open questions one at a time. Do not post on #529 without approval."

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | upstream-bound feature |
| **Branch** | `contrib/mfelker/retrieval-benchmark` (code worktree `/Users/mfelker/Projects/ob1/.worktrees/contrib-retrieval-benchmark`) |
| **Base** | `upstream/main` (`238df6ce` at reservation) |
| **Category** | recipes |
| **Contribution folder** | `recipes/retrieval-benchmark/` (new) |
| **Upstream PR** | to be opened after the fork landing; linked to upstream issue #529 |
| **Requires** | A working core Open Brain (`docs/01-getting-started.md`) that the operator can empty and refill, reached through its remote MCP URL, plus its Supabase URL and service-role key; Python 3.10+; for the live run, an OpenRouter key for the fixed-prompt consumer model |

## Clarifications

### Session 2026-12-02 (decided before specify)

- Q: Where does this sit in the queue? → A: Ahead of fork issues #39 and #40.
- Q: How does Danny's work enter the repo? → A: Option B. We import his ZIP ourselves, unchanged, as the first commit on the code branch, with his `LICENSE` and copyright line kept and a `Co-authored-by` trailer crediting him. His scorer, its tests and the frozen fixtures are a frozen import: never edited by this feature (see the BASELINE terminology answer below). We do not stage a PR from him.
- Q: Which backends does the v1 live run cover? → A: Both. Supabase Cloud with `text-embedding-3-small` (Danny's model, to reproduce his result) and spec 006's self-hosted stack with Qwen3 embeddings through Ollama (the comparison he asked for).
- Q: What does continuous integration run? → A: Only offline checks. It never makes a live run. → Superseded by "What does CI run?" (refined): Danny's scorer tests plus the harness's offline tests.
- Q: Does this overlap upstream work? → A: No. #298 compares exact and indexed recall latency for the local agent-memory path. Open PR #354 (recall quality eval harness) diffs `match_thoughts` output against its own earlier snapshot through `psql`. It has no judged answers, no MCP path and no consumer decisions. Both are adjacent, not duplicates.
- Q: Which model is the fixed-prompt consumer `ob1-consumer-v1`? → A: One Claude model for both v1 runs, reached through OpenRouter, so later runs can swap in other consumer models (several runs, one model each).
- Q: Which Cloud brain does the v1 Cloud run use? → A: An existing spare project, not production and not a new one, emptied for the run after the owner confirms it holds nothing needed.
- Q: How does the harness reach the database for the export, the empty check and cleanup? → A: Through the brain's Supabase REST API with the service-role key, on both Cloud and self-hosted.
- Q: What does CI run? → A: Danny's scorer tests plus the harness's offline tests (fakes only, no credentials, no network); never a live run.
- Q: What happens to Danny's `verify_mapping.py`, which ships only as a code block in his README? → A: Save it verbatim as `verify_mapping.py`, keep it as part of the frozen import, and have the harness run it rather than reimplement its checks.
- Q: How do Danny's README and the recipe README live together? → A: After the import, rename his `README.md` to `BENCHMARK.md` unchanged (a git rename), and add a new contract `README.md` that links to it.
- Q: What if the Cloud run doesn't reproduce Danny's numbers? → A: A recall or abstention miss blocks landing until it is explained; a decisions-only miss is reported and does not block.
- Q: Do the raw captures get committed with the evidence? → A: Yes. The whole run directory is committed under `evidence/{cloud,selfhosted}/`, after the credential scan, so anyone can re-hash it against the observations.
- Q: Who empties the spare Cloud project before the first run? → A: The harness, through an explicit wipe step that deletes all existing rows only after the operator types the project ref to confirm.
- Q: What happens to the loaded rows when a run stops partway? → A: They stay in place for diagnosis; the harness says so and points the operator to the wipe step.
- Q: How much of each consumer reply is recorded? → A: The full input, the reply's message text, the served model, the provider name and token usage; for an error, only `error.message`.
- Q: Do the v1 results ship in the upstream recipe, or only on the fork? → A: In the recipe too: the two run directories as `results/v1-cloud/` and `results/v1-selfhosted/`, with a short results table in the README.
- Q: May we comment on #529? → A: Only with wording the owner has approved.
- Q: What does "BASELINE" mean in this spec? → A: Two terms. "Frozen import" names the files that must stay byte-identical (FR-002's check). `BASELINE` keeps the TDD tooling's meaning only: a test-list row for one of Danny's test behaviors, green against untouched code, ticked only with a recorded killed mutant of `score.py`.

### Session 2026-12-03 (implementation, T011)

- Q: Streams or one sequential loop for the build? → A: Sonnet subagent streams (owner: "via sonnet subagents"), as tasks.md plans: C, O and D in wave 1, P in wave 2, with the main session as integrator.
- Q: Does `run` keep an explicit `--target cloud|selfhosted`, or derive it from `SUPABASE_URL`? → A: Keep it explicit. A host rule would misclassify custom domains; the target is recorded in `run.json` as given.
- Q: Which spare Cloud project does the v1 Cloud run use? → A: `ob1-selfhosted-llm-test` (kept after spec 007). The owner confirms its 007 test thoughts are disposable; the typed-confirm `wipe` removes them (007's attachment tables and bucket stay).
- Q: Which pinned consumer model is `ob1-consumer-v1` for both v1 runs? → A: `anthropic/claude-sonnet-5.5` through OpenRouter, settings `{"max_tokens": 32}` (no sampling knobs; these models don't accept `temperature`).
- Q (2026-12-04, after the first Cloud run stopped): Which consumer replaces Sonnet 5.5, which never returns a bare label (it appends "— reason" to Danny's verbatim prompt, and OpenRouter refuses to turn its reasoning off)? → A: `anthropic/claude-haiku-5.5` with settings `{"max_tokens": 32, "reasoning": {"enabled": false}}` for both v1 runs (FR-014). FR-008's exact-label rule and the prompt stay unchanged. The stopped run is kept in `evidence/cloud/stopped-sonnet-5.5/`.
- Q (2026-12-04, after the first self-hosted run stopped on `c-exact`, where Haiku gave the label and then an explanation): how should both v1 runs handle it? → A: add `"stop": ["\n"]`, so both v1 runs use `anthropic/claude-haiku-5.5` with `{"max_tokens": 32, "reasoning": {"enabled": false}, "stop": ["\n"]}`. Cloud reran with identical metrics (`evidence/cloud/README.md` attempt 3).
- Q: Where does the scratch spec 006 stack run? → A: On this Mac (Docker plus the local Ollama), with its own Compose project name, removed with `down -v` after the run. Embeddings: `qwen3-embedding:4b` at `dimensions: 1536`.
- Q: Which commit is the Cloud backend under test? → A: `upstream/main` `238df6cefd307745d1fe49d10b96797903bf25ac` (`238df6ce`), upstream's `server/` deployed to the spare project.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Score the shipped contract observations offline (Priority: P1)

A contributor checks out the recipe and runs Danny's scorer with no backend and no credentials. They get his published reference result: recall@5 5.5/7, recall@10 7/7, correct abstentions 2/3, the same as `sample-report.json`.

**Why this priority**: this is Danny's work as he shipped it. It proves the import is faithful, and every later run depends on the scorer.

**Independent Test**: run the scorer and its tests from a clean checkout of the recipe folder; compare the output with `sample-report.json`.

**Acceptance Scenarios**:

1. **Given** a clean checkout of the recipe folder, **When** the contributor runs the scorer with no arguments, **Then** the printed report equals `sample-report.json`.
2. **Given** the same checkout, **When** the scorer's test suite runs, **Then** every test passes.
3. **Given** the first commit on the code branch, **When** its files are compared with the ZIP Danny posted, **Then** they are byte-identical, and the commit credits him as co-author.

---

### User Story 2 - Run the benchmark live against one Open Brain with a single command (Priority: P1)

An operator points the harness at a disposable Open Brain (its MCP URL and access key) and a consumer model. The harness does the README's manual procedure end to end: it loads exactly the 19 corpus texts, exports and verifies the 19/19 backend ID map, calls `search` once per question, asks the fixed-prompt consumer `ob1-consumer-v1` for each decision, and writes an observations file. The scorer accepts that file, and its report is the run's result.

**Why this priority**: this is the new work. Today the procedure is a page of manual steps where a single slip, such as a stale row, a missed case or judgments read too early, silently spoils the result.

**Independent Test**: run the harness against fakes for the brain and the consumer. Check the observations file, the raw capture and the verified map it writes, and that the scorer accepts the output.

**Acceptance Scenarios**:

1. **Given** an empty disposable brain, **When** the harness runs, **Then** it stores exactly the 19 corpus texts, verifies 19/19 IDs, calls `search` 10 times with only the question text, and writes an observations file that the scorer accepts with `provenance.kind` `observed_rankings`.
2. **Given** a brain that already holds rows, **When** the harness starts, **Then** it stops before writing anything and says why.
3. **Given** a `search` call that fails, **When** the harness records that case, **Then** the case has `status: "error"`, empty results and a null outcome, the raw error is kept in the capture, and the consumer is not called for it.
4. **Given** a `search` call that succeeds with no rows, **When** the harness records that case, **Then** the case is `ok` with empty results, and the consumer is still asked, with an empty evidence array.
5. **Given** a result ID that is not in the verified map, or a repeated ID, or more than 10 rows, **When** the harness builds the observations, **Then** it stops before writing the observations file and keeps the raw capture for diagnosis.
6. **Given** a consumer reply that is not exactly one valid label, **When** the harness records it, **Then** it keeps the reply and stops before writing the observations file.
7. **Given** a completed run, **When** the operator opens the run directory, **Then** it holds the raw capture, the verified map, the consumer record (identity, version, prompt version, settings, exact inputs and replies), and the observations file. The `capture_sha256` and `mapping_sha256` in the observations file match those files, and `backend_revision` is the 40-character commit of the backend under test.
8. **Given** a completed run, **When** the operator runs cleanup, **Then** exactly the rows whose IDs are in the run's verified map are deleted through the REST API, and the brain holds zero thoughts again (FR-013, FR-021).
9. **Given** a brain holding 5 existing thoughts (example), **When** the operator runs the wipe step and types a different identifier, **Then** nothing is deleted; **When** they type the shown identifier exactly, **Then** all 5 are deleted and a benchmark run may start (FR-023).
10. **Given** a run that stops because the exact-text join fails, **When** the harness exits, **Then** all 19 loaded rows are still in the brain, the message names the wipe step, and no observations file exists (FR-024).

---

### User Story 3 - Publish the Cloud and self-hosted v1 results (Priority: P2)

The owner runs the harness once on Supabase Cloud with `text-embedding-3-small` and once on spec 006's self-hosted stack with Qwen3 embeddings. Both runs go through the same consumer. The results, their provenance, and how they compare with Danny's run are saved as evidence. A draft reply for #529 waits for the owner's approval.

**Why this priority**: it answers Danny's question, but it needs Stories 1 and 2 first.

**Independent Test**: the two evidence folders exist, each with a scorer report made from that run's own observations file, and the comparison names any difference from Danny's figures.

**Acceptance Scenarios**:

1. **Given** the Cloud run, **When** its observations are scored, **Then** the report shows recall@5 7/7, recall@10 7/7 and correct abstentions 3/3; otherwise the feature does not land until the evidence explains each difference.
2. **Given** the self-hosted run, **When** its observations are scored, **Then** the report and its provenance (embedding model, dimensions, backend revision, consumer identity) are recorded next to the Cloud result, and re-hashing the committed capture and map gives the digests in that run's observations file.
3. **Given** both results, **When** the draft reply for #529 is written, **Then** it is saved as a file for the owner, and nothing is posted upstream without the owner's approval.
4. **Given** a Cloud run whose only difference from Danny is in decisions (for example 9/10), **When** the evidence is written, **Then** it names the differing case and the consumer's label, and landing is not blocked.
5. **Given** both committed run directories, **When** the recipe folder is compared with the evidence, **Then** `results/v1-cloud/` and `results/v1-selfhosted/` match their evidence copies byte for byte, and the README's results table shows the same figures as their scorer reports (FR-026).

### Edge Cases

- The brain is not empty when the run starts (refused by FR-004), or it changes during the run so the export does not hold exactly 19 rows: `verify_mapping.py` fails and the run stops (FR-005, FR-024).
- Capture stores text that differs from the fixture, for example trimmed whitespace or changed Unicode. The exact-text join then fails, and the run stops instead of guessing.
- A duplicate pair (`r-delivery-a`, `r-delivery-b`) both come back: both stay in their ranked slots.
- A successful search with no matches returns `{"results":[]}` (VP-001). It is an `ok` case with empty results, not an error.
- A transport failure, a timeout, or an `isError` result on one case: the other cases still run, and the failed case is scored as an error.
- The consumer adds words around the label, or returns a label in a different case: not an exact label, so the run stops (FR-008, FR-024).
- The run directory already holds a verified map (Danny's procedure writes it in exclusive mode): the harness refuses to reuse it.
- The operator's access key or provider key must never appear in the capture, the consumer record, logs or evidence.
- The frozen fixtures were edited: the suite fingerprints no longer match, and the scorer rejects the observations.

## Requirements *(mandatory)*

### Functional Requirements

**Import and baseline**

- **FR-001**: The first commit on the code branch MUST add the nine files from Danny's ZIP (`LICENSE`, `README.md`, `score.py`, `test_score.py`, `sample-report.json`, `fixtures/*.json`) under `recipes/retrieval-benchmark/` byte-for-byte unchanged, with a `Co-authored-by` trailer for Danny Mitchell. The ZIP's SHA-256 (`ee89358d…094054`) MUST be recorded in the commit message.
- **FR-002**: `score.py`, `test_score.py`, `sample-report.json`, the three frozen fixture files and `verify_mapping.py` (FR-022) and `BENCHMARK.md` (FR-019) MUST stay unchanged for the life of this feature (the frozen import). A check MUST fail if any of them differs from the imported or extracted bytes.
- **FR-003**: Danny's `LICENSE` (MIT, copyright Danny Mitchell) MUST stay in the folder, and the README MUST credit him and link #529.

**Live-run harness**

- **FR-004**: The harness MUST refuse to run unless the target brain holds zero thoughts at the start, and MUST then load exactly the 19 texts of `fixtures/corpus.json` through the brain's normal capture path. Capture returns no backend IDs (VP-002), so the IDs come only from the export (FR-005).
- **FR-005**: The harness MUST export the whole collection (ID and full text) as a `stored-rows.json` in the shape Danny's README defines, run `verify_mapping.py` (FR-022) on it, and stop unless that script succeeds and writes `verified-map.json` (19/19 one-to-one by exact full text). The harness MUST NOT build or alter the map itself.
- **FR-006**: The harness MUST call the MCP `search` tool once per question, in `fixtures/questions.json` order, passing only `query` with the unmodified question text, and MUST record for each case the request, the raw response or error (with `isError` when present) and the returned order.
- **FR-007**: The harness MUST NOT read `fixtures/judgments.json`, and MUST NOT pass titles, fixture labels or judgments to the consumer.
- **FR-008**: For each successful case the harness MUST send the consumer the verbatim `ob1-consumer-v1` prompt with an input of `question` plus `evidence` (full verified texts in returned order; empty array when there are no rows). It MUST accept only an exact `supported` or `insufficient_evidence` label. It MUST record the consumer's identity, version, prompt version, settings and every exact input and reply (as FR-025 defines) in a file separate from the retrieval capture, before any scoring.
- **FR-009**: The harness MUST translate every returned backend ID through the verified map, keeping every position. It MUST stop before writing observations if an ID is unknown or repeated, a list exceeds 10 rows, or a case is missing.
- **FR-010**: The harness MUST write an observations file that satisfies the scorer's `schema_version` 1 contract: `suite_fingerprints` copied from the contract input, `settings` `{"limit": 10, "threshold": 0.50, "filter": {}}`, `provenance` with kind `observed_rankings`, `backend_revision`, `capture_sha256` and `mapping_sha256`, and exactly one entry per case.
- **FR-011**: Every run MUST write into a fresh run directory and refuse to overwrite an existing run's files.
- **FR-012**: Credentials MUST come from environment variables or mode-600 files, and MUST NOT be written to any run artifact, log line or evidence file.
- **FR-013**: After a run, the harness MUST be able to put the target brain back to empty so the next run starts clean. It deletes only the rows whose IDs are in the run's verified map, never an unqualified delete (constitution Principle I).
- **FR-014**: The consumer MUST be reached through OpenRouter, with the model given by the operator for each run. Both v1 runs (Cloud and self-hosted) MUST use one pinned Claude model with the same settings, so retrieval is the only difference between them. Further runs with other consumer models MUST be possible without code changes, and each run MUST record the model ID OpenRouter actually served.

**Live runs and reporting**

- **FR-015**: The v1 Cloud run MUST use an existing spare (non-production) Supabase Cloud project, with its core MCP server deployed from the backend revision under test and `text-embedding-3-small` embeddings. The owner confirms the project holds nothing needed before it is emptied; the harness's zero-thoughts check (FR-004) still guards the start.
- **FR-016**: The v1 self-hosted run MUST use a scratch spec 006 stack with Qwen3 embeddings through Ollama, and record the model name and embedding dimensions.
- **FR-017**: Each live run's whole run directory (raw capture, collection export, verified map, consumer record, observations file and scorer report) plus a provenance summary MUST be committed under `evidence/{cloud,selfhosted}/`, but only after the credential scan (SC-005) finds nothing. The committed `capture_sha256` and `mapping_sha256` MUST match the committed files.
- **FR-018**: A draft reply for #529 comparing both runs with Danny's MUST be saved for the owner. Nothing is posted upstream without the owner's approval.

**Recipe contract and CI**

- **FR-019**: The folder MUST meet the recipe contract: a `README.md` with Prerequisites, numbered Steps and Expected Outcome, and a valid `metadata.json`. Danny's README MUST be kept byte-for-byte as `BENCHMARK.md`, renamed from his `README.md` in a commit after the import, and the new `README.md` MUST link to it.
- **FR-020**: Continuous integration MUST run Danny's tests and the harness's offline tests, and MUST NOT need credentials or contact any backend or model.

**Added during clarification**

- **FR-021**: The harness MUST use the brain's Supabase REST API, authenticated with the service-role key, for the zero-thoughts check (FR-004), the export (FR-005) and the cleanup (FR-013), and the MCP URL and access key for capture and `search`. The service-role key is a credential under FR-012.
- **FR-022**: A commit after the unchanged import MUST add `verify_mapping.py` to the folder, byte-for-byte the code block from Danny's README, credited to him. It is part of the frozen import (FR-002).
- **FR-023**: The harness MUST offer a separate, explicitly invoked wipe step that never runs as part of a benchmark run. It shows the target's identifier (the Cloud project ref, or the self-hosted API host) and its current thought count, and deletes every existing thought through the REST API only after the operator types that identifier exactly. Any other input deletes nothing. The delete MUST carry an explicit filter, never an unqualified delete.
- **FR-024**: When a run stops after loading, at any stop condition, the harness MUST NOT delete anything. It reports that the loaded rows remain and names the wipe step (FR-023) as the way back to empty.
- **FR-025**: For each consumer call, the consumer record MUST hold the exact input, the reply's message text exactly as returned, the served model, the provider name and token usage. For a failed call it MUST hold only the error's `message`. It MUST NOT hold the raw HTTP response body, generation IDs or request headers.
- **FR-026**: The two committed v1 run directories (FR-017) MUST also ship in the recipe as `results/v1-cloud/` and `results/v1-selfhosted/`, byte-identical to the evidence copies, and the recipe README MUST carry a short table comparing both with Danny's published run.

### Key Entities

- **Frozen suite**: corpus (19 records), questions (10 cases), judgments (10). Each is bound by a SHA-256 fingerprint.
- **Run directory**: one live run's artifacts: raw capture, collection export, verified map, consumer record, observations file, and scorer report.
- **Verified map**: 19 rows of fixture ID, backend ID and text SHA-256, written once and only after every check passes.
- **Raw capture**: per case, the `search` request, the raw response or error, and the returned order; plus the backend revision, effective settings and capture time.
- **Consumer record**: consumer identity and version, prompt version (`ob1-consumer-v1`), settings, and per case the exact input, the reply's message text, served model, provider, token usage and the parsed label (FR-025).
- **Observations file**: the scorer's `--observations` input, schema version 1.
- **Evidence**: per backend, the whole run directory plus a provenance summary, committed to the spec folder.

### README Contract *(mandatory for new contribution folders)*

- **Prerequisites**: a disposable Open Brain (Cloud or self-hosted) reached by its MCP URL and access key; its Supabase URL and service-role key for the export and cleanup; Python 3.10+; an OpenRouter key for the consumer model.
- **Steps**: (1) run the scorer offline to check the install; (2) set the environment; (3) run the harness on the empty brain; (4) score the observations; (5) empty the brain again.
- **Expected outcome**: a scorer report from your own brain next to the published reference; offline, the report equals `sample-report.json`. A results table shows the v1 Cloud and self-hosted runs (FR-026) next to Danny's.
- **Links**: upstream #529; Danny's original README as `BENCHMARK.md`; `docs/01-getting-started.md`.

### Testing Requirements *(mandatory)*

- **Runner**: pytest. It also runs Danny's `unittest` suite unchanged.
- **Lane rule**: red-green-refactor for every harness behavior. Danny's scorer and tests are a frozen import, not written test-first. Each behavior his `test_score.py` covers becomes a test-list row in state `BASELINE` (the TDD tooling's meaning), and it is ticked only when a mutant of a copy of `score.py` that the test kills is recorded in the cycle log. The other frozen files (`sample-report.json`, the fixtures, `verify_mapping.py`, `BENCHMARK.md`) are covered by FR-002's byte check, not by test-list rows.
- **Behaviors that MUST have tests** (fakes for the brain and the consumer; no live credentials): non-empty brain refusal (FR-004), the export shape, running `verify_mapping.py` and stopping when it fails (FR-005), the search call shape and the error versus empty distinction (FR-006), the judgments never being read (FR-007), the consumer input, label parsing and stop (FR-008), ID translation and its stops (FR-009), the observations file accepted by the real scorer (FR-010), fresh run directory (FR-011), no secret in any artifact (FR-012), cleanup scope (FR-013), the wipe step's typed confirmation (FR-023), no delete on a stop (FR-024), the consumer record's fields and the absence of raw bodies (FR-025), and the baseline fingerprint check (FR-002).

## Out of Scope and Limitations

- **OS-001**: Only Supabase-based brains (Cloud or spec 006 self-hosted) are supported, because the export, cleanup and wipe use the Supabase REST API (FR-021). Other backends cannot run the harness unchanged.
- **OS-002**: A failed `search` call is not retried; it is scored as an error case, as Danny's procedure defines (FR-006).
- **OS-003**: Undecided (not asked): which Claude model and which consumer settings (for example temperature) the v1 runs pin. They are chosen at run time and recorded (FR-014); no stated goal depends on a particular choice.

## Verified Premises

- **VP-001**: Both backends expose an MCP `search` tool that takes only `query`, applies threshold 0.5 and at most 10 matches itself, and returns `{"results":[{"id","title","url"}]}`. No numeric score is returned, an empty match returns `{"results":[]}`, and a failure returns error text with `isError: true` (`server/index.ts:110` on `upstream/main`; `integrations/self-hosted-llm-mcp/lib/tools.ts:50` on fork `main`).
- **VP-002**: `capture_thought` returns only a confirmation text (`Captured as …`) with no thought ID on either backend, so there are no capture receipts to check against the map (same files).
- **VP-003**: No core MCP tool lists every thought with its ID (`list_thoughts` selects content, metadata and created_at only), and none deletes. Exporting the collection and putting the brain back to empty therefore need read and delete access to the brain's database (`server/index.ts`, `list_thoughts` handler).
- **VP-004**: The Cloud backend is upstream's `server/`, which hard-codes `openai/text-embedding-3-small` through OpenRouter. The self-hosted backend is spec 004's `integrations/self-hosted-llm-mcp/` on spec 006's stack, with embeddings configured by its `EMBEDDING_*` settings. The two backends share the `search` contract (VP-001) but are different server code.
- **VP-005**: Danny Mitchell's GitHub account is `dannymitchelldev` (id 170748958), so the import commit's trailer is `Co-authored-by: Danny Mitchell <170748958+dannymitchelldev@users.noreply.github.com>`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a clean checkout, the offline scorer reproduces `sample-report.json` exactly, and Danny's tests pass.
- **SC-002**: The Cloud v1 run scores recall@5 7/7, recall@10 7/7 and abstentions 3/3, matching Danny's run. Any miss there blocks landing until the evidence explains it. Decisions are reported against Danny's 10/10, and a decisions-only miss is recorded as a finding without blocking.
- **SC-003**: The self-hosted v1 run completes with a 19/19 verified map and a report the scorer accepts.
- **SC-004**: One command takes an operator from an empty brain to a scorable observations file, with no manual step between loading and scoring.
- **SC-005**: No credential appears in any committed file, run artifact or evidence (checked by a scan of each run directory).
- **SC-006**: Continuous integration passes with no network access to any brain or model.

## Assumptions

- Corpus texts are loaded through the brain's own capture tool, so embeddings are made the way real use makes them. Danny's README leaves the loading method open.
- The settings in the observations file are what the server applies (VP-001), not choices the harness makes.
- The harness is new code under the fork's TDD rule; the scorer stays the only scoring authority.
- The self-hosted run uses a scratch spec 006 stack (separate Compose project name, removed with its volumes after the run), never the owner's real brain.
- Upstream PR #354 and issue #298 stay separate; if either lands first, this recipe still stands alone.
