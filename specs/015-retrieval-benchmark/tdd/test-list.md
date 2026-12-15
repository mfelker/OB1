---
feature: 015-retrieval-benchmark # spec-kit feature directory name
loop: outside-in # outside-in | inside-out
profile: .specify/memory/tdd-profile.md # stack profile the commands must read
spec_criteria: 24 # US1 scenarios 1–3, US2 1–10, US3 1–5 (18), plus SC-001 to SC-006 (6), overlapping; 18 automated A behaviors, 9 live rows (see "Live acceptance")
planned_at: 9281cec8 # short SHA the list was derived from (spec branch fork/spec-015-retrieval-benchmark)
updated_at: 9281cec8 # short SHA of the last change to this file
suite_baseline: green # empty: recipes/retrieval-benchmark/ doesn't exist yet (T003); `tdd.mjs suite` printed "empty baseline: folder does not exist yet" (exit 0) and 0 tests ran
---

# Test List: Retrieval benchmark (Danny Mitchell's synthetic suite plus a live-run harness)

## How this list keeps every red real

- **No acceptance runner** is in the profile (`acceptance: null`). The outer loop is an **integration test against the composed harness, not an end-to-end test**. It lives in `recipes/retrieval-benchmark/tests/test_acceptance.py` and drives `live_run.main(argv, deps)`, the real CLI entry point (contracts/cli.md). It uses the real clients over `tests/helpers/fake_transport.py`, with `fake_brain` (MCP and REST) and `fake_openrouter`, and runs the real `verify_mapping.py` and `score.py` as child processes (tasks T008–T009). Anything that needs a real brain or a real consumer is in **Live acceptance** below. Those rows are not on the loop.
- **Outer loop first**: T009 writes A4–A16 as skipped todo tests (`skipif(not RUN_TODO)`) and records each red with `RUN_TODO=1`. Stream P's flip task T031 removes each skip in the commit that makes it green. A1–A3 belong to the frozen import (T004, T006, T013), and A17–A18 to the shipped results (T042, T044).
- **Behavior ids prefix every test name**: `test_<id>_<words>` (for example `test_U16_http_error_status_is_a_response`). Streams select one test with `python3 -m pytest -q -k "test_<id>_" tests/`. The trailing `_` keeps `U1` from matching `U16`. A run that reports `no tests ran` or only `deselected` is never evidence.
- **Danny's tests are frozen.** The twelve `test_score.py` behaviors (U4–U15) are `kind: characterization`. Each is set to `BASELINE` only when T012 records a mutant of a **copy** of `score.py` that the test kills (spec Testing Requirements). They stay `PENDING` until then. A1 and A2 characterize the same frozen scorer through its command line and pytest, and follow the same rule. `F/score.py` is never edited (FR-002).
- **Order**: inner tables are grouped by the component file that owns them, in phase, wave and stream order (integrator, then C, O, then P, then integrator again). Each stream has a contiguous id range, and inside it the ids follow that stream's task order in `tasks.md`. No U id is shared by tasks of two different streams.
- **Both sides of a boundary** are separate rows. A rule with one tested side pins nothing.
- **Stream D (docs) has no U rows.** `README.md` and `metadata.json` are docs (constitution Principle IV exemption) and pass the documentation gates in T046–T048.
- **`kind: live` rows** (Live acceptance) are a fork convention for owner-gated runs, not a test tool. `/speckit-tdd-run` skips them, and they carry no task marker. Their tasks are ticked on evidence. As in spec 007, an audit counts a criterion covered only by them as a GAP, not HIGH.

## Trace ids

`traces` values are spec ids: `FR-…` and `SC-…`, scenarios as `US<story>.<scenario>` (for example `US2.3` is User Story 2, acceptance scenario 3), spec edge cases as `edge case "<words from the bullet>"`, research decisions as `R<n>`, and `OS-…`. Invariants recorded here:

- **INV-1**: no REST `DELETE` reaches `/rest/v1/thoughts` without a filter. Rationale: constitution Principle I ("no unqualified `DELETE`"), FR-013 and FR-023 ("never an unqualified delete"), research R4 ("Always filtered").
- **INV-2**: the harness imports only the Python standard library. Rationale: plan Technical Context ("none outside the standard library"; no `requirements.txt`), research R7 (fork CI installs only `pytest`) and R3 (an SDK was rejected for breaking stdlib-only).
- **INV-3**: `observations.json` holds exactly one entry per frozen case. Rationale: FR-009's "a case is missing" stop and FR-010's "exactly one entry per case". The harness always runs all ten searches, so a missing case cannot be produced through the entry point. U117 pins the count on every written file, and Danny's scorer rejects a short file (U14).

## Outer loop: acceptance behaviors

### User Story 1 (tasks T004, T006, T013)

Test files: `tests/test_frozen_import.py`, `tests/test_offline_scorer.py`.

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| A1 | With no arguments, `python3 -B score.py` from the folder prints JSON equal (parsed) to `sample-report.json`, and exits 0 | US1.1, SC-001 | characterization | BASELINE | `tests/test_offline_scorer.py::test_A1_default_score_run_prints_the_sample_report` |
| A2 | `python3 -m pytest -q test_score.py` from the folder root collects Danny's 12 unittest tests unchanged and reports `12 passed` | US1.2, SC-001, FR-020 | characterization | BASELINE | `tests/test_offline_scorer.py::test_A2_pytest_collects_and_passes_dannys_twelve_tests_unchanged` |
| A3 | Every imported file (`LICENSE`, `score.py`, `test_score.py`, `sample-report.json`, the four `fixtures/*.json`, and `BENCHMARK.md` pinned to the ZIP's `README.md`) has the SHA-256 it had in the ZIP | US1.3, FR-001, FR-002, FR-019 | example | DONE | `tests/test_frozen_import.py::test_A3_imported_files_keep_their_zip_sha256` |

### User Story 2 (written as todos by T009, flipped by T031)

Test file: `tests/test_acceptance.py`.

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| A4 | On an empty fake brain, one `run` exits 0. The brain then holds exactly the 19 corpus texts verbatim, `verified-map.json` has 19 rows, exactly 10 `search` calls carried only `query`, and the real `score.py` accepts `observations.json` with `provenance.kind` `observed_rankings` | US2.1, SC-004, FR-004, FR-005, FR-006, FR-010 | example | DONE | `tests/test_acceptance.py::test_A4_one_run_takes_an_empty_brain_to_scorable_observations` |
| A5 | On a fake brain holding 3 rows, `run` exits 1 with a one-line reason naming the count. No `capture_thought` call is sent and no row is added | US2.2, FR-004 | example | DONE | `tests/test_acceptance.py::test_A5_a_brain_that_already_holds_rows_is_refused_before_writing` |
| A6 | When one `search` call fails (`isError: true`), that case is `status: "error"` with `results: []` and a null outcome, the raw error is in `capture.json`, the consumer gets no call for it, and the other 9 cases complete | US2.3, FR-006, edge case "the other cases still run" | example | DONE | `tests/test_acceptance.py::test_A6_a_failed_search_is_an_error_case_and_the_rest_still_run` |
| A7 | When one `search` returns `{"results":[]}`, that case is `ok` with empty results, and the consumer is called with `"evidence": []` and its label recorded | US2.4, FR-006, FR-008 | example | DONE | `tests/test_acceptance.py::test_A7_an_empty_search_is_ok_and_the_consumer_is_still_asked` |
| A8 | When a `search` result carries an ID not in the verified map, `run` exits 1, no `observations.json` exists, and `capture.json` is kept | US2.5, FR-009 | example | DONE | `tests/test_acceptance.py::test_A8_an_unknown_result_id_stops_before_observations` |
| A9 | When a `search` result repeats an ID within one case, `run` exits 1, no `observations.json` exists, and `capture.json` is kept | US2.5, FR-009 | example | DONE | `tests/test_acceptance.py::test_A9_a_repeated_result_id_stops_before_observations` |
| A10 | When a `search` returns 11 rows, `run` exits 1, no `observations.json` exists, and `capture.json` is kept | US2.5, FR-009 | example | DONE | `tests/test_acceptance.py::test_A10_eleven_result_rows_stop_before_observations` |
| A11 | When the consumer replies `Supported.` for one case, `run` exits 1, the reply is in `consumer.json`, and no `observations.json` exists | US2.6, FR-008, edge case "adds words around the label" | example | DONE | `tests/test_acceptance.py::test_A11_a_label_that_is_not_exact_stops_and_keeps_the_reply` |
| A12 | A completed run directory holds `run.json`, `load.json`, `stored-rows.json`, `verified-map.json`, `capture.json`, `consumer.json`, `observations.json`, `report.json` and `provenance.md`. Its `capture_sha256` and `mapping_sha256` equal the SHA-256 of those files' bytes, and `backend_revision` is the 40-character value given | US2.7, FR-010, FR-016, FR-017 | example | DONE | `tests/test_acceptance.py::test_A12_a_completed_run_directory_holds_every_artifact_with_matching_digests` |
| A13 | After a completed run, `cleanup` sends one `DELETE` whose ID list is exactly the map's 19 backend IDs, and the fake brain's count is 0 | US2.8, FR-013, FR-021 | example | DONE | `tests/test_acceptance.py::test_A13_cleanup_deletes_exactly_the_mapped_rows` |
| A14 | On a fake brain holding 5 rows, `wipe` given a wrong identifier deletes nothing and exits 1; given the shown identifier exactly, it deletes all 5 and exits 0, and a following `run` passes preflight | US2.9, FR-023 | example | DONE | `tests/test_acceptance.py::test_A14_wipe_deletes_only_after_the_exact_identifier_is_typed` |
| A15 | When the fake brain stores one text altered (its last character dropped, so the exact-text join fails), `run` exits 1, all 19 rows remain, no `DELETE` was sent, stderr names `wipe`, and no `observations.json` exists | US2.10, FR-024, FR-005, edge case "Capture stores text that differs" | example | DONE | `tests/test_acceptance.py::test_A15_a_failed_text_join_stops_with_all_rows_left_and_names_wipe` |
| A16 | After a completed run and after a stopped run, no file in the run directory, and neither stdout nor stderr, contains any placeholder credential value from `tests/helpers/env.py`, and `scan` on the run directory returns no hit | SC-005, FR-012 | example | DONE | `tests/test_acceptance.py::test_A16_no_credential_reaches_any_artifact_or_output` |

### User Story 3 (tasks T042, T044)

Test file: `tests/test_results.py`. These assert what ships in the recipe. The live runs that produce it are L2–L5.

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| A17 | For each of `results/v1-cloud/` and `results/v1-selfhosted/`, the `capture_sha256` and `mapping_sha256` in its `observations.json` equal the SHA-256 of its own `capture.json` and `verified-map.json` | US3.2, FR-017, FR-026 | example | DONE | `tests/test_results.py::test_A17_each_shipped_run_matches_the_digests_in_its_observations` |
| A18 | The README results table's recall@5, recall@10, abstention and decision figures for Cloud and self-hosted equal the metrics in `results/v1-*/report.json` | US3.5, FR-026 | example | DONE | `tests/test_results.py::test_A18_the_readme_results_table_equals_each_shipped_report` |

## Live acceptance (owner-gated, not on the loop)

`kind: live`. These need git history, a real Cloud project, a scratch spec 006 stack, the real consumer or fork CI. They are run by the owner per quickstart.md, with evidence under `evidence/`. They carry no task marker, and their tasks are ticked on evidence.

| id | criterion and observable result | traces | kind | quickstart | task |
| -- | ------------------------------- | ------ | ---- | ---------- | ---- |
| L1 | The first code commit adds exactly the ZIP's 9 files (`cmp` equal); its message holds the ZIP SHA-256 and Danny's `Co-authored-by` trailer; the rename is 100% similarity; the extract commit adds only `verify_mapping.py` | US1.3, FR-001, FR-019, FR-022, VP-005 | live | V3 | T003, T005, T006 |
| L2 | The Cloud run reports recall@5 7/7, recall@10 7/7 and abstentions 3/3; any miss is explained in `evidence/cloud/README.md` before landing | US3.1, SC-002, FR-015 | live | V6, V7 | T038, T039 |
| L3 | The self-hosted run completes with a 19/19 map and a report the scorer accepts; `run.json` records the Qwen3 model and measured dimensions | US3.2, SC-003, FR-016 | live | V9 | T040 |
| L4 | The draft #529 reply is saved under `evidence/` and is not posted | US3.3, FR-018 | live | V11 | T045 |
| L5 | A decisions-only difference from Danny's 10/10 names the differing case and the consumer's label, and does not block | US3.4, SC-002 | live | V7 | T039 |
| L6 | `results/v1-*` and `evidence/{cloud,selfhosted}/` are byte-identical (`diff -r` empty), and the committed evidence passes `scan` | US3.5, FR-017, FR-026, SC-005 | live | V10 | T041, T042 |
| L7 | On both backends, a REST count and a `DELETE ?id=eq.00000000-0000-0000-0000-000000000000` are accepted with nothing removed, and OpenRouter `GET /api/v1/key` returns 200 | FR-021, R4, R11 | live | V5 | T037 |
| L8 | Fork CI's python runtime (`run-folder.mjs --mode strict`) passes on the folder with no network | SC-006, FR-020 | live | V2 | T010, T050 |
| L9 | The full suite passes on Python 3.10, the floor | plan Technical Context, R7 | live | V2 | T034 |

## Inner loop: unit behaviors

### Integrator: frozen import (Phase 1, T004–T006)

`tests/test_frozen_import.py`

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U1 | `verify_mapping.py` equals, byte for byte, the fenced `python` block after "Save the following as `verify_mapping.py`" in `BENCHMARK.md`, plus one trailing newline | FR-022 | example | DONE | `tests/test_frozen_import.py::test_U1_verify_mapping_is_the_benchmark_code_block_verbatim` |
| U2 | `verify_mapping.py` has its pinned SHA-256 | FR-002, FR-022 | example | DONE | `tests/test_frozen_import.py::test_U2_verify_mapping_keeps_its_pinned_sha256` |

U3 is unused: the T008 fake self-check is test infrastructure, not a behavior.

### Integrator: Danny's scorer, characterized (T012)

`test_score.py` (frozen). Each row becomes `BASELINE` when T012 records the killed mutant of a copy of `score.py`.

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U4 | The frozen fixtures load as 19 corpus records, 10 questions and 10 judgments, and the contract observations score to the reference metrics and to `sample-report.json` | US1.1, US1.2, SC-001 | characterization | BASELINE | `test_score.py::ScoringTests::test_frozen_reference_and_sample_report` |
| U5 | Returned order, not supplied scores, sets ranks, and the 5 and 10 cutoffs follow the order | US1.2, FR-010 | characterization | BASELINE | `test_score.py::ScoringTests::test_returned_order_overrides_scores_and_keeps_cutoff` |
| U6 | Equivalent copies each take a slot but earn one support unit, and count as duplicate exposure | US1.2, edge case "A duplicate pair" | characterization | BASELINE | `test_score.py::ScoringTests::test_equivalent_copies_take_slots_and_earn_one_support_unit` |
| U7 | A repeated exact result ID within a case is rejected | US1.2, FR-009 | characterization | BASELINE | `test_score.py::ScoringTests::test_repeated_exact_result_id_is_rejected` |
| U8 | Partial support earns recall credit but no decision credit | US1.2 | characterization | BASELINE | `test_score.py::ScoringTests::test_partial_support_has_recall_credit_but_no_decision_credit` |
| U9 | Abstention credit needs an explicit `insufficient_evidence` on a successful case; an error case loses it but keeps coverage | US1.2, FR-006 | characterization | BASELINE | `test_score.py::ScoringTests::test_abstention_needs_explicit_outcome_and_success` |
| U10 | An answerable error case keeps its place in the macro recall denominator | US1.2, FR-006 | characterization | BASELINE | `test_score.py::ScoringTests::test_answerable_error_keeps_macro_denominator` |
| U11 | An unknown result record ID is rejected | US1.2, FR-009 | characterization | BASELINE | `test_score.py::ScoringTests::test_unknown_result_id_is_rejected` |
| U12 | A score that is not a finite number (huge int, infinity, boolean) is rejected | US1.2 | characterization | BASELINE | `test_score.py::ScoringTests::test_score_must_fit_a_finite_number` |
| U13 | A case with eleven rows is rejected | US1.2, FR-009 | characterization | BASELINE | `test_score.py::ScoringTests::test_eleven_rows_are_rejected` |
| U14 | Observations missing a case are rejected | US1.2, FR-009, INV-3 | characterization | BASELINE | `test_score.py::ScoringTests::test_missing_case_is_rejected` |
| U15 | `observed_rankings` provenance and settings are reported back, labelled unverified | US1.2, FR-010 | characterization | BASELINE | `test_score.py::ScoringTests::test_observed_rankings_keep_reported_settings_and_unverified_label` |

### Stream C: clients (wave 1, `rb-clients`)

#### `harness/http.py` (T014, `tests/test_http.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U16 | A 4xx or 5xx answer comes back as a `Response` with its status, not an exception | FR-006, R3 | example | DONE | `tests/test_http.py::test_U16_http_error_status_is_a_response` |
| U17 | Response header names come back lower-cased | FR-021, R4 | example | DONE | `tests/test_http.py::test_U17_http_header_names_come_back_lower_cased` |
| U18 | A refused connection raises `TransportError` | FR-006, OS-002 | example | DONE | `tests/test_http.py::test_U18_http_refused_connection_raises_transport_error` |
| U19 | A server slower than the timeout raises `TransportError` | FR-006, edge case "A transport failure, a timeout" | example | DONE | `tests/test_http.py::test_U19_http_server_slower_than_timeout_raises_transport_error` |
| U20 | A `TransportError` message contains no request header value | FR-012 | example | DONE | `tests/test_http.py::test_U20_transport_error_message_holds_no_header_value` |

#### `harness/mcp.py` (T015, `tests/test_mcp.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U21 | Each call is one JSON-RPC 2.0 POST carrying `x-brain-key` and `accept: application/json, text/event-stream` | FR-006, R3 | example | DONE | `tests/test_mcp.py::test_U21_each_call_is_one_json_rpc_post_with_key_and_accept` |
| U22 | `list_tools()` returns the tool names from a plain JSON reply | R11, FR-004 | example | DONE | `tests/test_mcp.py::test_U22_list_tools_returns_names_from_plain_json_reply` |
| U23 | A reply sent as SSE `data:` lines is read the same as plain JSON | FR-006, R3 | example | DONE | `tests/test_mcp.py::test_U23_sse_data_lines_are_read_like_plain_json` |
| U24 | An unauthorized `-32001` error from `tools/list` stops with `rows_loaded` false | R3, R11 | example | DONE | `tests/test_mcp.py::test_U24_unauthorized_tools_list_stops_with_rows_not_loaded` |
| U25 | `call_tool("search", …)` sends `arguments` with only `query`, holding the question text unchanged | FR-006, US2.1 | example | DONE | `tests/test_mcp.py::test_U25_search_sends_only_query_holding_the_question_unchanged` |
| U26 | A JSON-RPC `error` reply gives `ok` false with the error kept | FR-006 | example | DONE | `tests/test_mcp.py::test_U26_json_rpc_error_reply_gives_ok_false_with_error_kept` |
| U27 | A tool result with `isError: true` gives `ok` false, `is_error` true and the text kept | FR-006, VP-001 | example | DONE | `tests/test_mcp.py::test_U27_is_error_result_gives_ok_false_with_text_kept` |
| U28 | A non-2xx HTTP answer gives `ok` false with the status in the error | FR-006 | example | DONE | `tests/test_mcp.py::test_U28_non_2xx_http_answer_gives_ok_false_with_status_in_error` |
| U29 | A `TransportError` gives `ok` false with its message | FR-006 | example | DONE | `tests/test_mcp.py::test_U29_transport_error_gives_ok_false_with_its_message` |
| U30 | A text that parses to `{"results": []}` gives `ok` true | FR-006, VP-001, edge case "A successful search with no matches" | example | DONE | `tests/test_mcp.py::test_U30_text_parsing_to_empty_results_gives_ok_true` |
| U31 | A failed call is sent exactly once (no retry) | OS-002 | example | DONE | `tests/test_mcp.py::test_U31_failed_call_is_sent_exactly_once` |

#### `harness/rest.py` (T016, `tests/test_rest.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U32 | `identifier()` is the project ref for a `<ref>.supabase.co` URL | FR-023 | example | DONE | `tests/test_rest.py::test_U32_identifier_is_the_project_ref_for_a_supabase_co_url` |
| U33 | `identifier()` is `host:port` for any other URL | FR-023 | example | DONE | `tests/test_rest.py::test_U33_identifier_is_host_and_port_for_any_other_url` |
| U34 | A JWT-form key is sent as both `apikey` and `authorization: Bearer` | FR-021, R4 | example | DONE | `tests/test_rest.py::test_U34_jwt_key_is_sent_as_apikey_and_bearer` |
| U35 | A non-JWT key (`sb_secret_…`) is sent only as `apikey` | FR-021, R4 | example | DONE | `tests/test_rest.py::test_U35_non_jwt_key_is_sent_only_as_apikey` |
| U36 | `count()` sends `HEAD ?select=id` with `prefer: count=exact` and reads 5 from `content-range: */5` | FR-004, FR-021 | example | DONE | `tests/test_rest.py::test_U36_count_reads_total_from_content_range_after_head_with_prefer` |
| U37 | `count()` reads 0 from `content-range: */0` | FR-004 | example | DONE | `tests/test_rest.py::test_U37_count_reads_zero_from_content_range` |
| U38 | `export()` sends `GET ?select=id,content` and returns the array unchanged | FR-005, R2 | example | DONE | `tests/test_rest.py::test_U38_export_sends_select_id_content_and_returns_the_array_unchanged` |
| U39 | `embedding_dimensions()` counts the elements of a JSON-array embedding | FR-016, R6 | example | DONE | `tests/test_rest.py::test_U39_embedding_dimensions_counts_a_json_array_embedding` |
| U40 | `embedding_dimensions()` counts the elements of a pgvector text embedding (`"[0.1,0.2,…]"`) | FR-016, R6 | example | DONE | `tests/test_rest.py::test_U40_embedding_dimensions_counts_a_pgvector_text_embedding` |
| U41 | `delete_ids(ids)` sends `DELETE ?id=in.(…)` naming exactly those IDs | FR-013 | example | DONE | `tests/test_rest.py::test_U41_delete_ids_sends_an_in_filter_naming_exactly_those_ids` |
| U42 | `delete_ids([])` raises without sending any request | FR-013, INV-1 | example | DONE | `tests/test_rest.py::test_U42_delete_ids_with_no_ids_raises_without_sending_a_request` |
| U43 | `delete_all()` sends `DELETE ?id=not.is.null` | FR-023, INV-1 | example | DONE | `tests/test_rest.py::test_U43_delete_all_sends_the_not_null_id_filter` |
| U44 | A non-2xx answer stops with the status and at most the body's `message`, no other body field | FR-021, FR-012 | example | DONE | `tests/test_rest.py::test_U44_non_2xx_answer_stops_with_status_and_only_the_message` |
| U45 | Across every `RestClient` method, no recorded `DELETE` lacks a filter | INV-1 | example | DONE | `tests/test_rest.py::test_U45_no_recorded_delete_lacks_a_filter_across_every_method` |

#### `harness/consumer.py` (T017, `tests/test_consumer.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U46 | `PROMPT_TEXT` equals the `ob1-consumer-v1` block in `BENCHMARK.md`, and `PROMPT_VERSION` is `ob1-consumer-v1` | FR-008 | example | DONE | `tests/test_consumer.py::test_U46_prompt_text_equals_the_benchmark_md_block_and_version_is_v1` |
| U47 | `check_key()` sends `GET /api/v1/key` with the bearer key, and passes on 200 | R11 | example | DONE | `tests/test_consumer.py::test_U47_check_key_sends_get_key_with_bearer_and_passes_on_200` |
| U48 | `check_key()` on 401 stops with `rows_loaded` false | R11 | example | DONE | `tests/test_consumer.py::test_U48_check_key_on_401_stops_with_rows_not_loaded` |
| U49 | `decide()` sends the requested model, the system prompt, and a user message equal to `json.dumps({"question", "evidence"}, ensure_ascii=False)` | FR-008, FR-014, R5 | example | DONE | `tests/test_consumer.py::test_U49_decide_sends_model_system_prompt_and_json_user_message` |
| U50 | The consumer settings are merged into the request body | FR-014, R5 | example | DONE | `tests/test_consumer.py::test_U50_consumer_settings_are_merged_into_the_request_body` |
| U51 | An empty evidence list is sent as `"evidence": []` | US2.4, FR-008 | example | DONE | `tests/test_consumer.py::test_U51_empty_evidence_is_sent_as_an_empty_list` |
| U52 | Content exactly `supported` gives label `supported` | FR-008 | example | DONE | `tests/test_consumer.py::test_U52_content_exactly_supported_gives_label_supported` |
| U53 | Content exactly `insufficient_evidence` gives label `insufficient_evidence` | FR-008 | example | DONE | `tests/test_consumer.py::test_U53_content_exactly_insufficient_evidence_gives_that_label` |
| U54 | Content `" supported"` (leading space) gives no label and keeps the reply | FR-008, R5 | example | DONE | `tests/test_consumer.py::test_U54_leading_space_content_gives_no_label_and_keeps_the_reply` |
| U55 | Content `Supported` gives no label and keeps the reply | FR-008, edge case "a label in a different case" | example | DONE | `tests/test_consumer.py::test_U55_capitalised_content_gives_no_label_and_keeps_the_reply` |
| U56 | Content `supported.` gives no label and keeps the reply | FR-008, edge case "adds words around the label" | example | DONE | `tests/test_consumer.py::test_U56_trailing_period_content_gives_no_label_and_keeps_the_reply` |
| U57 | A success records exactly the reply text, served `model`, `provider` and `usage` | FR-025, FR-014 | example | DONE | `tests/test_consumer.py::test_U57_success_records_exactly_reply_text_model_provider_and_usage` |
| U58 | An error body records only `error.message` | FR-025 | example | DONE | `tests/test_consumer.py::test_U58_error_body_records_only_the_error_message` |
| U59 | A body carrying `id`, `user_id` and nested `error.metadata` yields a `ConsumerReply` equal to one built from the allowed fields alone | FR-025 | example | DONE | `tests/test_consumer.py::test_U59_extra_body_fields_leave_the_reply_equal_to_the_allowed_fields_alone` |
| U60 | A `TransportError` records its message as `error_message`, with no label | FR-025 | example | DONE | `tests/test_consumer.py::test_U60_transport_error_records_its_message_with_no_label` |

### Stream O: operations (wave 1, `rb-ops`)

#### `harness/settings.py` (T018, `tests/test_settings.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U61 | `load_credentials` reads the five variables from the environment | FR-012, FR-021 | example | DONE | `tests/test_settings.py::test_U61_reads_five_variables_from_environment` |
| U62 | An env file's `KEY=value` lines are read, with blank lines and `#` comments ignored | FR-012 | example | DONE | `tests/test_settings.py::test_U62_env_file_lines_read_ignoring_blanks_and_comments` |
| U63 | A variable set in the environment wins over the env file | FR-012 | example | DONE | `tests/test_settings.py::test_U63_environment_wins_over_env_file` |
| U64 | An env file with mode 600 is accepted | FR-012 | example | DONE | `tests/test_settings.py::test_U64_env_file_with_mode_600_is_accepted` |
| U65 | An env file with mode 640 or 604 is refused, with a message naming the mode and no value | FR-012 | example | DONE | `tests/test_settings.py::test_U65_env_file_with_group_or_other_bits_is_refused` |
| U66 | `validate_revision` accepts 40 lowercase hex characters | FR-010 | example | DONE | `tests/test_settings.py::test_U66_revision_of_40_lowercase_hex_is_accepted` |
| U67 | `validate_revision` rejects 39 and 41 characters | FR-010 | example | DONE | `tests/test_settings.py::test_U67_revision_of_39_or_41_characters_is_rejected` |
| U68 | `validate_revision` rejects uppercase hex | FR-010 | example | DONE | `tests/test_settings.py::test_U68_revision_with_uppercase_hex_is_rejected` |

#### `harness/ops.py` (T019–T021, `tests/test_ops.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U69 | `cleanup` sends one filtered `DELETE` naming exactly the map's 19 backend IDs | FR-013, INV-1 | example | DONE | `tests/test_ops.py::test_U69_cleanup_deletes_exactly_the_maps_backend_ids_in_one_call` |
| U70 | `cleanup` succeeds when the count afterwards is 0 | FR-013 | example | DONE | `tests/test_ops.py::test_U70_cleanup_succeeds_when_count_afterwards_is_zero` |
| U71 | `cleanup` fails when the count afterwards is above 0, and the message names `wipe` | FR-013, FR-024 | example | DONE | `tests/test_ops.py::test_U71_cleanup_fails_naming_wipe_when_count_afterwards_is_above_zero` |
| U72 | `cleanup` on a run directory with no `verified-map.json` fails before any request | FR-013 | example | DONE | `tests/test_ops.py::test_U72_cleanup_without_a_map_fails_before_any_request` |
| U73 | `wipe` shows the target identifier and the current count before asking | FR-023 | example | DONE | `tests/test_ops.py::test_U73_wipe_shows_identifier_and_count_before_asking` |
| U74 | `wipe` on a count of 0 returns success without reading input | FR-023 | example | DONE | `tests/test_ops.py::test_U74_wipe_on_count_zero_returns_without_reading_input` |
| U75 | `wipe` given a different identifier deletes nothing and fails | FR-023, US2.9 | example | DONE | `tests/test_ops.py::test_U75_wipe_with_a_different_identifier_deletes_nothing_and_fails` |
| U76 | `wipe` given the identifier with a leading space deletes nothing and fails (only a trailing newline is stripped) | FR-023 | example | DONE | `tests/test_ops.py::test_U76_wipe_with_a_leading_space_deletes_nothing_and_fails` |
| U77 | `wipe` given the exact identifier sends `delete_all()`, then confirms a count of 0 | FR-023, US2.9 | example | DONE | `tests/test_ops.py::test_U77_wipe_with_the_exact_identifier_deletes_all_then_confirms_zero` |
| U78 | `scan` reports a file containing the MCP access key value | SC-005, FR-012, R9 | example | DONE | `tests/test_ops.py::test_U78_scan_reports_a_file_containing_the_mcp_key` |
| U79 | `scan` reports a file containing the service-role key value | SC-005, FR-012, R9 | example | DONE | `tests/test_ops.py::test_U79_scan_reports_a_file_containing_the_service_role_key` |
| U80 | `scan` reports a file containing the OpenRouter key value | SC-005, FR-012, R9 | example | DONE | `tests/test_ops.py::test_U80_scan_reports_a_file_containing_the_openrouter_key` |
| U81 | `scan` reports a file containing a `key=` value taken from the MCP URL | SC-005, R9 | example | DONE | `tests/test_ops.py::test_U81_scan_reports_a_file_containing_the_key_value_from_the_mcp_url` |
| U82 | `scan` reports files containing the generic shapes `sb_secret_`, `sk-or-` and a JWT triple | SC-005, R9 | example | DONE | `tests/test_ops.py::test_U82_scan_reports_files_containing_generic_key_shapes` |
| U83 | `scan` output lists file paths only, never the matched text | FR-012, R9 | example | DONE | `tests/test_ops.py::test_U83_scan_output_lists_paths_only_never_the_matched_text` |
| U84 | `scan` on a clean directory returns no hit | SC-005 | example | DONE | `tests/test_ops.py::test_U84_scan_on_a_clean_directory_returns_no_hit` |
| U85 | An unset credential is not searched for (an empty value never matches every file) | SC-005, R9 | example | DONE | `tests/test_ops.py::test_U85_unset_credentials_are_not_searched_for` |

### Stream P: pipeline and CLI (wave 2, `rb-pipeline`)

#### `harness/pipeline.py` (T024–T029, `tests/test_pipeline.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U86 | An existing run directory, including one that already holds a verified map, is refused before any network call | FR-011, edge case "already holds a verified map" | example | DONE | `tests/test_pipeline.py::test_U86_an_existing_run_directory_is_refused_before_any_network_call` |
| U87 | The run directory is created and `run.json` written before any network call | FR-011, R11 | example | DONE | `tests/test_pipeline.py::test_U87_run_json_is_written_before_any_network_call` |
| U88 | Preflight runs `tools/list`, then the OpenRouter key check, then the count, in that order | R11 | example | DONE | `tests/test_pipeline.py::test_U88_preflight_runs_tools_list_then_the_key_check_then_the_count` |
| U89 | `tools/list` without `capture_thought` or without `search` stops with no `capture_thought` sent | R11, FR-004 | example | DONE | `tests/test_pipeline.py::test_U89_a_missing_required_tool_stops_with_no_capture_thought_sent` |
| U90 | A failing OpenRouter key check stops with no `capture_thought` sent | R11 | example | DONE | `tests/test_pipeline.py::test_U90_a_failing_openrouter_key_check_stops_before_the_count` |
| U91 | A count above 0 stops with no `capture_thought` sent | FR-004, US2.2 | example | DONE | `tests/test_pipeline.py::test_U91_a_brain_that_already_holds_rows_stops_with_no_capture_thought_sent` |
| U92 | A preflight stop leaves `run.json` with `status: stopped` and the reason | R11 | example | DONE | `tests/test_pipeline.py::test_U92_a_preflight_stop_leaves_run_json_stopped_with_the_reason` |
| U93 | Loading sends 19 `capture_thought` calls in corpus order, each with its text unchanged | FR-004 | example | DONE | `tests/test_pipeline.py::test_U93_loading_sends_the_19_corpus_texts_in_order_unchanged` |
| U94 | A failed `capture_thought` stops, reported as rows loaded | FR-004, FR-024 | example | DONE | `tests/test_pipeline.py::test_U94_a_failed_capture_stops_the_load_at_that_record` |
| U95 | `stored-rows.json` holds the REST export as UTF-8 JSON, values unchanged | FR-005, R2 | example | DONE | `tests/test_pipeline.py::test_U95_stored_rows_holds_the_rest_export_as_utf8_json_unchanged` |
| U96 | `verify_mapping.py` runs as a child process of the harness's own interpreter, with `-I -B` and the `stored-rows.json` path | FR-005, R2 | example | DONE | `tests/test_pipeline.py::test_U96_verify_mapping_runs_as_an_isolated_child_of_the_harness_interpreter` |
| U97 | A non-zero exit from `verify_mapping.py` stops the run | FR-005, edge case "the export does not hold exactly 19 rows" | example | DONE | `tests/test_pipeline.py::test_U97_a_failing_verify_mapping_stops_the_run_with_its_message` |
| U98 | `verified-map.json` holds exactly the bytes the child process wrote | FR-005 | example | DONE | `tests/test_pipeline.py::test_U98_verified_map_holds_exactly_the_bytes_the_child_wrote` |
| U99 | Not used (an 18-row export is U97's rule, not its own behavior) | — | example | DROPPED | |
| U100 | The 10 `search` calls follow `questions.json` order | FR-006 | example | DONE | `tests/test_pipeline.py::test_U100_the_ten_searches_follow_the_questions_order_with_only_the_query` |
| U101 | `capture.json` holds, per case, the request, the outcome, the raw response text or error, `is_error` and the returned IDs, plus the run-level fields data-model.md lists | FR-006, FR-010 | example | DONE | `tests/test_pipeline.py::test_U101_capture_json_holds_the_run_fields_and_each_raw_case` |
| U102 | A failed case is recorded as `error`, and the consumer gets no call for it | FR-006, US2.3 | example | DONE | `tests/test_pipeline.py::test_U102_a_failed_search_is_recorded_as_an_error_and_gets_no_consumer_call` |
| U103 | The cases after a failed one still run | FR-006, edge case "the other cases still run" | example | DONE | `tests/test_pipeline.py::test_U103_the_cases_after_a_failed_one_still_run` |
| U104 | A `{"results":[]}` case is recorded `ok` with no returned IDs | FR-006, US2.4 | example | DONE | `tests/test_pipeline.py::test_U104_an_empty_results_case_is_ok_with_no_returned_ids` |
| U105 | A run completes while the harness process is barred from opening `fixtures/judgments.json` (the frozen `score.py` child may still read it) | FR-007 | example | DONE | `tests/test_pipeline.py::test_U105_a_run_completes_without_the_harness_ever_opening_judgments` |
| U106 | The consumer input holds only `question` and `evidence` texts, with no title, URL or fixture ID | FR-007, FR-008 | example | DONE | `tests/test_pipeline.py::test_U106_the_consumer_input_holds_only_the_question_and_evidence_texts` |
| U107 | The evidence is the exported texts of the returned IDs, in returned order | FR-008 | example | DONE | `tests/test_pipeline.py::test_U107_the_evidence_is_the_stored_texts_of_the_returned_ids_in_returned_order` |
| U108 | When both `r-delivery-a` and `r-delivery-b` are returned, both keep their ranked slots | FR-009, edge case "A duplicate pair" | example | DONE | `tests/test_pipeline.py::test_U108_both_rows_of_the_delivery_pair_keep_their_ranked_slots` |
| U109 | An unknown returned ID stops before `observations.json` | FR-009 | example | DONE | `tests/test_pipeline.py::test_U109_an_unknown_returned_id_stops_before_observations` |
| U110 | A repeated returned ID within a case stops before `observations.json` | FR-009 | example | DONE | `tests/test_pipeline.py::test_U110_a_repeated_returned_id_within_a_case_stops_before_observations` |
| U111 | A case with 10 returned rows is accepted | FR-009 | example | DONE | `tests/test_pipeline.py::test_U111_a_case_with_ten_returned_rows_is_accepted` |
| U112 | A case with 11 returned rows stops before `observations.json` | FR-009 | example | DONE | `tests/test_pipeline.py::test_U112_a_case_with_eleven_returned_rows_stops_before_observations` |
| U113 | Not used (a missing case cannot be produced through the entry point; see INV-3 and U117) | — | example | DROPPED | |
| U114 | A non-exact label stops before `observations.json`, with the reply kept in `consumer.json` | FR-008 | example | DONE | `tests/test_pipeline.py::test_U114_a_label_that_is_not_exact_stops_before_observations_and_keeps_the_reply` |
| U115 | `consumer.json` is complete on disk before `observations.json` is written | FR-008 | example | DONE | `tests/test_pipeline.py::test_U115_consumer_json_is_complete_on_disk_before_observations_is_written` |
| U116 | `consumer.json` holds the requested model, settings, prompt version and prompt SHA-256, and per case the fields data-model.md lists | FR-008, FR-025, FR-014 | example | DONE | `tests/test_pipeline.py::test_U116_consumer_json_holds_the_consumer_prompt_and_each_case_record` |
| U117 | `observations.json` has `schema_version` 1, `suite_fingerprints` copied from `fixtures/contract-observations.json`, settings `{"limit": 10, "threshold": 0.5, "filter": {}}`, and exactly one entry per frozen case | FR-010, INV-3 | example | DONE | `tests/test_pipeline.py::test_U117_observations_carry_the_schema_fingerprints_settings_and_one_entry_per_case` |
| U118 | `provenance` is `observed_rankings` with the given revision and the SHA-256 of the exact bytes of `capture.json` and `verified-map.json` | FR-010 | example | DONE | `tests/test_pipeline.py::test_U118_provenance_is_observed_rankings_with_the_revision_and_exact_byte_digests` |
| U119 | An `ok` case lists `{"record_id": <fixture id>}` entries with no `score`; an `error` case has `results: []` and `reported_outcome: null` | FR-010, VP-001 | example | DONE | `tests/test_pipeline.py::test_U119_ok_cases_list_fixture_ids_without_scores_and_error_cases_are_empty` |
| U120 | `score.py --observations` runs as a child process and its stdout becomes `report.json` | FR-017, SC-004 | example | DONE | `tests/test_pipeline.py::test_U120_score_runs_as_an_isolated_child_and_its_stdout_becomes_report_json` |
| U121 | A scorer rejection (non-zero exit) stops the run | FR-010 | example | DONE | `tests/test_pipeline.py::test_U121_a_scorer_rejection_stops_the_run_and_writes_no_report` |
| U122 | At the end, `run.json` is rewritten once with `status: complete`, `finished_at` and the measured `embedding_dimensions` | FR-016, R6 | example | DONE | `tests/test_pipeline.py::test_U122_run_json_is_rewritten_once_at_the_end_as_complete_with_the_measured_dimensions` |
| U123 | `provenance.md` names the backend, revision, embedding model and dimensions, consumer served model, both digests and the headline metrics | FR-017 | example | DONE | `tests/test_pipeline.py::test_U123_provenance_md_names_the_backend_models_digests_and_headline_metrics` |
| U124 | No stop after loading sends a REST `DELETE` (every stop condition) | FR-024 | example | DONE | `tests/test_pipeline.py::test_U124_no_stop_after_loading_sends_a_rest_delete` |
| U125 | Every stop after loading says the rows remain and names `wipe` | FR-024 | example | DONE | `tests/test_pipeline.py::test_U125_every_stop_after_loading_says_the_rows_remain_and_names_wipe` |
| U136 | A `search` reply that is a successful tool result but whose text does not parse to an object with a `results` list is recorded as an `error` case, with the raw text kept | FR-006, contracts/external-calls.md "MCP" | example | DONE | `tests/test_pipeline.py::test_U136_a_search_text_without_a_results_list_is_an_error_case_with_the_raw_text_kept` |
| U137 | A `TransportError` or non-2xx answer from any preflight call (`tools/list`, the OpenRouter key check, the REST count) stops with exit 1 and no `capture_thought` sent, never an uncaught exception | R11, FR-004 | example | DONE | `tests/test_pipeline.py::test_U137_a_failed_preflight_call_stops_cleanly_with_no_capture_thought_sent` |
| U138 | A REST or transport failure after loading (export or embedding read) stops, says the rows remain and names `wipe` | FR-024, FR-005 | example | DONE | `tests/test_pipeline.py::test_U138_a_rest_or_transport_failure_after_loading_stops_and_says_the_rows_remain` |
| U143 | `load.json` records each `capture_thought` result in corpus order, as `{fixture_id, result_text}` | FR-004, data-model.md Run directory `load.json` | example | DONE | `tests/test_pipeline.py::test_U143_load_json_records_each_capture_result_in_corpus_order` |
| U144 | An existing run directory is refused with exactly one stderr line naming it | FR-011, contracts/cli.md | example | DONE | `tests/test_pipeline.py::test_U144_refusing_an_existing_run_directory_gives_one_line_on_stderr` |

#### `live_run.py` (T030, `tests/test_cli.py`)

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U126 | An unknown subcommand exits 2 | contracts/cli.md (FR-011) | example | DONE | `tests/test_cli.py::test_U126_an_unknown_subcommand_exits_2` |
| U127 | A missing required `run` flag exits 2 before any network call | FR-011 | example | DONE | `tests/test_cli.py::test_U127_a_missing_required_run_flag_exits_2_before_any_network_call` |
| U128 | An invalid `--consumer-settings` JSON exits 2 before any network call | FR-014 | example | DONE | `tests/test_cli.py::test_U128_invalid_consumer_settings_exit_2_before_any_network_call` |
| U129 | `--consumer-settings` defaults to `{"max_tokens": 32}` | FR-014, R5 | example | DONE | `tests/test_cli.py::test_U129_consumer_settings_default_to_max_tokens_32_and_are_merged_into_the_request` |
| U130 | `--timeout` defaults to 60 seconds and is passed to every client | FR-006, R3 | example | DONE | `tests/test_cli.py::test_U130_timeout_defaults_to_60_seconds_and_reaches_every_client` |
| U131 | A missing credential variable exits 1 naming the variable, before any network call | FR-012, R11 | example | DONE | `tests/test_cli.py::test_U131_a_missing_credential_variable_exits_1_naming_it_before_any_network_call` |
| U132 | A stop exits 1 with exactly one line on stderr | FR-024, contracts/cli.md | example | DONE | `tests/test_cli.py::test_U132_a_stop_exits_1_with_exactly_one_line_on_stderr` |
| U133 | A completed `run` exits 0 and prints the run directory, the headline metrics and the `cleanup` reminder | SC-004, FR-013 | example | DONE | `tests/test_cli.py::test_U133_a_completed_run_prints_the_run_directory_the_headline_metrics_and_the_cleanup_reminder` |
| U134 | No credential value appears in stdout or stderr for any subcommand, success or stop | FR-012, SC-005 | example | DONE | `tests/test_cli.py::test_U134_no_credential_value_appears_in_stdout_or_stderr_for_any_subcommand` |

### Integrator: refactor gate (T034)

`tests/test_stdlib_only.py`

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U135 | Every module under `harness/` and `live_run.py` imports only standard-library modules or the folder's own modules | INV-2 | example | DONE | `tests/test_stdlib_only.py::test_U135_harness_imports_only_the_standard_library_and_its_own_modules` |

### Integrator: consumer robustness found at stream C's merge (T059)

`tests/test_consumer.py`

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U139 | A 200 chat reply whose body is not JSON, or lacks `choices[0].message.content`, gives no label and an `error_message`, without raising | FR-008, FR-025 | example | DONE | `tests/test_consumer.py::test_U139_unreadable_chat_body_gives_no_label_and_an_error_message` |

### Integrator: gaps found at stream P's merge (T060, T061)

`tests/test_cli.py`, `tests/test_mcp.py`

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U140 | `--env-file PATH` supplies the credentials on every subcommand (the environment winning is U63) | FR-012, contracts/cli.md "Credentials" | example | DONE | `tests/test_cli.py::test_U140_env_file_supplies_the_credentials_on_every_subcommand` |
| U141 | `run` with an invalid `--backend-revision` exits 1 naming the flag, before any network call | FR-010, R11, contracts/cli.md "run" | example | DONE | `tests/test_cli.py::test_U141_an_invalid_backend_revision_exits_1_before_any_network_call` |
| U142 | An MCP 2xx reply whose body is not JSON (nor SSE JSON) gives `ToolOutcome(ok=False)` with an error, never an exception | FR-006, FR-024 | example | DONE | `tests/test_mcp.py::test_U142_a_2xx_reply_that_is_not_json_is_a_failed_call_not_an_exception` |
| U145 | A refused env file (group or other access) exits 1 with one stderr line naming its mode, before any network call | FR-012, contracts/cli.md "Credentials" | example | DONE | `tests/test_cli.py::test_U145_a_refused_env_file_exits_1_with_one_line_naming_its_mode` |
| U146 | `wipe` flushes its prompt before it waits for the typed identifier, so the prompt is visible on a terminal (found in the live Cloud wipe, T038) | FR-023, contracts/cli.md "wipe" | example | DONE | `tests/test_cli.py::test_U146_the_wipe_prompt_is_flushed_before_waiting_for_input` |
| U147 | `cleanup` stops when exactly one row is left after the delete (the `!= 0` boundary; T051 Finding 1) | FR-013 | example | DONE | `tests/test_ops.py::test_U147_cleanup_fails_when_exactly_one_row_is_left` |
| U148 | `wipe` stops when exactly one row is left after the delete (same boundary, found while proving U147) | FR-023 | example | DONE | `tests/test_ops.py::test_U148_wipe_fails_when_exactly_one_row_is_left_after_the_delete` |
| U149 | `scan` reports a credential in a nested file (recursion; T051 Finding 2) | FR-012, SC-005, contracts/cli.md "scan" | example | DONE | `tests/test_ops.py::test_U149_scan_reports_a_credential_in_a_nested_file` |
| U150 | `cleanup` and `wipe` exit 1 naming a missing `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`, before any request (T051 Finding 6) | FR-012, contracts/cli.md "Credentials" | example | DONE | `tests/test_cli.py::test_U150_cleanup_and_wipe_exit_1_naming_a_missing_supabase_variable_before_any_network_call` |
| U151 | `scan` prints exactly one `credential found in: <path>` line per hit and nothing of the matched text (T051 Finding 8) | FR-012, SC-005 | example | DONE | `tests/test_cli.py::test_U151_scan_prints_one_line_per_hit_naming_only_the_path` |
| U152 | A service key with exactly one dot (two parts) is sent as `apikey` only, with no `Authorization` header (the JWT test needs exactly three parts; T051 Finding 16) | research R4 | example | DONE | `tests/test_rest.py::test_U152_two_part_key_with_one_dot_is_sent_only_as_apikey` |

### After landing: review follow-ups from upstream PR #541 (code `0917f9b9`, fork PR #42)

`tests/test_settings.py`, `tests/test_cli.py`

The reviewer's optional point 4: a `SUPABASE_URL` without a hostname ended in a traceback, and the service-role key could go out over plain `http://`. The same review's README change (`d37ac5c8`, "Running the tests") is docs-only and has no row.

| id | behavior | traces | kind | state | test |
| -- | -------- | ------ | ---- | ----- | ---- |
| U153 | `validate_supabase_url` returns an `https://` Cloud URL, an `http://` LAN URL and `http://localhost:8000` unchanged (plain http stays allowed off Cloud: self-hosted stacks often have no TLS) | R11, contracts/cli.md "Credentials" | example | DONE | `tests/test_settings.py::test_U153_a_supabase_url_with_an_http_scheme_and_a_hostname_is_accepted_unchanged` |
| U154 | A `SUPABASE_URL` with no scheme, no hostname, a scheme other than http(s), a broken IPv6 host or a non-numeric port is a `Stop` with a one-line reason that does not repeat the value | R11, contracts/cli.md "Credentials" | example | DONE | `tests/test_settings.py::test_U154_a_supabase_url_without_an_http_scheme_or_a_hostname_is_rejected_in_one_line` |
| U155 | Plain `http://` to a `*.supabase.co` host is a `Stop` naming `https://`, in either letter case (the other side of U153's boundary) | R11, contracts/cli.md "Credentials" | example | DONE | `tests/test_settings.py::test_U155_plain_http_to_a_supabase_cloud_host_is_rejected_naming_https` |
| U156 | `run`, `cleanup` and `wipe` with a bad `SUPABASE_URL` (no scheme, or http to Cloud) exit 1 with one stderr line starting `SUPABASE_URL:`, before any request and before the run directory exists | R11, contracts/cli.md "Credentials" | example | DONE | `tests/test_cli.py::test_U156_a_bad_supabase_url_exits_1_with_one_line_naming_it_before_any_network_call` |
| U157 | `scan` needs no credentials, so a bad `SUPABASE_URL` does not stop it: exit 0 and nothing on stderr | contracts/cli.md "scan" | characterization | BASELINE | `tests/test_cli.py::test_U157_scan_is_not_stopped_by_a_bad_supabase_url` |

## Invariants and edge cases still to place

None. Every spec edge case is on a row above:

- Brain not empty: A5, U91. Export not exactly 19: U97.
- Changed stored text: A15. Duplicate pair: U6, U108.
- Empty search: A7, U30, U104. Transport, timeout or `isError` on one case: A6, U18, U19, U27, U103.
- Label with extra words or other case: A11, U54–U56. Reused run directory: U86.
- Credentials in artifacts: A16, U134. Edited frozen fixtures: A3, U4.

## Out of scope

- A real brain or a real consumer inside the suite: live rows L2–L7 only (FR-020, SC-006).
- Retrying a failed `search`: OS-002 says no retry. U31 pins the absence.
- Non-Supabase backends: OS-001.
- The choice of consumer model and its settings: OS-003, a run-time choice recorded by U116.
- Tests that edit Danny's `score.py` or `test_score.py`: forbidden by FR-002. Mutants go on copies only (T012).
- README and metadata content: docs-only, so they get the documentation gates (T046–T048) instead of unit tests. The results table's figures are A18.

## Verification commands

Copied verbatim from `.specify/memory/tdd-profile.md` (integrator, run from `S`, acting on the plan's Worktree):

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"` (for python, `{name}` is passed to `pytest -k`; give `test_<id>_`)
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none (`coverage: null`)
- Mutation: none (`mutation: null`); the loop and audit apply deliberate mutants instead

Stream commands, from `tasks.md` (run inside the stream's own worktree, from `recipes/retrieval-benchmark/`; streams never use `tdd.mjs`):

- Single: `python3 -m pytest -q -k "test_<id>_" tests/` (must report exactly `1 passed` or `1 failed`)
- Full: `python3 -m pytest -q`
- Acceptance reds: `RUN_TODO=1 python3 -m pytest -q tests/test_acceptance.py`
- BASELINE mutants (T012): on a scratch copy of the folder, `python3 -m pytest -q -k <test name> test_score.py`
