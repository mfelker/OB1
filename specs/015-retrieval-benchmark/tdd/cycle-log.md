# Cycle Log: Retrieval benchmark (Danny Mitchell's synthetic suite plus a live-run harness)

Append only. Newest last. Every entry's `red` block is the evidence that the test existed and failed before the implementation.

The code lives on `contrib/mfelker/retrieval-benchmark` (worktree `.worktrees/contrib-retrieval-benchmark`, cut from `upstream/main` `238df6ce`), which never carries `specs/` (constitution Principle V). This log lives on the spec branch `fork/spec-015-retrieval-benchmark`. Streams write their entries to `tdd/cycle-log.d/<stream>.md`, and the integrator folds them in here in behavior order (T033).

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` → `[tdd] suite feature=specs/015-retrieval-benchmark folder=recipes/retrieval-benchmark → empty baseline: folder does not exist yet` (exit 0). This is an empty baseline: `recipes/retrieval-benchmark/` is created by T003, so 0 tests ran. It is recorded as green under the profile's rule that an empty baseline is green. It is not a pass.
- commit: `9281cec8` (spec branch); code worktree at `238df6ce` (`upstream/main`)
- recorded: cycle 0, before any change

## Phase 1: the frozen import (T001–T006, integrator)

- T001: `git -C W fetch upstream`; `upstream/main` is still `238df6ce`, `W` clean on `contrib/mfelker/retrieval-benchmark`. No recut.
- T003: `Z` SHA-256 `ee89358d…094054` matched; unpacked into a fresh scratch dir (9 files, no symlinks, no paths outside it), copied and `cmp`-checked. Import commit `36d959d3` with the ZIP URL, hash, `Refs #529` and Danny's `Co-authored-by`. From `F`: `python3 -I -B -m unittest discover -s . -t .` → `Ran 12 tests … OK`; `python3 -B score.py` parsed equal to `sample-report.json` (`True`).
- Runner note: the system `python3` (3.15.2) has no pytest (`No module named pytest`), so integrator runs go through the profile adapter (`node .fork/ci/bin/tdd.mjs …`), whose cached venv has pytest.

## Cycle 1: A3 imported files keep their ZIP SHA-256 (with U1 red recorded)

- test: `tests/test_frozen_import.py::test_A3_imported_files_keep_their_zip_sha256` (new), written after the import commit and before the rename
- red: `node .fork/ci/bin/tdd.mjs single tests/test_frozen_import.py "test_A3_"`
  -> `E       FileNotFoundError: [Errno 2] No such file or directory: '…/recipes/retrieval-benchmark/BENCHMARK.md'` (tests=1 pass=0 fail=1)
- green: T005's pure rename commit `a633f179` (`R100 README.md → BENCHMARK.md`); no harness code involved. Single → tests=1 pass=1.
- refactor: none
- commit: `a9ec82ba` (test, committed after T005/T006 so the rename and extract commits stay pure, as tasks T004–T006 require)

## Cycle 2: U1 verify_mapping.py is BENCHMARK.md's code block verbatim

- test: `tests/test_frozen_import.py::test_U1_verify_mapping_is_the_benchmark_code_block_verbatim` (new, same session as A3)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_frozen_import.py "test_U1_"`
  -> `E       FileNotFoundError: [Errno 2] No such file or directory: '…/recipes/retrieval-benchmark/verify_mapping.py'` (tests=1 pass=0 fail=1)
- green: T006 extract commit `0742f94b` (the block written by a script with `open(…, "x")`, never retyped). Single → tests=1 pass=1.
- refactor: none
- commit: `a9ec82ba`

## Cycle 3: U2 verify_mapping.py keeps its pinned SHA-256

- test: `tests/test_frozen_import.py::test_U2_verify_mapping_keeps_its_pinned_sha256` (new)
- red: passed on its first run (the file already had the pinned hash), so the deliberate mutant check: `printf ' ' >> verify_mapping.py` (`git status` → `M verify_mapping.py`), then `node .fork/ci/bin/tdd.mjs single tests/test_frozen_import.py "test_U2_"`
  -> `E       AssertionError: assert 'a10052bb8e91...c0e2461314130' == 'bbbf0424a20d...706f4370c850d'` (fail=1)
- restore: `git checkout -- verify_mapping.py`; status clean; SHA-256 back to `bbbf0424a20d…`
- green: suite `node .fork/ci/bin/tdd.mjs suite` -> tests=15 pass=15 fail=0 (Danny's 12 collected by pytest, plus A3, U1, U2)
- refactor: none
- commit: `a9ec82ba`
- note: U2 is test-after by construction (the pin needs the extracted bytes); the mutant shows it detects a change.

## Foundation (T007–T010, integrator)

- T007 seams `f24d353e`: `harness/types.py` (Response, TransportError, Transport, ToolOutcome, ConsumerReply, Stop, Credentials), `harness/pipeline.py` (Options, Deps), throwing stubs for every module and `live_run.main(argv, *, environ, transport, read_line, out, err, run_child, clock)`. Suite 15/15.
- T008 helpers `d6d20d47`: `tests/helpers/{env,paths,fake_transport,fake_brain,fake_openrouter}.py`. Throwaway self-check (not committed, no behavior row): a bad key → `-32001`; 19 captures → `content-range: */19`; the real `verify_mapping.py` on the fake export → `Verified 19/19 backend IDs.`; unfiltered `DELETE` → 400; `id=not.is.null` → 204, 0 rows; default chat reply for case 1 → `supported`.
- T010: `node .fork/ci/bin/run-folder.mjs --path recipes/retrieval-benchmark --mode strict --origin fork` from `W` → `pass`, python runtime `15 passed, 13 skipped, 3 subtests passed`.
- Runner note for streams: the system `python3` has no pytest. Streams run `uv run -q --no-project --with pytest python -m pytest …` (uv 0.13.7) in their own worktree.

## Outer loop opened: A4–A16 reds (T009)

- tests: `tests/test_acceptance.py::test_A4_…` through `::test_A16_…` (new, 13 tests), committed skipped (`skipif(not RUN_TODO)`) in `3238b808`
- red: `RUN_TODO=1 node .fork/ci/bin/tdd.mjs file tests/test_acceptance.py`
  -> `13 E       NotImplementedError: live_run.main` (tests=13 pass=0 fail=13); every failure is the stub the scenario drives
- suite with the todos skipped: `node .fork/ci/bin/tdd.mjs suite` -> tests=15 pass=15 fail=0
- note: A15's row said "trailing whitespace trimmed", but no corpus text has leading or trailing whitespace (checked: 0 of 19), so the fake stores one text with its last character dropped. The row wording is corrected to match; the rule (an exact-text join failure) is unchanged.

## US1: Danny's scorer characterized (T012, T013, integrator)

Each row's test passes on untouched code (characterization). Each was verified on a fresh `shutil.copytree` of `F` in the scratchpad: one `score.py` line replaced (the old text asserted to occur exactly once, the replacement confirmed by `diff`), then `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k <test name> <file>` run in the copy, then the copy deleted. `F/score.py` was never touched (`git status --short score.py` empty after all runs). Each row is set to `BASELINE`.
- A1 and A2 tests: new file `tests/test_offline_scorer.py`, commit `230bc531`; both green on first run (characterization).
- suite after: `node .fork/ci/bin/tdd.mjs suite` -> tests=17 pass=17 fail=0 (13 acceptance todos skipped)

- U4 `test_frozen_reference_and_sample_report`: mutant `"recall_at_5": rate(sum(rank <= 5 for` → `rank <= 6` -> `AssertionError: {'numerator': 7.0, 'denominator': 7, 'value': 1.0} != {'numerator': 5.5, 'denominator': 7, 'value': 0.7857142857142857}` (killed); restore: copy deleted
- U5 `test_returned_order_overrides_scores_and_keeps_cutoff`: mutant `enumerate(ranked_ids, start=1)` → `start=0` -> `AssertionError: 5 != 6` (killed); restore: copy deleted
- U6 `test_equivalent_copies_take_slots_and_earn_one_support_unit`: mutant `distinct_groups = len({groups[record_id] for record_id in ranked_ids})` → `len(set(ranked_ids))` -> `AssertionError: {'numerator': 0, 'denominator': 2, 'value': 0.0} != {'numerator': 1, 'denominator': 2, 'value': 0.5}` (killed); restore: copy deleted
- U7 `test_repeated_exact_result_id_is_rejected`: mutant drop `or record_id in seen` from the result-ID check -> `AssertionError: InvalidInput not raised` (killed); restore: copy deleted
- U8 `test_partial_support_has_recall_credit_but_no_decision_credit`: mutant `len(found) == required_count` → `len(found) > 0` -> `AssertionError: True is not false` (killed); restore: copy deleted
- U9 `test_abstention_needs_explicit_outcome_and_success`: mutant `(insufficient and outcome == "insufficient_evidence")` → `(insufficient)` -> `AssertionError: True is not false` (killed); restore: copy deleted
- U10 `test_answerable_error_keeps_macro_denominator`: mutant `answerable = [… if not case["insufficient_evidence"]]` → `… and case["status"] == "ok"]` -> `AssertionError: {'numerator': 6.0, 'denominator': 6, 'value': 1.0} != {'numerator': 6, 'denominator': 7, 'value': 0.8571428571428571}` (killed); restore: copy deleted
- U11 `test_unknown_result_id_is_rejected`: mutant drop `or record_id not in record_ids` from the result-ID check -> `KeyError: 'unmapped-id' (the test fails: no InvalidInput)` (killed); restore: copy deleted
- U12 `test_score_must_fit_a_finite_number`: mutant `if "score" in result and not is_number(…)` → `if False and …` -> `AssertionError: InvalidInput not raised (3 subtests failed)` (killed); restore: copy deleted
- U13 `test_eleven_rows_are_rejected`: mutant `len(results) > RANK_LIMIT` → `> RANK_LIMIT + 1` -> `AssertionError: InvalidInput not raised` (killed); restore: copy deleted
- U14 `test_missing_case_is_rejected`: mutant drop `or len(entries) != len(case_ids)` -> `KeyError: 'c-multifact' (the test fails: no InvalidInput)` (killed); restore: copy deleted
- U15 `test_observed_rankings_keep_reported_settings_and_unverified_label`: mutant `"evidence_class": "synthetic_contract" if synthetic else "supplied_observations_unverified"` → `"synthetic_contract"` -> `AssertionError: 'synthetic_contract' != 'supplied_observations_unverified'` (killed); restore: copy deleted
- A1 `test_A1_default_score_run_prints_the_sample_report`: mutant `"recall_cutoffs": [5, 10]` → `[5]` -> `AssertionError: assert {'schema_vers...ontract', ...} == {'schema_vers...ontract', ...}` (killed); restore: copy deleted
- A2 `test_A2_pytest_collects_and_passes_dannys_twelve_tests_unchanged`: mutant `rate`: `… if denominator else None` → `else 0` -> `AssertionError: ....F....... (11 passed, 1 failed: test_frozen_reference_and_sample_report)` (killed); restore: copy deleted

Finding (not fixable here, frozen): the first U4 mutant, `rank <= 5` → `rank < 5`, **survived** Danny's whole `test_frozen_reference_and_sample_report` (1 passed). No supporting record in the contract observations sits at exactly rank 5, so the inclusive edge of the @5 cutoff is unpinned by the frozen suite. The other side (`<= 6`) is pinned (c-exact's support is at rank 6). Reported for the owner and for #529; the harness never computes recall itself, so it carries no own test for this.

## Stream D merged (T022, T023; docs, no behavior rows)

- Commits `c1df6046` (metadata) and `f5973daf` (README) on `contrib/mfelker/retrieval-benchmark-docs`; they touch only `README.md` and `metadata.json`, and both carry the trailers. Stream gates: markdownlint 0 issues, `metadata.json` valid against `.github/metadata.schema.json`, no key-like strings, relative links resolve.
- Merged into `W` as `8922b3e0` (`--no-ff`). Suite after: tests=17 pass=17 fail=0.

## Stream O: operations (U61–U85), folded from cycle-log.d/ops.md

Integrator verification before merge (`3cdeee43`): `git diff --name-only 3238b808..contrib/mfelker/retrieval-benchmark-ops` lists only `harness/{settings,ops}.py` and `tests/test_{settings,ops}.py`; all 25 commits carry the trailers; every `commit:` sha below is on the branch. The full suite passed at each of the 25 commits in a throwaway detached worktree (16 → 40 passed, 13 skipped, one test added per commit). Reds replayed (test from the commit, code from its parent): U65 `6037777d` → `Failed: DID NOT RAISE Stop`; U71 `5a5ecc00` → `Failed: DID NOT RAISE Stop`. Mutants re-applied by the integrator on the head copy: `if typed.endswith("\n"):` → `if False:` fails U77 (`Stop: input did not match the target identifier`); `for value in values if value]` → `for value in values]` fails U85 (`assert ['…/plain.txt'] == []`); both restored, tree clean.

Stream incidents (reported by the stream, checked): the C and O streams shared one scratchpad directory and overwrote each other's helper scripts. One of C's scripts committed O's uncommitted U62 test as "U16" in O's worktree, and O folded it into U62 with a local rebase before anything was pushed. O also removed a stray "U61" entry it had appended to C's log. Separately, O once committed on a red suite (U70's fake count sequence conflicted with U71) and amended the U70 test fix into the U71 commit, so U71's commit also changes U70's test. No red commit remains: every commit is green (above). After the rebase, O remapped its log's shas.

## Cycle: U61 load_credentials reads env

- test: `tests/test_settings.py::test_U61_reads_five_variables_from_environment` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U61_" tests/` -> `NotImplementedError: settings.load_credentials` (1 failed)
- green: harness/settings.py:17 load_credentials maps five env names to Credentials. Suite -> 16 passed, 13 skipped
- refactor: none
- commit: `ef918863`

## Cycle: U62 env file KEY=value lines, blanks/comments ignored

- test: `tests/test_settings.py::test_U62_env_file_lines_read_ignoring_blanks_and_comments` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U62_" tests/` -> `AssertionError: assert None == 'file-mcp-key'` (1 failed)
- green: harness/settings.py:_read_env_file added; load_credentials falls back to file values. Suite -> 17 passed, 13 skipped
- refactor: none
- commit: `66e52317`

## Cycle: U63 environment wins over env file

- test: `tests/test_settings.py::test_U63_environment_wins_over_env_file` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U63_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: U62 implementation already prefers environ. Suite -> 18 passed, 13 skipped
- refactor: none
- mutant: harness/settings.py load_credentials: swapped precedence to from_file.get(name, environ.get(name)) -> E AssertionError: assert 'from-file' == 'from-env' (1 failed); restored exactly
- commit: `652525e0`

## Cycle: U64 env file mode 600 accepted

- test: `tests/test_settings.py::test_U64_env_file_with_mode_600_is_accepted` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U64_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: no mode check exists yet. Suite -> 19 passed, 13 skipped
- refactor: none
- mutant: harness/settings.py _read_env_file: inserted 'raise ValueError' before open -> E ValueError: x (1 failed); restored exactly
- commit: `964889ed`

## Cycle: U65 env file mode 640/604 refused, names mode

- test: `tests/test_settings.py::test_U65_env_file_with_group_or_other_bits_is_refused` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U65_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:_read_env_file raises Stop naming the octal mode when mode & 0o077. Suite -> 20 passed, 13 skipped
- refactor: none
- commit: `6037777d`

## Cycle: U66 validate_revision accepts 40 lowercase hex

- test: `tests/test_settings.py::test_U66_revision_of_40_lowercase_hex_is_accepted` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U66_" tests/` -> `NotImplementedError: settings.validate_revision` (1 failed)
- green: harness/settings.py:validate_revision returns value. Suite -> 21 passed, 13 skipped
- refactor: none
- commit: `41217cef`

## Cycle: U67 validate_revision rejects 39/41 chars

- test: `tests/test_settings.py::test_U67_revision_of_39_or_41_characters_is_rejected` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U67_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:validate_revision raises Stop when len != 40. Suite -> 22 passed, 13 skipped
- refactor: none
- commit: `7809d3a1`

## Cycle: U68 validate_revision rejects uppercase hex

- test: `tests/test_settings.py::test_U68_revision_with_uppercase_hex_is_rejected` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U68_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:validate_revision uses fullmatch of [0-9a-f]{40}. Suite -> 23 passed, 13 skipped
- refactor: length check replaced by regex fullmatch (covers U67)
- commit: `8ee7ff96`

## Cycle: U69 cleanup one filtered delete of the 19 IDs

- test: `tests/test_ops.py::test_U69_cleanup_deletes_exactly_the_maps_backend_ids_in_one_call` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U69_" tests/` -> `NotImplementedError: ops.cleanup` (1 failed)
- green: harness/ops.py:cleanup reads verified-map.json and calls rest.delete_ids once. Suite -> 24 passed, 13 skipped
- refactor: none
- commit: `315918da`

## Cycle: U70 cleanup succeeds on count 0

- test: `tests/test_ops.py::test_U70_cleanup_succeeds_when_count_afterwards_is_zero` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U70_" tests/` -> `E AssertionError: assert ('delete_ids'...'id-05', ...]) == ('count',)` (1 failed)
- green: harness/ops.py:cleanup calls rest.count() after the delete. Suite -> 25 passed, 13 skipped
- refactor: none
- commit: `1275db9c`

## Cycle: U71 cleanup fails and names wipe when count > 0

- test: `tests/test_ops.py::test_U71_cleanup_fails_naming_wipe_when_count_afterwards_is_above_zero` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U71_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/ops.py:cleanup raises Stop naming wipe when count != 0. Suite -> 26 passed, 13 skipped
- refactor: none
- commit: `5a5ecc00`

## Cycle: U72 cleanup with no map fails before any request

- test: `tests/test_ops.py::test_U72_cleanup_without_a_map_fails_before_any_request` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U72_" tests/` -> `FileNotFoundError: [Errno 2] No such file or directory: '.../verified-map.json'` (1 failed)
- green: harness/ops.py:cleanup raises Stop when verified-map.json is missing, before any rest call. Suite -> 27 passed, 13 skipped
- refactor: none
- commit: `ffdf389b`

## Cycle: U73 wipe shows identifier and count before asking

- test: `tests/test_ops.py::test_U73_wipe_shows_identifier_and_count_before_asking` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U73_" tests/` -> `NotImplementedError: ops.wipe` (1 failed)
- green: harness/ops.py:wipe writes identifier+count, reads one line, stops unless it equals the identifier. Suite -> 28 passed, 13 skipped
- refactor: none
- commit: `1167cbcf`

## Cycle: U74 wipe on count 0 returns without reading

- test: `tests/test_ops.py::test_U74_wipe_on_count_zero_returns_without_reading_input` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U74_" tests/` -> `E AssertionError: must not read input` (1 failed)
- green: harness/ops.py:wipe returns early when count == 0. Suite -> 29 passed, 13 skipped
- refactor: none
- commit: `49599260`

## Cycle: U75 wipe wrong identifier deletes nothing and fails

- test: `tests/test_ops.py::test_U75_wipe_with_a_different_identifier_deletes_nothing_and_fails` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U75_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: U73 mismatch check already stops. Suite -> 30 passed, 13 skipped
- refactor: none
- mutant: harness/ops.py wipe: replaced 'if typed != identifier:' with 'if False:' -> E Failed: DID NOT RAISE Stop (1 failed); restored exactly
- commit: `1fad7780`

## Cycle: U76 wipe leading space rejected (only trailing newline stripped)

- test: `tests/test_ops.py::test_U76_wipe_with_a_leading_space_deletes_nothing_and_fails` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U76_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: U73 strips only one trailing newline. Suite -> 31 passed, 13 skipped
- refactor: none
- mutant: harness/ops.py wipe: replaced the endswith/strip-one-newline lines with 'typed = typed.strip()' -> E Failed: DID NOT RAISE Stop (1 failed); restored exactly
- commit: `fa850bfa`

## Cycle: U77 wipe exact identifier -> delete_all then count 0

- test: `tests/test_ops.py::test_U77_wipe_with_the_exact_identifier_deletes_all_then_confirms_zero` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U77_" tests/` -> `E AssertionError: assert 0 == 1 (calls.count('delete_all'))` (1 failed)
- green: harness/ops.py:wipe calls delete_all, then count, Stop if rows remain. Suite -> 32 passed, 13 skipped
- refactor: none
- commit: `d143facf`

## Cycle: U78 scan reports file with the MCP key

- test: `tests/test_ops.py::test_U78_scan_reports_a_file_containing_the_mcp_key` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U78_" tests/` -> `NotImplementedError: ops.scan` (1 failed)
- green: harness/ops.py:scan walks run_dir and returns paths whose bytes contain the MCP key. Suite -> 33 passed, 13 skipped
- refactor: none
- commit: `ed3abeb1`

## Cycle: U79 scan reports file with the service-role key

- test: `tests/test_ops.py::test_U79_scan_reports_a_file_containing_the_service_role_key` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U79_" tests/` -> `E AssertionError: assert [] == ['/private/va..._c0/leak.txt']` (1 failed)
- green: harness/ops.py:scan needles include service_role_key. Suite -> 34 passed, 13 skipped
- refactor: none
- commit: `0aeaeb4f`

## Cycle: U80 scan reports file with the OpenRouter key

- test: `tests/test_ops.py::test_U80_scan_reports_a_file_containing_the_openrouter_key` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U80_" tests/` -> `E AssertionError: assert [] == ['/private/va..._c0/leak.txt']` (1 failed)
- green: harness/ops.py:scan needles include openrouter_key. Suite -> 35 passed, 13 skipped
- refactor: none
- commit: `370ae93a`

## Cycle: U81 scan reports file with key= value from mcp_url

- test: `tests/test_ops.py::test_U81_scan_reports_a_file_containing_the_key_value_from_the_mcp_url` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U81_" tests/` -> `E AssertionError: assert [] == ['/private/va..._c0/leak.txt']` (1 failed)
- green: harness/ops.py:scan adds the mcp_url query 'key' values to the needles. Suite -> 36 passed, 13 skipped
- refactor: none
- commit: `a99d98f5`

## Cycle: U82 scan reports generic key shapes

- test: `tests/test_ops.py::test_U82_scan_reports_files_containing_generic_key_shapes` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U82_" tests/` -> `E AssertionError: assert [] == ['/private/va...0/secret.txt']` (1 failed)
- green: harness/ops.py:_SHAPES regex (sb_secret_, sk-or-, JWT triple) checked in scan. Suite -> 37 passed, 13 skipped
- refactor: none
- commit: `37d25136`

## Cycle: U83 scan lists paths only, never matched text

- test: `tests/test_ops.py::test_U83_scan_output_lists_paths_only_never_the_matched_text` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U83_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: scan already returns paths only. Suite -> 38 passed, 13 skipped
- refactor: none
- mutant: harness/ops.py scan: appended ': ' + file text to each hit -> E AssertionError: assert ['/private/va...YWNlaG9sZGVy'] == ['/private/va...at0/leak.txt'] (1 failed); restored exactly
- commit: `f3565d53`

## Cycle: U84 scan on a clean directory returns []

- test: `tests/test_ops.py::test_U84_scan_on_a_clean_directory_returns_no_hit` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U84_" tests/` -> `(first-run pass, no red)` (1 passed)
- green: none needed: scan already returns [] when nothing matches. Suite -> 39 passed, 13 skipped
- refactor: none
- mutant: harness/ops.py scan: replaced match condition with 'if True:' -> E AssertionError: assert ['/private/va...ested/b.json'] == [] (1 failed); restored exactly
- commit: `d05933f3`

## Cycle: U85 unset/empty credential is not searched for

- test: `tests/test_ops.py::test_U85_unset_credentials_are_not_searched_for` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U85_" tests/` -> `E AssertionError: assert ['/private/va...e0/plain.txt'] == []` (1 failed)
- green: harness/ops.py:scan filters None/empty values out of the needle list. Suite -> 40 passed, 13 skipped
- refactor: none (needle list built from one filtered values list)
- commit: `1218cb54`

## Stream C: clients (U16–U60), folded from cycle-log.d/clients.md

Integrator verification before merge: `git diff --name-only 3238b808..contrib/mfelker/retrieval-benchmark-clients` lists only `harness/{http,mcp,rest,consumer}.py` and `tests/test_{http,mcp,rest,consumer}.py`; all 45 commits carry the trailers; every `commit:` sha below is on the branch. The full suite passed at each of the 45 commits in a throwaway detached worktree (16 → 60 passed, one test added per commit, 0 failed). Reds replayed (test from the commit, code from its parent): U44 `b20683ab` → `Failed: DID NOT RAISE Stop`; U53 `fb2befd2` → `AssertionError: assert ConsumerReply… == ConsumerReply…`. Mutants re-applied by the integrator on the head copy, each killed and restored: the label check with `.strip()` fails U54; `if not ids:` → `if False:` fails U42 (`DID NOT RAISE ValueError`); an extra `limit` argument added to every tool call fails U25. Tree clean after.

Stream incidents (reported, checked): the shared-scratchpad collision with stream O (see stream O's section). C's own first U16 attempt ran in `rb-ops` as `696ae789`; that object is on no branch (`git branch --contains` empty), so nothing of it was merged. C redid U16 as `53dcf2ef`. U54–U56 were written together and split into three commits, each with its own mutant. U60's committed test raises through the `refuse` helper ("connection refused"), while its recorded red used a throwing lambda ("timed out").

Gaps C reported (not on the list when it ran), now added as their own behaviors: U136 (a `search` text that isn't `{"results": [...]}` is an error case), U137 (transport or non-2xx failures in preflight stop cleanly), U138 (REST or transport failure after loading stops naming `wipe`), and U139 (a malformed 200 chat body gives no label and an error message, task T059).

## Cycle: U16 HTTP error status is a response

- test: `tests/test_http.py::test_U16_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U16_" tests/` -> `NotImplementedError: harness.http.urllib_transport` (1 failed)
- green: harness/http.py:urllib_transport builds a urllib Request, returns Response for success and for HTTPError. Suite -> 16 passed, 13 skipped
- refactor: none
- commit: `53dcf2ef`

## Cycle: U17 header names lower-cased

- test: `tests/test_http.py::test_U17_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U17_" tests/` -> `KeyError: 'content-range'` (1 failed)
- green: harness/http.py:_lower applied to both Response paths. Suite -> 17 passed, 13 skipped
- refactor: none
- commit: `3255196a`

## Cycle: U18 refused connection raises TransportError

- test: `tests/test_http.py::test_U18_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U18_" tests/` -> `urllib.error.URLError: <urlopen error [Errno 61] Connection refused>` (1 failed)
- green: harness/http.py: URLError/OSError -> TransportError('request failed: <type>'). Suite -> 18 passed, 13 skipped
- refactor: none
- commit: `ee2fc828`

## Cycle: U19 slow server raises TransportError

- test: `tests/test_http.py::test_U19_...` (new)
- red: passed on first run (`-k "test_U19_"` -> 1 passed); mutant below
- green: no change needed (the OSError arm from U18 already covers the read timeout). Suite -> 19 passed, 13 skipped
- refactor: none
- mutant: timeout=timeout -> timeout=30 in urlopen, test failed with 'Failed: DID NOT RAISE TransportError', restored (git diff clean)
- commit: `bb33ab67`

## Cycle: U20 TransportError message holds no header value

- test: `tests/test_http.py::test_U20_...` (new)
- red: passed on first run (`-k "test_U20_"` -> 1 passed); mutant below
- green: no change needed (U18 message names only the exception type). Suite -> 20 passed, 13 skipped
- refactor: none
- mutant: appended str(headers) to the TransportError message, failing line: E assert 'header-secret-value-0042' not in "request fai...value-0042'}"; restored with git checkout (clean). A first mutant attempt did not apply (sed mismatch) and is not counted.
- commit: `1999ea76`

## Cycle: U21 each call is one JSON-RPC 2.0 POST

- test: `tests/test_mcp.py::test_U21_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U21_" tests/` -> `NotImplementedError: McpClient.list_tools` (1 failed)
- green: harness/mcp.py:_post builds the JSON-RPC request and sends it with timeout; list_tools posts tools/list. Suite -> 21 passed, 13 skipped
- refactor: none
- commit: `cb116784`

## Cycle: U22 list_tools returns names from a plain JSON reply

- test: `tests/test_mcp.py::test_U22_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U22_" tests/` -> `AssertionError: assert [] == ['search', 'capture_thought']` (1 failed)
- green: harness/mcp.py:list_tools parses the JSON body and returns tool names. Suite -> 22 passed, 13 skipped
- refactor: none
- commit: `dee25c9c`

## Cycle: U23 SSE data lines read like plain JSON

- test: `tests/test_mcp.py::test_U23_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U23_" tests/` -> `json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (1 failed)
- green: harness/mcp.py:_decode reads JSON or joins SSE data: lines. Suite -> 23 passed, 13 skipped
- refactor: none
- commit: `385487a0`

## Cycle: U24 unauthorized -32001 stops, rows_loaded false

- test: `tests/test_mcp.py::test_U24_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U24_" tests/` -> `KeyError: 'result'` (1 failed)
- green: harness/mcp.py:list_tools raises Stop(rows_loaded=False) on a JSON-RPC error, naming code and message. Suite -> 24 passed, 13 skipped
- refactor: none
- commit: `20c55c7e`

## Cycle: U25 search sends only query

- test: `tests/test_mcp.py::test_U25_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U25_" tests/` -> `NotImplementedError: McpClient.call_tool` (1 failed)
- green: harness/mcp.py:call_tool posts tools/call with name and arguments as given. Suite -> 25 passed, 13 skipped
- refactor: none
- commit: `385164c3`

## Cycle: U26 JSON-RPC error reply gives ok false

- test: `tests/test_mcp.py::test_U26_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U26_" tests/` -> `AttributeError: 'NoneType' object has no attribute 'ok'` (1 failed)
- green: harness/mcp.py:call_tool returns ToolOutcome(False, None, None, json of error) on an error reply. Suite -> 26 passed, 13 skipped
- refactor: none
- commit: `d17fd688`

## Cycle: U27 isError result gives ok false

- test: `tests/test_mcp.py::test_U27_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U27_" tests/` -> `AttributeError: 'NoneType' object has no attribute 'ok'` (1 failed)
- green: harness/mcp.py:call_tool joins result text and returns ToolOutcome(False, text, True, None) for isError. Suite -> 27 passed, 13 skipped
- refactor: none
- commit: `4d9eea24`

## Cycle: U28 non-2xx HTTP answer gives ok false

- test: `tests/test_mcp.py::test_U28_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U28_" tests/` -> `json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (1 failed)
- green: harness/mcp.py:call_tool checks the HTTP status before decoding; error is 'HTTP <status>'. Suite -> 28 passed, 13 skipped
- refactor: none
- commit: `808eaedd`

## Cycle: U29 TransportError gives ok false

- test: `tests/test_mcp.py::test_U29_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U29_" tests/` -> `harness.types.TransportError: timed out` (1 failed)
- green: harness/mcp.py:call_tool catches TransportError into ToolOutcome(False, None, None, message). Suite -> 29 passed, 13 skipped
- refactor: none
- commit: `ff71cd31`

## Cycle: U30 text parsing to empty results gives ok true

- test: `tests/test_mcp.py::test_U30_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U30_" tests/` -> `assert None == ToolOutcome(ok=True, text='{"results": []}', is_error=False, error=None)` (1 failed)
- green: harness/mcp.py:call_tool returns ToolOutcome(True, text, False, None) for a normal result. Suite -> 30 passed, 13 skipped
- refactor: none
- commit: `d644d39c`

## Cycle: U31 failed call is sent exactly once

- test: `tests/test_mcp.py::test_U31_...` (new)
- red: passed on first run (`-k "test_U31_"` -> 1 passed); mutant below
- green: no change needed (no retry exists). Suite -> 31 passed, 13 skipped
- refactor: none
- mutant: added a second self._post inside the HTTP-failure branch of call_tool; failing line: AssertionError: http / assert 2 == 1; restored with git checkout (clean)
- commit: `5ef7b948`

## Cycle: U32 identifier is the project ref

- test: `tests/test_rest.py::test_U32_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U32_" tests/` -> `NotImplementedError: RestClient.identifier` (1 failed)
- green: harness/rest.py:identifier returns the first host label. Suite -> 32 passed, 13 skipped
- refactor: none
- commit: `2c8d28ec`

## Cycle: U33 identifier is host:port for other URLs

- test: `tests/test_rest.py::test_U33_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U33_" tests/` -> `AssertionError: assert '10' == '10.0.0.5:8000'` (1 failed)
- green: harness/rest.py:identifier returns netloc unless host ends .supabase.co. Suite -> 33 passed, 13 skipped
- refactor: none
- commit: `7164964b`

## Cycle: U34 JWT key sent as apikey and bearer

- test: `tests/test_rest.py::test_U34_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U34_" tests/` -> `NotImplementedError: RestClient.count` (1 failed)
- green: harness/rest.py:_send builds auth headers (apikey; bearer when key has three dot parts); count sends HEAD. Suite -> 34 passed, 13 skipped
- refactor: none (the three-part test went in with this cycle, so U35 is a first-run pass)
- commit: `2f0edee4`

## Cycle: U35 non-JWT key only apikey

- test: `tests/test_rest.py::test_U35_...` (new)
- red: passed on first run (`-k "test_U35_"` -> 1 passed); mutant below
- green: no change needed (U34 cycle already gates bearer on JWT form). Suite -> 35 passed, 13 skipped
- refactor: none
- mutant: bearer condition replaced by 'if True:'; failing line: AssertionError: assert 'Bearer sb_secret_test0001' is None; restored via git checkout (clean)
- commit: `6ba93dbb`

## Cycle: U36 count reads */5

- test: `tests/test_rest.py::test_U36_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U36_" tests/` -> `assert None == 5` (1 failed)
- green: harness/rest.py:count sends HEAD with prefer count=exact and returns the number after the slash. Suite -> 36 passed, 13 skipped
- refactor: none
- commit: `9ed0dffe`

## Cycle: U37 count reads */0

- test: `tests/test_rest.py::test_U37_...` (new)
- red: passed on first run (`-k "test_U37_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 37 passed, 13 skipped
- refactor: none
- mutant: count return wrapped in max(1, ...); failing line: assert 1 == 0; restored via git checkout (clean)
- commit: `ccedb4e2`

## Cycle: U38 export returns array unchanged

- test: `tests/test_rest.py::test_U38_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U38_" tests/` -> `NotImplementedError: RestClient.export` (1 failed)
- green: harness/rest.py:export GETs select=id,content and json-decodes the body. Suite -> 38 passed, 13 skipped
- refactor: none
- commit: `c97e4261`

## Cycle: U39 embedding_dimensions counts JSON array

- test: `tests/test_rest.py::test_U39_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U39_" tests/` -> `NotImplementedError: RestClient.embedding_dimensions` (1 failed)
- green: harness/rest.py:embedding_dimensions GETs select=embedding&limit=1 and returns len of the first row's embedding. Suite -> 39 passed, 13 skipped
- refactor: none
- commit: `154ac368`

## Cycle: U40 embedding_dimensions counts pgvector text

- test: `tests/test_rest.py::test_U40_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U40_" tests/` -> `assert 45 == 8` (1 failed)
- green: harness/rest.py:embedding_dimensions json-decodes a string vector before len. Suite -> 40 passed, 13 skipped
- refactor: none
- commit: `a9b9ebac`

## Cycle: U41 delete_ids sends in-filter

- test: `tests/test_rest.py::test_U41_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U41_" tests/` -> `NotImplementedError: RestClient.delete_ids` (1 failed)
- green: harness/rest.py:delete_ids sends DELETE id=in.(ids joined by comma). Suite -> 41 passed, 13 skipped
- refactor: none
- commit: `69fde6ae`

## Cycle: U42 delete_ids([]) raises, no request

- test: `tests/test_rest.py::test_U42_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U42_" tests/` -> `Failed: DID NOT RAISE ValueError` (1 failed)
- green: harness/rest.py:delete_ids raises ValueError on an empty list before sending. Suite -> 42 passed, 13 skipped
- refactor: none
- commit: `b2f34250`

## Cycle: U43 delete_all sends id=not.is.null

- test: `tests/test_rest.py::test_U43_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U43_" tests/` -> `NotImplementedError: RestClient.delete_all` (1 failed)
- green: harness/rest.py:delete_all sends DELETE id=not.is.null. Suite -> 43 passed, 13 skipped
- refactor: none
- commit: `c6555687`

## Cycle: U44 non-2xx stops with status + message

- test: `tests/test_rest.py::test_U44_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U44_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/rest.py:_send raises Stop('Supabase REST answered <status>[: <message>]') on non-2xx;_message reads only the body's message field. Suite -> 44 passed, 13 skipped
- refactor: none
- commit: `b20683ab`

## Cycle: U45 no unfiltered DELETE across all methods

- test: `tests/test_rest.py::test_U45_...` (new)
- red: passed on first run (`-k "test_U45_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 45 passed, 13 skipped
- refactor: none
- mutant: delete_all sent DELETE with empty query; failing line: harness.types.Stop: Supabase REST answered 400: DELETE requires a WHERE clause (the fake refuses it, so the test fails before reaching its filter assertion); restored via git checkout (clean)
- commit: `be2631d3`

## Cycle: U46 PROMPT_TEXT equals ob1-consumer-v1 block

- test: `tests/test_consumer.py::test_U46_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U46_" tests/` -> `assert None == 'Decide whether the evidence supports a complete answer to the question.\n...` (1 failed)
- green: harness/consumer.py:PROMPT_TEXT set to the BENCHMARK.md block verbatim. Suite -> 46 passed, 13 skipped
- refactor: none
- commit: `2c642652`

## Cycle: U47 check_key sends GET /key

- test: `tests/test_consumer.py::test_U47_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U47_" tests/` -> `NotImplementedError: Consumer.check_key` (1 failed)
- green: harness/consumer.py:check_key sends GET BASE/key with the bearer header and timeout. Suite -> 47 passed, 13 skipped
- refactor: none
- commit: `ed5dd02c`

## Cycle: U48 check_key 401 stops

- test: `tests/test_consumer.py::test_U48_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U48_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/consumer.py:check_key raises Stop(rows_loaded=False) for any non-200. Suite -> 48 passed, 13 skipped
- refactor: none
- commit: `bf24dbb6`

## Cycle: U49 decide request shape

- test: `tests/test_consumer.py::test_U49_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U49_" tests/` -> `NotImplementedError: Consumer.decide` (1 failed)
- green: harness/consumer.py:decide posts model, [system PROMPT_TEXT, user json.dumps(ensure_ascii=False)] with bearer. Suite -> 49 passed, 13 skipped
- refactor: none
- commit: `1d2a93ba`

## Cycle: U50 settings merged

- test: `tests/test_consumer.py::test_U50_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U50_" tests/` -> `KeyError: 'max_tokens'` (1 failed)
- green: harness/consumer.py:decide starts the body from settings, then sets model and messages. Suite -> 50 passed, 13 skipped
- refactor: none
- commit: `dac79ce9`

## Cycle: U51 empty evidence sent as []

- test: `tests/test_consumer.py::test_U51_...` (new)
- red: passed on first run (`-k "test_U51_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 51 passed, 13 skipped
- refactor: none
- mutant: evidence -> 'evidence or None' in decide; failing line: {'evidence': None} != {'evidence': []}; restored via git checkout (clean)
- commit: `5ac2d4d4`

## Cycle: U52 supported label

- test: `tests/test_consumer.py::test_U52_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U52_" tests/` -> `assert None == ConsumerReply(label='supported', reply_text='supported', served_model='anthropic/claude-test-20261201', ...)` (1 failed)
- green: harness/consumer.py:decide parses choices[0].message.content/model/provider/usage into ConsumerReply; label only for 'supported'. Suite -> 52 passed, 13 skipped
- refactor: none
- commit: `fd543bec`

## Cycle: U53 insufficient_evidence label

- test: `tests/test_consumer.py::test_U53_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U53_" tests/` -> `label: None != 'insufficient_evidence'` (1 failed)
- green: harness/consumer.py:LABELS tuple; label = content if content in LABELS. Suite -> 53 passed, 13 skipped
- refactor: none
- commit: `fb2befd2`

## Cycle: U54 leading-space content gives no label

- test: `tests/test_consumer.py::test_U54_...` (new)
- red: passed on first run (`-k "test_U54_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 54 passed, 13 skipped
- refactor: none
- mutant: label test changed to content.strip() in LABELS; failing line: label: ' supported' != None; restored via git checkout (clean)
- commit: `ce40d3bf`

## Cycle: U55 capitalised content gives no label

- test: `tests/test_consumer.py::test_U55_...` (new)
- red: passed on first run (`-k "test_U55_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 55 passed, 13 skipped
- refactor: none
- mutant: label test changed to content.lower() in LABELS; failing line: label: 'Supported' != None; restored via git checkout (clean)
- commit: `070914bd`

## Cycle: U56 trailing-period content gives no label

- test: `tests/test_consumer.py::test_U56_...` (new)
- red: passed on first run (`-k "test_U56_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 56 passed, 13 skipped
- refactor: none
- mutant: label test changed to content.rstrip('.') in LABELS; failing line: label: 'supported.' != None; restored via git checkout (clean)
- commit: `c859d719`

## Cycle: U57 success records allowed fields

- test: `tests/test_consumer.py::test_U57_...` (new)
- red: passed on first run (`-k "test_U57_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 57 passed, 13 skipped
- refactor: none
- mutant: served_model taken from self.model instead of the reply's model; failing line: AssertionError: assert 'anthropic/claude-test' == 'anthropic/cl...test-20261201'; restored via git checkout (clean)
- commit: `58cc7b5e`

## Cycle: U58 error body records only error.message

- test: `tests/test_consumer.py::test_U58_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U58_" tests/` -> `KeyError: 'choices'` (1 failed)
- green: `harness/consumer.py:decide` returns `ConsumerReply(error_message=answer['error']['message'])` for an error body. Suite -> 58 passed, 13 skipped
- refactor: none
- commit: `9e0a9a26`

## Cycle: U59 extra body fields not recorded

- test: `tests/test_consumer.py::test_U59_...` (new)
- red: passed on first run (`-k "test_U59_"` -> 1 passed); mutant below
- green: no change needed. Suite -> 59 passed, 13 skipped
- refactor: none
- mutant: error_message changed to json.dumps(answer['error']); failing line: error_message: '{"message": "Provider returned error", "code": 502, ...}' != 'Provider returned error'; restored via git checkout (clean)
- commit: `5300d4a2`

## Cycle: U60 TransportError recorded as error_message

- test: `tests/test_consumer.py::test_U60_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U60_" tests/` -> `harness.types.TransportError: timed out` (1 failed)
- green: harness/consumer.py:decide catches TransportError into ConsumerReply(error_message=str(err)). Suite -> 60 passed, 13 skipped
- refactor: none
- commit: `3233c283`

## Cycle: U139 an unreadable chat body gives no label and an error message (T059, integrator)

- test: `tests/test_consumer.py::test_U139_unreadable_chat_body_gives_no_label_and_an_error_message` (new; two bodies: a 200 HTML page and a 200 JSON with empty `choices`)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_consumer.py "test_U139_"`
  -> `E           json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (tests=1 pass=0 fail=1)
- green: `harness/consumer.py` `decide()` returns `ConsumerReply(…, "unreadable consumer reply (HTTP 200)")` when the body is not JSON or lacks `choices[0].message.content`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=88 pass=88 fail=0
- refactor: none
- commit: `f10aff5d`

## Stream P: pipeline and CLI (U86–U138, U143, U144; A4–A16 flipped), folded from cycle-log.d/pipeline.md

Integrator verification before merge (`83d436d9`): `git diff --name-only f10aff5d..contrib/mfelker/retrieval-benchmark-pipeline` lists only `harness/pipeline.py`, `live_run.py`, `tests/test_{pipeline,cli,acceptance}.py`. All 66 commits carry the trailers, none is a merge, and every `commit:` sha below is on the branch. The full suite passed at each of the 66 commits in a throwaway detached worktree (89 → 153 passed, 0 failed); the skipped count stays 13 until the flips, then drops by exactly one per flip commit, to 0. Reds replayed (test from the commit, code from its parent): U110 `8eb39c1a` → `KeyError: 'status'`; U118 `16ae77ae` → `KeyError: 'provenance'`. Mutants re-applied by the integrator on the head copy, each killed and restored: dropping the "rows remain … wipe" suffix fails U125; `> 10` → `> 11` fails U112 (`observations.json` exists); hashing `stored-rows.json` instead of `verified-map.json` fails U118. After merge: plain and `RUN_TODO=1` suites both give tests=153 pass=153 fail=0 (0 skipped).

Deviations (reported by P, checked):

- Order: U91 after U93 (it can only fail once loading exists); U108 and U115 after U117–U119 (they need `observations.json`); U105 after U123 (the run must complete); U129 before U128 (an unknown flag made U128 pass for the wrong reason).
- U105's row said "unreadable in a copy of F", but the frozen `score.py` child legitimately reads `judgments.json`; the test bars only the harness process from opening it (`builtins.open`, `io.open`, `os.open`) and the run still completes. The row wording is corrected to match; FR-007 is about the harness, so the rule is unchanged.
- U127 first passed for the wrong reason (the stub parser rejected unknown flags); its mutant (`--embedding-model` not required) shows the test now detects the rule.
- U88 was implemented once before its red was run; P reverted and recorded the red before the implementation.
- Two behaviors had no row and were built test-first by P: `load.json` (`a90b18a5`) and the one-line refusal of an existing run directory (`c1920761`). They are now rows U143 and U144; their tests were renamed to carry the ids in `f2ca8378` (structural, names only).
- `Deps` gained `err` (a text stream for the one-line stop message).
- Gaps P reported, now behaviors for the integrator: U140 (`--env-file` not wired), U141 (`--backend-revision` not validated), U142 (a non-JSON 2xx MCP reply raises `ValueError`, which escapes both the capture loop and the search loop).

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

## Integrator: gaps found at stream P's merge, and the refactor gate (T060, T061, T034)

## Cycle: U140 `--env-file` supplies the credentials on every subcommand

- test: `tests/test_cli.py::test_U140_env_file_supplies_the_credentials_on_every_subcommand` (new)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_cli.py "test_U140_"`
  -> `E       AssertionError: usage error: unrecognized arguments: --env-file …/bench.env` (fail=1)
- green: `live_run.py` adds `--env-file` to every subparser and passes it to `load_credentials`. Suite -> tests=154 pass=154
- refactor: none
- commit: `e2272a3b`

## Cycle: U141 an invalid `--backend-revision` exits 1 before any network call

- test: `tests/test_cli.py::test_U141_an_invalid_backend_revision_exits_1_before_any_network_call` (new)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_cli.py "test_U141_"`
  -> `E       assert [Request(meth...ut=60.0), ...] == []` (fail=1)
- green: `live_run.py` calls `validate_revision` before building the clients; a `Stop` prints one line and exits 1. Suite -> tests=155 pass=155
- refactor: none
- commit: `db3289b4`

## Cycle: U145 a refused env file exits 1 with one line naming its mode

- test: `tests/test_cli.py::test_U145_a_refused_env_file_exits_1_with_one_line_naming_its_mode` (new; behavior found while doing U140: the refusal escaped as a traceback)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_cli.py "test_U145_"`
  -> `E           harness.types.Stop: env file mode 0640 grants group or other access; run chmod 600 on it` (fail=1)
- green: `live_run.py` catches a `Stop` from `load_credentials`, prints one line, exits 1. Suite -> tests=156 pass=156
- refactor: none
- commit: `872cb3b8`

## Cycle: U142 a non-JSON 2xx MCP reply is a failed call, not an exception

- test: `tests/test_mcp.py::test_U142_a_2xx_reply_that_is_not_json_is_a_failed_call_not_an_exception` (new)
- red: `node .fork/ci/bin/tdd.mjs single tests/test_mcp.py "test_U142_"`
  -> `E           json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)` (fail=1)
- green: `harness/mcp.py` `call_tool` returns `ToolOutcome(False, None, None, "unreadable MCP reply (HTTP 200)")` when the body can't be decoded. Suite -> tests=157 pass=157
- refactor: none
- commit: `b9692fa4`

## Cycle: U135 the harness imports only the standard library (INV-2)

- test: `tests/test_stdlib_only.py::test_U135_harness_imports_only_the_standard_library_and_its_own_modules` (new; AST scan against `sys.stdlib_module_names`)
- red: passed on its first run (the code was already stdlib-only), so the deliberate mutant: `import requests  # mutant` appended to `harness/ops.py` in `W`, then `node .fork/ci/bin/tdd.mjs single tests/test_stdlib_only.py "test_U135_"`
  -> `E       AssertionError: assert {'ops.py': ['requests']} == {}` (fail=1)
- restore: `git checkout -- harness/ops.py`; status clean
- green: suite -> tests=158 pass=158
- refactor: `8306c602` (structural) drops the todo-era docstring and the unused `import os` from `tests/test_acceptance.py`; suite unchanged at 158
- commit: `b681f29a`
- note: the task asked for the mutant on a scratch copy; it was applied to `W` and restored with `git checkout`, with the tree clean afterwards.

## Refactor gate and closing checks (T034, T035, T058)

- T034: `grep -rn NotImplementedError harness live_run.py` is empty; no skip marks remain; `RUN_TODO=1` and plain suites both give tests=158 pass=158. Python floor: `uv run -q --no-project --python 3.10 --with pytest python -B -m pytest -q -p no:cacheprovider` from `F` → `158 passed, 3 subtests passed` on Python 3.10.22.
- T035: from a scratch copy of `F`, a driver outside it ran `live_run.main` against the fakes: `run` exit 0 (report recall@5 5.5/7, recall@10 7/7, abstentions 2/3, decisions 9/10, the same as Danny's contract reference, since the fake brain answers with his contract rankings); `scan` exit 0 with no hits; re-scoring `observations.json` with the copy's `score.py` equals `report.json` (`True`); `cleanup` exit 0, brain at 0 rows. `run.json` holds `status: complete` and `embedding_dimensions: 1536`, with no credential.
- T058: the outer loop is closed: A4–A16 are `DONE`, and plain and `RUN_TODO=1` runs give identical counts with 0 skipped.

## Cycle: U146 the wipe prompt is flushed before reading input (found live, T038)

- found: the owner's live Cloud `wipe` looked hung. `ops.wipe` writes its prompt with no trailing newline through `out.write`, and a terminal's line-buffered stdout held it while `sys.stdin.readline` waited.
- test: `tests/test_cli.py::test_U146_the_wipe_prompt_is_flushed_before_waiting_for_input` (new; a `HeldOutput` stdout shows text only on `flush()`, and `read_line` records what was shown)
- red: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider tests/test_cli.py -k "test_U146_"`
  -> `E       AssertionError: assert 'Type the target identifier' in ''` (fail=1)
- green: `live_run.py` passes `wipe` a writer that writes then flushes. Suite -> 159 passed (Python 3.15.2 and 3.10.22)
- refactor: none
- commit: `f14cbd67`

## Cycle: A17 the shipped results match their own digests (T042)

- test: `tests/test_results.py::test_A17_each_shipped_run_matches_the_digests_in_its_observations` (new, parametrized over `v1-cloud` and `v1-selfhosted`)
- red: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider tests/test_results.py -k "test_A17_"`
  -> `E       FileNotFoundError: [Errno 2] No such file or directory: '…/results/v1-cloud/observations.json'` (fail=2). This is the red the task specifies: it fails while `results/` is missing.
- green: `results/v1-cloud/` and `results/v1-selfhosted/` copied from `evidence/{cloud,selfhosted}/run-v1/`. `diff -r` against each is empty; `scan` is clean on both. Suite -> 161 passed
- refactor: none
- commit: `57ce9ad7`
- note: the Cloud project ref appears in `run.json`, `provenance.md` and `capture.json` (the recorded MCP and REST URLs, by design). It is not a credential. Whether to publish it upstream is an owner decision before T054.

## Cycle: A18 the README results table equals the shipped reports (T044)

- test: `tests/test_results.py::test_A18_the_readme_results_table_equals_each_shipped_report` (new, parametrized)
- red: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider tests/test_results.py -k "test_A18_"`
  -> `E         {'Recall@5': 'pending live run'} != {'Recall@5': '7/7'}` (fail=2)
- green: README results rows filled from the two `report.json` files: 7/7, 7/7, 3/3 and 9/10 each. A `Backend` column was added and the separator row normalised; this also cleared 12 MD060 lint errors that were already there. On the first try the row names gained backend detail and A18 failed with `KeyError: 'v1 Cloud'`. The names were restored instead of loosening the test. Suite -> 163 passed
- refactor: none
- commit: `d1aa57fb`
- note: `metadata.json` `estimated_time` stays "30 minutes": each run took under a minute (48 s Cloud, 24 s self-hosted), and the rest is the operator's setup.

## Correction to the U4 entry (T064, from T051 Finding 3)

The U4 entry says the `rank < 5` mutant "survived Danny's frozen tests". That is wrong, and so is the #529 draft built on it ("still passes all 12 tests"). Replayed on a scratch copy: `sed 's/rank <= 5 for rank/rank < 5 for rank/' score.py`, then `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider test_score.py` -> `FAILED test_score.py::ScoringTests::test_returned_order_overrides_scores_and_keeps_cutoff`, `1 failed, 11 passed`. The mutant survives only U4's own test, `test_frozen_reference_and_sample_report`. The suite as a whole kills it, through the rank-5/6 swap at `test_score.py:52-53`. U4's BASELINE status is unaffected: its recorded killing mutant (`<= 6`) still stands.

## Remediation cycles (T051 audit, Phase 8: T062, T063, T065–T069)

The code was already correct, so each new or tightened test passed on its first run. Under the fork rule, each red is a deliberate mutant on a scratch copy (`/private/tmp/claude-501/s/060150647706/scratchpad/remediation/<name>/`). `W` was never mutated. Runner: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "<filter>"`.

| Behavior / task | Mutant (scratch copy) | Filter | Failure under the mutant |
|---|---|---|---|
| U147 (T062) | `harness/ops.py:23` `remaining != 0` -> `remaining > 1` | `test_U147_` | `E       Failed: DID NOT RAISE Stop` |
| U148 (T062, found while proving U147) | `harness/ops.py:42` `remaining != 0` -> `remaining > 1` | `test_U148_` | `E       Failed: DID NOT RAISE Stop` |
| U149 (T063) | `harness/ops.py:57` `rglob("*")` -> `glob("*")` | `test_U149_` | `E       AssertionError: assert [] == ['/private/va...ir/leak.json']` |
| U119 rewrite (T065) | `harness/pipeline.py:162` keeps only `case["outcome"] == "ok"` | `test_U119_` | `At index 1 diff: {'case_id': 'c-cross-project', …} != {'case_id': 'c-exact', 'status': 'error', …}`; the old U119 passed under the same mutant (`1 passed`) |
| U123 dimensions (T068) | `harness/pipeline.py:222` drops `(%s dimensions)` | `test_U123_` | `E           AssertionError: - embedding model: openai/text-embedding-3-small (384 dimensions)` |
| U123 and U133 literal lines (T066) | `harness/pipeline.py:211` `int(metric["numerator"])` (5.5 -> 5) | `test_U123_ or test_U133_` | `2 failed`: `assert ['Run complet...curacy: 9/10'] == [...]` |
| U150 (T067) | `live_run.py:85` `"cleanup": ()` | `test_U150_` | `E               AssertionError: ('cleanup', 'SUPABASE_URL')` |
| U151 (T069) | `live_run.py:96` also prints the file's text | `test_U151_` | `assert 'credential f...WNlaG9sZGVy\n' == 'credential f...-1/leak.txt\n'` |

- Also changed, with no behavior change: U71 drops the unread second count (`counts=(25, 6)` -> `(25,)`); U83 drops a `capsys` check that could never fail, because `ops.scan` prints nothing (U151 covers the printed line at the CLI). `grep -rn '%g/%d' tests/` is empty.
- Suite -> 168 passed on Python 3.15.2 and 3.10.22.
- commit: `05251041`
- T064's draft rewrite needs the owner's re-approval. T070 (MED/LOW hygiene) is left for the owner to defer or schedule.

## Stream H: T070 test hygiene (merged `496e8a1f`)

A Sonnet stream in `.worktrees/rb-hygiene` on `rb/test-hygiene`, cut from `05251041`. It changed test files only (`recipes/retrieval-benchmark/tests/**`, plus the new helpers `tests/helpers/live_world.py` and `tests/helpers/stores.py`). Seven commits, each with both trailers:
`fe6edddd` (http: the slow handler is released by an Event, poll 0.01, U20 parametrized; the file went from about 3 s to 0.45 s), `21c27821` (ops: FakeRest replaced by a real `RestClient` over `FakeTransport` and `FakeBrain`; exact "holds 5 thought(s)"), `2808a762` (cli: shared `LiveWorld`, parametrized, U129 asserts 10 calls), `491aa19c` (acceptance: `LiveWorld`, exact A5 phrase), `e8d44554` (pipeline: parametrized, one `rejecting_scorer`, exact U91 phrase, deliberate `write_text` coupling commented in U115 and U122), `fbe4fd91` (remaining loops parametrized, unused imports, docstrings), `23a75eae` (U152).

- U152 red (the stream's, on a scratch copy): `harness/rest.py:21` `== 3` -> `>= 2`, then `pytest -q tests/test_rest.py -k "U152 or U34 or U35"` -> `1 failed, 2 passed`, failing at `assert request.header("authorization") is None` with `'Bearer sb_secret.test0001' is None`.
- Integrator verification: the full suite at every commit (169, 171, 186, 186, 212, 218, 219 passed); no file outside `tests/`. Eleven mutants re-applied to the final tree, each against the full suite, all killed: cleanup and wipe one-row (U147, U148), scan recursion (U149), U119 error-case drop, the U123 dimensions line, the U123/U133 headline rounding, U150, U151, U152, the wipe count phrase, and the U146 prompt flush. Python 3.10: 219 passed.
- Left as is, by the stream with reasons: a small closed-port race in `closed_port_url()` (holding a non-listening socket made macOS hang the connect for the full timeout rather than refuse it); the `write_text` hooks in U115 and U122 (write order isn't visible in the files); a few loops over shared sequential state (U134, U140, U106, U107, U82).
- Suite -> 219 passed. Fork CI preview pass; OB1 gate 15 of 15.

## After landing: review follow-ups from upstream PR #541 (code `0917f9b9`, fork PR #42 merged `9fecdede`)

Done on 2026-12-15 in `.worktrees/contrib-retrieval-benchmark` on `contrib/mfelker/retrieval-benchmark`, from `496e8a1f`, by one session (no streams). Two commits:
`d37ac5c8` (README "Running the tests", the reviewer's suggestion as written, docs-only) and `0917f9b9` (`validate_supabase_url` in `harness/settings.py`, called in `live_run.py` after the `scan` dispatch; U153–U157).

- Not one test at a time: the five tests were written together and went red in one run, before any code. The reds below are that one run, not five separate ones.
- U153–U156 red: `pytest -q tests/test_settings.py tests/test_cli.py` -> `17 failed, 41 passed`. The 11 cases of U153–U155 failed because `validate_supabase_url` did not exist. The 6 cases of U156 failed at `lines[0].startswith("SUPABASE_URL: ")`; for `run` with no scheme the stderr line was `Supabase count failed: no fake route for HEAD abcdefghijklmnopqrst.supabase.co/rest/v1/thoughts`, so the harness had gone on to a request.
- Green, first try: `1 failed, 236 passed`. The failure was the test's own: U154's `no-hostname` case was `https://`, which the reason text contains, so `assert bad not in message` could not hold. The case became `https://:8000`; the code did not change. Then `237 passed, 3 subtests passed` on Python 3.15 and on 3.10.
- U157 (BASELINE) passed before the code, as a guard on where the check is called. Mutant on a scratch copy: the `validate_supabase_url` block moved ahead of `if args.command == "scan":`, then `pytest -q tests/test_cli.py` -> `1 failed, 36 passed`, the failure being U157.
- Also checked: `python3 -B score.py` equals `sample-report.json`; the real CLI (`wipe`) with `myproject.supabase.co` and with `http://myproject.supabase.co` printed one `SUPABASE_URL:` line and exited 1; markdownlint with the upstream config reported 0 issues on the README.
- Not done: no live run was repeated, because the check stops before any request. No cold audit of these five rows.
- Fork PR #42: gate, Fork CI and `test (recipes/retrieval-benchmark)` passed; Markdown lint failed on the 23 known findings in `specs/010`–`014`, none in this change. Fork CI passed on `9fecdede`.
