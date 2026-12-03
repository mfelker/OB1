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
