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
