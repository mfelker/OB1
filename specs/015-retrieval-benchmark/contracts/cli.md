# Contract: `live_run.py` command line

Entry point: `python3 -B live_run.py <subcommand> …`, run from `recipes/retrieval-benchmark/`. It uses only the standard library and needs Python 3.10 or later. Exit codes are `0` for success, `1` for a stop or refusal (the reason goes to stderr as one line), and `2` for usage errors.

## Credentials (FR-012, FR-021)

These are read from the environment, or from `--env-file PATH` (any subcommand). An env file whose mode allows group or other access is refused.

| Variable | Used by |
|----------|---------|
| `OB1_MCP_URL` | run (capture, search, preflight) |
| `OB1_MCP_KEY` | run; sent as `x-brain-key` |
| `SUPABASE_URL` | run, cleanup, wipe |
| `SUPABASE_SERVICE_ROLE_KEY` | run, cleanup, wipe |
| `OPENROUTER_API_KEY` | run (consumer) |

No credential value is ever printed, logged or written to the run directory.

## `run`

```text
live_run.py run --run-dir DIR --target {cloud,selfhosted}
                --backend-revision SHA40 --embedding-model NAME
                --consumer-model OPENROUTER_ID [--consumer-settings JSON]
                [--timeout SECONDS]
```

- `--consumer-settings` defaults to `{"max_tokens": 32}`. It is merged into the chat request body and recorded verbatim (R5).
- `--timeout` is per network call, default 60. A timed-out `search` is an error case (R3); any other timeout is a stop.

- It refuses if `DIR` exists.
- It refuses before any write to the brain if preflight fails (R11, in order): a missing variable or bad flag, `tools/list` without `capture_thought` and `search`, an OpenRouter key check that does not return 200, or a brain count other than 0.
- Order: load 19, export, verify, search 10, consumer, observations, score.
- On success it prints the run directory, the headline metrics, and the reminder to run `cleanup`.
- On any stop after loading, it prints that the rows remain and names `wipe`. It deletes nothing.

## `cleanup`

```text
live_run.py cleanup --run-dir DIR
```

- It needs `DIR/verified-map.json`. It deletes exactly the 19 mapped backend IDs, then confirms the count is 0. A non-zero count after the delete is an error, and the message names `wipe`.

## `wipe`

```text
live_run.py wipe
```

- It shows the target identifier (the Cloud project ref from `SUPABASE_URL`'s host, or the self-hosted `host:port`) and the current thought count. Then it reads one line from stdin.
- Only an exact match of the identifier deletes every thought (with an explicit filter) and then confirms the count is 0. Any other input exits 1 with nothing deleted. A count of 0 exits 0 without asking.
- It is never called by `run`.

## `scan`

```text
live_run.py scan --run-dir DIR
```

- It searches every file under `DIR` for the exact values of whichever credentials are set, and for generic key shapes. It exits 1 and lists the files (never the matched text) on any hit. It is the SC-005 gate before evidence is committed.
