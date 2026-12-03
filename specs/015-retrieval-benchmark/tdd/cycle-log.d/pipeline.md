# Stream P: pipeline and CLI

## Cycle: U86 an existing run directory is refused before any network call

- test: `tests/test_pipeline.py::test_U86_an_existing_run_directory_is_refused_before_any_network_call` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U86_" tests/` -> `NotImplementedError: pipeline.run` (1 failed)
- green: harness/pipeline.py `run` returns 1 when `run_dir` exists. Suite -> 89 passed, 13 skipped
- refactor: none
- commit: `97bd495c`

## Cycle: U87 run.json is written before any network call

- test: `tests/test_pipeline.py::test_U87_run_json_is_written_before_any_network_call` (new; World spies on the first request)
- red: `-k "test_U87_"` -> `NotImplementedError: pipeline.run` (1 failed)
- green: harness/pipeline.py creates the run dir and writes run.json (allow-listed fields), then calls `tools/list`. Suite -> 90 passed, 13 skipped
- refactor: none
- commit: `2369dbce`

## Cycle: U88 preflight order

- test: `tests/test_pipeline.py::test_U88_preflight_runs_tools_list_then_the_key_check_then_the_count` (new)
- red: `-k "test_U88_"` -> `AssertionError: assert [('POST', 'ht...n-brain-mcp')] == [('POST', 'ht...v1/thoughts')]` (1 failed; note: the implementation was applied once before the run and then reverted with `git checkout` to record this red, then restored)
- green: harness/pipeline.py calls `consumer.check_key()` and `rest.count()` after `list_tools()`. Suite -> 91 passed, 13 skipped
- refactor: none
- commit: `4e2acd1c`

## Cycle: U89 a missing required tool stops before any write

- test: `tests/test_pipeline.py::test_U89_a_missing_required_tool_stops_with_no_capture_thought_sent` (new; both tools, and asserts the run stops at tools/list)
- red: `-k "test_U89_"` -> `AssertionError: assert ['POST', 'GET', 'HEAD'] == ['POST']` (1 failed)
- green: harness/pipeline.py checks the listed names. Suite -> 92 passed, 13 skipped
- refactor: none
- commit: `80e2675d`

## Cycle: U90 a failing key check stops before the count

- test: `tests/test_pipeline.py::test_U90_a_failing_openrouter_key_check_stops_before_the_count` (new)
- red: `-k "test_U90_"` -> `harness.types.Stop: OpenRouter key check answered 402` (1 failed)
- green: harness/pipeline.py catches `Stop` and returns 1. Suite -> 93 passed, 13 skipped
- refactor: none
- commit: `11e24571`

## Cycle: U92 a preflight stop leaves run.json stopped with the reason

- test: `tests/test_pipeline.py::test_U92_a_preflight_stop_leaves_run_json_stopped_with_the_reason` (new)
- red: `-k "test_U92_"` -> `Right contains 3 more items: {'finished_at': ..., 'status': 'stopped', 'stop_reason': 'OpenRouter key check answered 402'}` (1 failed)
- green: harness/pipeline.py rewrites run.json with `finished_at`, `status`, `stop_reason` on a Stop; the missing-tool case now raises Stop with a reason. Suite -> 94 passed, 13 skipped
- refactor: folded the missing-tool `return 1` into the Stop path and added `_write_json`
- commit: `2603b61c`

## Cycle: U137 a failed preflight call stops cleanly

- test: `tests/test_pipeline.py::test_U137_a_failed_preflight_call_stops_cleanly_with_no_capture_thought_sent` (new; five failure shapes: MCP transport, MCP 502, key-check transport, count transport, count 503)
- red: `-k "test_U137_"` -> `harness.types.TransportError: connection refused` (1 failed)
- green: harness/pipeline.py `_guard` turns `TransportError` and unreadable answers into `Stop` for each preflight call. Suite -> 95 passed, 13 skipped
- refactor: none
- commit: `745f7542`

## Deviation: ordering

- U91 (a count above 0 stops with no `capture_thought` sent) cannot fail until loading exists, so it was written after U93.
- U108 and U115 need `observations.json`, so they were written after U119 and U117. U105 was written after the run could complete (after U123).
- U129 was done before U128: a plain unknown-flag usage error made U128 pass for the wrong reason until the `--consumer-settings` flag existed.
- In every red below, `F` is the recipe folder and the command is `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_<id>_" tests/`.

## Cycle: U93 loading sends the 19 corpus texts in order

- test: `tests/test_pipeline.py::test_U93_loading_sends_the_19_corpus_texts_in_order_unchanged` (new)
- red: `-k "test_U93_"` -> `assert [] == ["Harbor's ex...greSQL.', ...]` (1 failed)
- green: harness/pipeline.py loads `fixtures/corpus.json` and calls `capture_thought` per record. Suite -> 96 passed, 13 skipped
- refactor: none
- commit: `9971ebf1`

## Cycle: U91 a brain that already holds rows stops before loading

- test: `tests/test_pipeline.py::test_U91_a_brain_that_already_holds_rows_stops_with_no_capture_thought_sent` (new)
- red: `-k "test_U91_"` -> `assert ["Harbor's ex...greSQL.', ...] == []` (1 failed)
- green: harness/pipeline.py stops when the count is above 0. Suite -> 97 passed, 13 skipped
- refactor: none
- commit: `ac96bede`

## Cycle: U94 a failed capture stops the load

- test: `tests/test_pipeline.py::test_U94_a_failed_capture_stops_the_load_at_that_record` (new)
- red: `-k "test_U94_"` -> `assert ["Harbor's ex...greSQL.', ...] == ["Harbor's ex... PostgreSQL.']` (1 failed)
- green: harness/pipeline.py raises `Stop(..., rows_loaded=True)` on a failed capture. Suite -> 98 passed, 13 skipped
- refactor: none
- commit: `595f28b8`

## Cycle: U95 stored-rows.json holds the REST export unchanged

- test: `tests/test_pipeline.py::test_U95_stored_rows_holds_the_rest_export_as_utf8_json_unchanged` (new; non-ASCII and quote characters in the stored text)
- red: `-k "test_U95_"` -> `FileNotFoundError: ... run-1/stored-rows.json` (1 failed)
- green: harness/pipeline.py writes the export with `ensure_ascii=False`, UTF-8. Suite -> 99 passed, 13 skipped
- refactor: none
- commit: `6cc1906b`

## Cycle: U96 verify_mapping.py runs as an isolated child

- test: `tests/test_pipeline.py::test_U96_verify_mapping_runs_as_an_isolated_child_of_the_harness_interpreter` (new)
- red: `-k "test_U96_"` -> `IndexError: list index out of range` (1 failed)
- green: harness/pipeline.py calls `deps.run_child([python, -I, -B, verify_mapping.py, stored-rows.json])`. Suite -> 100 passed, 13 skipped
- refactor: none
- commit: `4c703df7`

## Cycle: U97 a failing verify_mapping.py stops the run

- test: `tests/test_pipeline.py::test_U97_a_failing_verify_mapping_stops_the_run_with_its_message` (new)
- red: `-k "test_U97_"` -> `KeyError: 'status'` (1 failed)
- green: harness/pipeline.py raises Stop with the child's last stderr line. Suite -> 101 passed, 13 skipped
- refactor: none
- commit: `a82e5590`

## Cycle: U98 verified-map.json keeps the child's bytes

- test: `tests/test_pipeline.py::test_U98_verified_map_holds_exactly_the_bytes_the_child_wrote` (new; the fake child rewrites the map compactly)
- red: (first-run pass, no red) (1 passed)
- green: none needed, the harness never writes the map. Suite -> 102 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py re-wrote verified-map.json with `json.dumps(..., indent=2)` after the child -> `assert b'[\n  {\n   ...07"\n  }\n]\n' == b'[{"fixture_...b078a8b007"}]'` (1 failed); restored with `git checkout`
- commit: `3e3595c0`

## Cycle: U100 the ten searches follow the questions order

- test: `tests/test_pipeline.py::test_U100_the_ten_searches_follow_the_questions_order_with_only_the_query` (new)
- red: `-k "test_U100_"` -> `assert [] == [{'name': 'se...tput?'}}, ...]` (1 failed)
- green: harness/pipeline.py searches each question with `{"query": ...}` only. Suite -> 103 passed, 13 skipped
- refactor: none
- commit: `ca6f318c`

## Cycle: U101 capture.json holds the run fields and each raw case

- test: `tests/test_pipeline.py::test_U101_capture_json_holds_the_run_fields_and_each_raw_case` (new)
- red: `-k "test_U101_"` -> `FileNotFoundError: ... run-1/capture.json` (1 failed)
- green: harness/pipeline.py writes capture.json per data-model.md. Suite -> 104 passed, 13 skipped
- refactor: none
- commit: `8a617961`

## Cycle: U102 a failed search is recorded as an error case

- test: `tests/test_pipeline.py::test_U102_a_failed_search_is_recorded_as_an_error_and_gets_no_consumer_call` (new)
- red: `-k "test_U102_"` -> `json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (1 failed)
- green: harness/pipeline.py builds an error case from the non-ok outcome. Suite -> 105 passed, 13 skipped
- refactor: none
- commit: `be0d652a`

## Cycle: U103 the cases after a failed search still run

- test: `tests/test_pipeline.py::test_U103_the_cases_after_a_failed_one_still_run` (new; isError, JSON-RPC, HTTP 502, transport)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 106 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py appended the error case and `break` -> `AssertionError: isError assert 1 == 10` (1 failed); restored with `git checkout`
- commit: `1a49802f`

## Cycle: U104 an empty results case is ok

- test: `tests/test_pipeline.py::test_U104_an_empty_results_case_is_ok_with_no_returned_ids` (new)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 107 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py treated an empty `results` list as an error (`if outcome.ok and json.loads(...)["results"]`) -> `assert 'error' == 'ok'` (1 failed); restored
- commit: `b49bef27`

## Cycle: U106 the consumer is asked each ok case with a question and evidence only

- test: `tests/test_pipeline.py::test_U106_the_consumer_input_holds_only_the_question_and_evidence_texts` (new)
- red: `-k "test_U106_"` -> `assert 0 == 10` (1 failed)
- green: harness/pipeline.py calls `consumer.decide(question, [])` per ok case (evidence arrives with U107). Suite -> 108 passed, 13 skipped
- refactor: none
- commit: `8a6b722b`

## Cycle: U136 a search text without a results list is an error case

- test: `tests/test_pipeline.py::test_U136_a_search_text_without_a_results_list_is_an_error_case_with_the_raw_text_kept` (new; four odd texts)
- red: `-k "test_U136_"` -> `json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (1 failed)
- green: harness/pipeline.py `_returned_ids` returns None unless the text is an object with a `results` list. Suite -> 109 passed, 13 skipped
- refactor: none
- commit: `152c1952`

## Cycle: U107 the evidence is the stored texts of the returned IDs

- test: `tests/test_pipeline.py::test_U107_the_evidence_is_the_stored_texts_of_the_returned_ids_in_returned_order` (new)
- red: `-k "test_U107_"` -> `AssertionError: c-paraphrase  assert [] == ['The garden ...orty events.']` (1 failed)
- green: harness/pipeline.py maps returned IDs to exported texts. Suite -> 110 passed, 13 skipped
- refactor: none
- commit: `0c80ed6d`

## Cycle: U109 an unknown returned ID stops before observations

- test: `tests/test_pipeline.py::test_U109_an_unknown_returned_id_stops_before_observations` (new)
- red: `-k "test_U109_"` -> `KeyError: '00000000-0000-4000-8000-00000000dead'` (1 failed)
- green: harness/pipeline.py checks each returned ID against `verified-map.json` before any consumer call. Suite -> 111 passed, 13 skipped
- refactor: none
- commit: `e8571cc2`

## Cycle: U110 a repeated returned ID stops before observations

- test: `tests/test_pipeline.py::test_U110_a_repeated_returned_id_within_a_case_stops_before_observations` (new)
- red: `-k "test_U110_"` -> `KeyError: 'status'` (1 failed)
- green: harness/pipeline.py stops on a repeat within a case. Suite -> 112 passed, 13 skipped
- refactor: none
- commit: `8eb39c1a`

## Cycle: U111 a case with ten returned rows is accepted

- test: `tests/test_pipeline.py::test_U111_a_case_with_ten_returned_rows_is_accepted` (new)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 113 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py stopped at `len(returned_ids) >= 10` -> `StopIteration` (no consumer call for the case) (1 failed); restored
- commit: `b643e848`

## Cycle: U112 eleven returned rows stop before observations

- test: `tests/test_pipeline.py::test_U112_a_case_with_eleven_returned_rows_stops_before_observations` (new)
- red: `-k "test_U112_"` -> `KeyError: 'status'` (1 failed)
- green: harness/pipeline.py stops when a case has more than 10 rows. Suite -> 114 passed, 13 skipped
- refactor: none
- commit: `60573068`

## Cycle: U114 a non-exact label stops before observations and keeps the reply

- test: `tests/test_pipeline.py::test_U114_a_label_that_is_not_exact_stops_before_observations_and_keeps_the_reply` (new)
- red: `-k "test_U114_"` -> `KeyError: 'status'` (1 failed)
- green: harness/pipeline.py writes a first consumer.json, then stops when an ok case has no label. Suite -> 115 passed, 13 skipped
- refactor: none
- commit: `ce91ca35`

## Cycle: U116 consumer.json holds the consumer, prompt and each case record

- test: `tests/test_pipeline.py::test_U116_consumer_json_holds_the_consumer_prompt_and_each_case_record` (new; one skipped case and one consumer error)
- red: `-k "test_U116_"` -> `assert {} == {'consumer': ...792b4b4bfa76'}` (1 failed)
- green: harness/pipeline.py writes consumer, prompt_version, prompt_sha256 and per-case fields (None values omitted). Suite -> 116 passed, 13 skipped
- refactor: none
- commit: `813367c4`

## Cycle: U117 observations carry schema, fingerprints, settings and one entry per case

- test: `tests/test_pipeline.py::test_U117_observations_carry_the_schema_fingerprints_settings_and_one_entry_per_case` (new)
- red: `-k "test_U117_"` -> `FileNotFoundError: ... run-1/observations.json` (1 failed)
- green: harness/pipeline.py writes observations.json (case entries with only `case_id` until U119). Suite -> 117 passed, 13 skipped
- refactor: none
- commit: `452fa5d7`

## Cycle: U115 consumer.json is on disk before observations.json

- test: `tests/test_pipeline.py::test_U115_consumer_json_is_complete_on_disk_before_observations_is_written` (new; watches `Path.write_text`)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 118 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py moved the observations write above the consumer.json write -> `assert [None] == [10]` (1 failed); restored with `git checkout`
- commit: `24354cf2`

## Cycle: U118 provenance with byte digests

- test: `tests/test_pipeline.py::test_U118_provenance_is_observed_rankings_with_the_revision_and_exact_byte_digests` (new)
- red: `-k "test_U118_"` -> `KeyError: 'provenance'` (1 failed)
- green: harness/pipeline.py adds provenance with `_sha256` of the two files. Suite -> 119 passed, 13 skipped
- refactor: `_sha256` also used for `verified_map_sha256`
- commit: `16ae77ae`

## Cycle: U119 observation cases list fixture IDs with no score

- test: `tests/test_pipeline.py::test_U119_ok_cases_list_fixture_ids_without_scores_and_error_cases_are_empty` (new)
- red: `-k "test_U119_"` -> `AssertionError: c-paraphrase  assert {'case_id': 'c-paraphrase'} == {'case_id': '...delivery-b'}]}` (1 failed)
- green: harness/pipeline.py `_observed` builds `status`, `results` (fixture IDs via the map) and `reported_outcome`. Suite -> 120 passed, 13 skipped
- refactor: none
- commit: `2d074670`

## Cycle: U108 both rows of the delivery pair keep their slots

- test: `tests/test_pipeline.py::test_U108_both_rows_of_the_delivery_pair_keep_their_ranked_slots` (new)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 121 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py `_observed` skipped `r-delivery-b` -> `assert ['r-filler-a', 'r-delivery-a'] == ['r-delivery-...r-delivery-a']` (1 failed); restored
- commit: `ada6f638`

## Cycle: U120 score.py runs as a child and its stdout becomes report.json

- test: `tests/test_pipeline.py::test_U120_score_runs_as_an_isolated_child_and_its_stdout_becomes_report_json` (new)
- red: `-k "test_U120_"` -> `IndexError: list index out of range` (1 failed)
- green: harness/pipeline.py runs `score.py --observations` and writes its stdout. Suite -> 122 passed, 13 skipped
- refactor: none
- commit: `bf0656b7`

## Cycle: U121 a scorer rejection stops the run

- test: `tests/test_pipeline.py::test_U121_a_scorer_rejection_stops_the_run_and_writes_no_report` (new)
- red: `-k "test_U121_"` -> `KeyError: 'status'` (1 failed)
- green: harness/pipeline.py raises Stop on a non-zero scorer exit before writing report.json. Suite -> 123 passed, 13 skipped
- refactor: none
- commit: `92df4f16`

## Cycle: U122 run.json is rewritten once as complete

- test: `tests/test_pipeline.py::test_U122_run_json_is_rewritten_once_at_the_end_as_complete_with_the_measured_dimensions` (new)
- red: `-k "test_U122_"` -> `assert 1 == 0` (1 failed)
- green: harness/pipeline.py measures the embedding dimensions, rewrites run.json (`status: complete`, `stop_reason: null`) and returns 0. Suite -> 124 passed, 13 skipped
- refactor: none
- commit: `03f2ff8a`

## Cycle: U123 provenance.md summarizes the run

- test: `tests/test_pipeline.py::test_U123_provenance_md_names_the_backend_models_digests_and_headline_metrics` (new)
- red: `-k "test_U123_"` -> `FileNotFoundError: ... run-1/provenance.md` (1 failed)
- green: harness/pipeline.py `_provenance_md`. Suite -> 125 passed, 13 skipped
- refactor: none
- commit: `45cae97b`

## Cycle: U105 a run completes without the harness opening judgments.json

- test: `tests/test_pipeline.py::test_U105_a_run_completes_without_the_harness_ever_opening_judgments` (new; guards `builtins.open`, `io.open` and `os.open` in the harness process only, because the frozen `score.py` child must read the file)
- red: (first-run pass, no red) (1 passed; the first two runs failed `TypeError` from a test bug, an int file descriptor, fixed in the test before any implementation change)
- green: none needed. Suite -> 126 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py read `judgments.json` -> `PermissionError: judgments.json is unreadable in this process` (1 failed); restored
- commit: `ae52cde7`

## Cycle: U124 no stop after loading sends a REST DELETE

- test: `tests/test_pipeline.py::test_U124_no_stop_after_loading_sends_a_rest_delete` (new; seven stop conditions)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 127 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py called `rest.delete_all()` when a Stop had `rows_loaded` -> `AssertionError: capture fails  assert 0 > 0` (1 failed); restored
- commit: `6fe3b794`

## Cycle: U125 every stop after loading says the rows remain and names wipe

- test: `tests/test_pipeline.py::test_U125_every_stop_after_loading_says_the_rows_remain_and_names_wipe` (new)
- red: `-k "test_U125_"` -> `AssertionError: capture fails  assert 0 == 1` (1 failed)
- green: harness/pipeline.py `Deps.err` field and a one-line stop message with the wipe hint. Suite -> 128 passed, 13 skipped
- refactor: none
- commit: `3e48503b`

## Cycle: U138 a REST or transport failure after loading reports the rows as loaded

- test: `tests/test_pipeline.py::test_U138_a_rest_or_transport_failure_after_loading_stops_and_says_the_rows_remain` (new; export and embedding read, HTTP 500 and transport error)
- red: `-k "test_U138_"` -> `AssertionError: id-http  assert (1 == 1 and 'remain' in 'Supabase REST answered 500: boom')` (1 failed)
- green: harness/pipeline.py `_guard(..., rows_loaded=True)` on the export and the embedding read. Suite -> 129 passed, 13 skipped
- refactor: none
- commit: `66021a3f`

## Cycle: load.json (no U row; demanded by A12)

- test: `tests/test_pipeline.py::test_load_json_records_each_capture_result_in_corpus_order` (new; reported as a behavior with no U id)
- red: `-k "test_load_json_records"` -> `FileNotFoundError: ... run-1/load.json` (1 failed)
- green: harness/pipeline.py writes load.json after the 19 captures. Suite -> 140 passed, 13 skipped
- refactor: none
- commit: `a90b18a5`

## Cycle: refusal message (no U row; contracts/cli.md)

- test: `tests/test_pipeline.py::test_refusing_an_existing_run_directory_gives_one_line_on_stderr` (new; reported as a behavior with no U id)
- red: `-k "test_refusing_an_existing"` -> `assert (0 == 1)  where 0 = len([])` (1 failed)
- green: harness/pipeline.py writes the refusal line. Suite -> 139 passed, 13 skipped (counted before load.json was added)
- refactor: none
- commit: `c1920761`

## Cycle: U126 an unknown subcommand exits 2

- test: `tests/test_cli.py::test_U126_an_unknown_subcommand_exits_2` (new)
- red: `-k "test_U126_"` -> `NotImplementedError: live_run.main` (1 failed)
- green: live_run.py argparse with a `_Usage` error and exit code 2. Suite -> 130 passed, 13 skipped
- refactor: none
- commit: `e9e06acc`

## Cycle: U127 a missing required run flag exits 2

- test: `tests/test_cli.py::test_U127_a_missing_required_run_flag_exits_2_before_any_network_call` (new)
- red: (first-run pass, no red; the stub parser rejected the extra flags, so it passed for the wrong reason) (1 passed)
- green: live_run.py `run` flags required. Suite -> 131 passed, 13 skipped
- refactor: none
- mutant: live_run.py `--embedding-model` made `required=False` -> `NotImplementedError: live_run.main` (1 failed); restored with `git checkout`
- commit: `c4c22ad2`

## Cycle: U129 consumer settings default to max_tokens 32

- test: `tests/test_cli.py::test_U129_consumer_settings_default_to_max_tokens_32_and_are_merged_into_the_request` (new)
- red: `-k "test_U129_"` -> `NotImplementedError: live_run.main` (1 failed)
- green: live_run.py `run` builds Options and Deps from the environment and calls `pipeline.run`. Suite -> 132 passed, 13 skipped
- refactor: none
- commit: `f1706592`

## Cycle: U128 invalid consumer settings exit 2

- test: `tests/test_cli.py::test_U128_invalid_consumer_settings_exit_2_before_any_network_call` (new)
- red: `-k "test_U128_"` -> `json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes` (1 failed)
- green: live_run.py `_json_object` argument type. Suite -> 133 passed, 13 skipped
- refactor: none
- commit: `daf6dfe3`

## Cycle: U130 --timeout defaults to 60 and reaches every client

- test: `tests/test_cli.py::test_U130_timeout_defaults_to_60_seconds_and_reaches_every_client` (new)
- red: `-k "test_U130_"` -> `AssertionError: usage error: unrecognized arguments: --timeout 5` (1 failed)
- green: live_run.py `--timeout`. Suite -> 134 passed, 13 skipped
- refactor: none
- commit: `7eeb9616`

## Cycle: U131 a missing credential variable exits 1 naming it

- test: `tests/test_cli.py::test_U131_a_missing_credential_variable_exits_1_naming_it_before_any_network_call` (new)
- red: `-k "test_U131_"` -> `AttributeError: 'NoneType' object has no attribute 'startswith'` (1 failed)
- green: live_run.py `_missing` check before any client is built. Suite -> 135 passed, 13 skipped
- refactor: none
- commit: `fdc3263a`

## Cycle: U132 a stop exits 1 with one line on stderr

- test: `tests/test_cli.py::test_U132_a_stop_exits_1_with_exactly_one_line_on_stderr` (new; before and after loading)
- red: (first-run pass, no red) (1 passed)
- green: none needed. Suite -> 136 passed, 13 skipped
- refactor: none
- mutant: harness/pipeline.py wrote a second line (`see run.json`) after the message -> `AssertionError: before loading  assert (2 == 1)` (1 failed); restored
- commit: `f74a99b1`

## Cycle: U133 a completed run prints the directory, metrics and cleanup reminder

- test: `tests/test_cli.py::test_U133_a_completed_run_prints_the_run_directory_the_headline_metrics_and_the_cleanup_reminder` (new)
- red: `-k "test_U133_"` -> `AssertionError: assert '<run dir>' in ''` (1 failed)
- green: live_run.py prints the summary; harness/pipeline.py `headline_lines`. Suite -> 137 passed, 13 skipped
- refactor: `_provenance_md` reuses `headline_lines`
- commit: `e0ee3046`

## Cycle: U134 no credential value in stdout or stderr

- test: `tests/test_cli.py::test_U134_no_credential_value_appears_in_stdout_or_stderr_for_any_subcommand` (new; run, cleanup, wipe and scan, success and stop, an MCP URL carrying `?key=`)
- red: `-k "test_U134_"` -> `assert 2 == 0` (cleanup was a usage error) (1 failed)
- green: live_run.py dispatches `cleanup`, `wipe` and `scan` through `harness/ops.py`. Suite -> 138 passed, 13 skipped
- refactor: none
- commit: `87a9ccb1`

## Flip: A4 through A16 (T031)

Each flip: the `@todo` decorator removed in its own commit, `-k "test_A<n>_"` -> `1 passed`, then the full suite. Their reds were recorded by the integrator (`NotImplementedError: live_run.main`). A12 stayed red until load.json existed.

- A4 `5e1ab204` (suite 141 passed, 12 skipped)
- A5 `5f6e15b7` (142, 11)
- A6 `19397c56` (143, 10)
- A7 `81c92783` (144, 9)
- A8 `cb437e7b` (145, 8)
- A9 `2633da64` (146, 7)
- A10 `f1c9b14e` (147, 6)
- A11 `fe47901c` (148, 5)
- A12 `959bafe1` (149, 4)
- A13 `e74cdc55` (150, 3)
- A14 `b1f95cf6` (151, 2)
- A15 `1c779b30` (152, 1)
- A16 `e4090d46` (153 passed, 0 skipped)
- `83ba429c` removes the now-unused `todo` definition. `RUN_TODO=1` and a plain run both report 153 passed, 3 subtests passed, 0 skipped.
