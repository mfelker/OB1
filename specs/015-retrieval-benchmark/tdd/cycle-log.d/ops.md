# Stream O: operations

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
