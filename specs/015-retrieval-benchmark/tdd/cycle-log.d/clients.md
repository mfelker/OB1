# Stream C: clients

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
