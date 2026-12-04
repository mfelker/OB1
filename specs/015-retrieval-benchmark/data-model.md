# Data model: Retrieval benchmark (spec 015)

Everything here is a file. The harness adds no database objects; it only reads and deletes rows of the existing `thoughts` table (Principle I).

## Frozen suite (imported, read-only)

| File | Shape | Bound by |
|------|-------|----------|
| `fixtures/corpus.json` | 19 × `{id, text, duplicate_group, …}` | `score.FROZEN["corpus"]` |
| `fixtures/questions.json` | 10 × `{case_id, question, category}` | `score.FROZEN["questions"]` |
| `fixtures/judgments.json` | 10 × judgment rows | `score.FROZEN["judgments"]`; **never opened by the harness** (FR-007) |

The harness reads only `corpus.json` (texts to load) and `questions.json` (queries, in order).

## Run directory

One per run, created fresh; the harness refuses an existing path (FR-011). It is written in this order, and a stop leaves the files written so far in place:

| # | File | Written when | Content |
|---|------|--------------|---------|
| 1 | `run.json` | start; rewritten once at the end | run metadata: harness version, start time (UTC), target kind (`cloud`/`selfhosted`) and identifier, MCP URL host (no key), backend revision, embedding model, consumer model, consumer settings, prompt version. The final rewrite adds `finished_at`, `status` (`complete` or `stopped`), `stop_reason` and `embedding_dimensions` (measured after loading, R6). It is the only file rewritten in place |
| 2 | `load.json` | after loading | per corpus record in order: fixture ID, the `capture_thought` result text or error (no backend IDs exist, VP-002) |
| 3 | `stored-rows.json` | after loading | REST export, `[{"id","content"}]` (R2) |
| 4 | `verified-map.json` | by `verify_mapping.py` only | 19 × `{fixture_id, backend_id, text_sha256}` |
| 5 | `capture.json` | after the 10 searches | raw capture (below) |
| 6 | `consumer.json` | after the consumer calls | consumer record (below) |
| 7 | `observations.json` | only if every check passed | scorer input, schema v1 |
| 8 | `report.json` | after scoring | `score.py --observations` stdout |
| 9 | `provenance.md` | after scoring | human summary: the run.json fields, digests, headline metrics |

### Raw capture (`capture.json`)

```text
{ backend_revision, settings: {limit:10, threshold:0.5, filter:{}}, captured_at, mcp_host,
  verified_map_sha256,
  cases: [ { case_id, request: {name:"search", arguments:{query}},
             outcome: "ok" | "error",
             response_text?: <tool text, verbatim>, is_error?: bool,
             error?: <JSON-RPC error object or transport message>,
             returned_ids: [backend id, …] } ] }   // 10, in questions.json order
```

### Consumer record (`consumer.json`)

```text
{ consumer: {provider:"openrouter", model_requested, settings}, prompt_version:"ob1-consumer-v1",
  prompt_sha256,
  cases: [ { case_id, skipped_reason?: "search_error",
             input?: {question, evidence:[text, …]},
             reply_text?, served_model?, provider?, usage?,   // FR-025
             error_message?, label?: "supported" | "insufficient_evidence" } ] }
```

It never holds raw HTTP bodies, generation IDs, headers or keys.

### Observations (`observations.json`)

The scorer's contract (Danny's README, "Format for supplied observations"), filled as follows:

- `schema_version`: `1`
- `suite_fingerprints`: copied from `fixtures/contract-observations.json`
- `settings`: `{"limit": 10, "threshold": 0.5, "filter": {}}`
- `provenance`: `{"kind": "observed_rankings", "backend_revision", "capture_sha256", "mapping_sha256"}`. The two digests are lowercase SHA-256 values of the exact bytes of `capture.json` and `verified-map.json`.
- `cases`: one per case. An `ok` case has `results: [{"record_id": <fixture id>}…]` in the returned order and `reported_outcome` set to the label. An `error` case has `results: []` and `reported_outcome: null`. No `score` is sent, because the server returns none (VP-001).

## Validation rules (stop before `observations.json`)

| Rule | Source |
|------|--------|
| brain count is 0 before loading | FR-004 |
| every one of the 19 captures succeeded | FR-004 (a partial load cannot verify) |
| `verify_mapping.py` exit 0 and `verified-map.json` present | FR-005 |
| every returned ID is in the map, with no repeats within a case and ≤ 10 rows | FR-009 |
| all 10 cases are present | FR-009 |
| every `ok` case has an exact label | FR-008 |

A stop writes a one-line reason to stderr, exits non-zero, deletes nothing, and names the `wipe` subcommand (FR-024).

## Target brain states

```text
empty ──run──▶ loaded(19) ──cleanup──▶ empty
  ▲                │ stop at any point
  │                ▼
  └──wipe (typed)── dirty (rows remain)
dirty ──run──▶ refused (FR-004)
```

## Evidence and results (after a live run)

- Fork: `specs/015-retrieval-benchmark/evidence/{cloud,selfhosted}/` holds the whole run directory, after `scan` passes (FR-017).
- Recipe: `recipes/retrieval-benchmark/results/v1-{cloud,selfhosted}/` holds a byte-identical copy (FR-026), and the README table is read from the two `report.json` files.
