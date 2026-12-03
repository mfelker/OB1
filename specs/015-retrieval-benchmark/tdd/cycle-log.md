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
- red: passed on its first run (the file already had the pinned hash), so the deliberate mutant check: `printf ' ' >> verify_mapping.py` (`git status` → ` M verify_mapping.py`), then `node .fork/ci/bin/tdd.mjs single tests/test_frozen_import.py "test_U2_"`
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
