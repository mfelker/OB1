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
- commit: `15f2cd8a`

## Cycle: U63 environment wins over env file
- test: `tests/test_settings.py::test_U63_environment_wins_over_env_file` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U63_" tests/` -> `(first-run pass, no red)` (1 failed)
- green: none needed: U62 implementation already prefers environ. Suite -> 18 passed, 13 skipped
- refactor: none
- mutant: harness/settings.py load_credentials: swapped precedence to from_file.get(name, environ.get(name)) -> E AssertionError: assert 'from-file' == 'from-env' (1 failed); restored exactly
- commit: `25f2bb6b`

## Cycle: U64 env file mode 600 accepted
- test: `tests/test_settings.py::test_U64_env_file_with_mode_600_is_accepted` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U64_" tests/` -> `(first-run pass, no red)` (1 failed)
- green: none needed: no mode check exists yet. Suite -> 19 passed, 13 skipped
- refactor: none
- mutant: harness/settings.py _read_env_file: inserted 'raise ValueError' before open -> E ValueError: x (1 failed); restored exactly
- commit: `858d44fc`

## Cycle: U65 env file mode 640/604 refused, names mode
- test: `tests/test_settings.py::test_U65_env_file_with_group_or_other_bits_is_refused` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U65_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:_read_env_file raises Stop naming the octal mode when mode & 0o077. Suite -> 20 passed, 13 skipped
- refactor: none
- commit: `fb913760`

## Cycle: U66 validate_revision accepts 40 lowercase hex
- test: `tests/test_settings.py::test_U66_revision_of_40_lowercase_hex_is_accepted` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U66_" tests/` -> `NotImplementedError: settings.validate_revision` (1 failed)
- green: harness/settings.py:validate_revision returns value. Suite -> 21 passed, 13 skipped
- refactor: none
- commit: `b8f4a6fa`

## Cycle: U67 validate_revision rejects 39/41 chars
- test: `tests/test_settings.py::test_U67_revision_of_39_or_41_characters_is_rejected` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U67_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:validate_revision raises Stop when len != 40. Suite -> 22 passed, 13 skipped
- refactor: none
- commit: `5dcb8b2d`

## Cycle: U68 validate_revision rejects uppercase hex
- test: `tests/test_settings.py::test_U68_revision_with_uppercase_hex_is_rejected` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U68_" tests/` -> `Failed: DID NOT RAISE Stop` (1 failed)
- green: harness/settings.py:validate_revision uses fullmatch of [0-9a-f]{40}. Suite -> 23 passed, 13 skipped
- refactor: length check replaced by regex fullmatch (covers U67)
- commit: `9ebc79da`

## Cycle: U69 cleanup one filtered delete of the 19 IDs
- test: `tests/test_ops.py::test_U69_cleanup_deletes_exactly_the_maps_backend_ids_in_one_call` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U69_" tests/` -> `NotImplementedError: ops.cleanup` (1 failed)
- green: harness/ops.py:cleanup reads verified-map.json and calls rest.delete_ids once. Suite -> 24 passed, 13 skipped
- refactor: none
- commit: `331b6ccb`

## Cycle: U70 cleanup succeeds on count 0
- test: `tests/test_ops.py::test_U70_cleanup_succeeds_when_count_afterwards_is_zero` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U70_" tests/` -> `E AssertionError: assert ('delete_ids'...'id-05', ...]) == ('count',)` (1 failed)
- green: harness/ops.py:cleanup calls rest.count() after the delete. Suite -> 25 passed, 13 skipped
- refactor: none
- commit: `f01535a1`
