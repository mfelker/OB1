# Stream C: clients

## Cycle: U61 load_credentials reads env
- test: `tests/test_U61_reads_five_variables_from_environment::test_U61_...` (new)
- red: `cd F && uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -k "test_U61_" tests/` -> `NotImplementedError: settings.load_credentials` (1 failed)
- green: harness/settings.py:17 load_credentials maps five env names to Credentials. Suite -> 16 passed, 13 skipped
- refactor: none
- mutant: ef918863
- commit: ``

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
